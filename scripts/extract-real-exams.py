"""Build learner-facing exam assets and a separate source manifest for offline QA.

python scripts/extract-real-exams.py --root E:/yasi
Use --reuse-lr-cache only for incremental local development with previously audited
LR output. Ordinary builds always re-extract from the supplied PDFs.
"""
import argparse
from collections import Counter
import hashlib
import gzip
import json
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import tempfile

import pymupdf

from real_exam_archive_columns import leaf_bounds, read_leaf
from real_exam_copyedits import apply_book, apply_supplements
from real_exam_reading_proofs import apply_reading_proofs
from real_exam_essays import extract_essays
from real_exam_graphics import attach_graphics
from real_exam_display_text import check_display
from real_exam_productive import figure, productive_skills
from real_exam_supplements import extract_supplements

BASE = Path(__file__).resolve().parents[1]
CACHE = BASE / '.local' / 'wave13-sources'
SKILLS = ('listening','reading','writing','speaking')
EARLY_NOTES = {
    'cam1-a': '本册采用早期题制，可按原卷页码查阅听力与阅读，熟悉题型和作答要求。',
    'cam2-a': '本册采用早期题制。听力与阅读保留原卷的左右页顺序，可逐页查阅题目和原文。',
}

# Half-open page intervals; Cambridge 2 has two printed leaves per PDF page.
# Its interval endpoints are (physical page, printed side).
READ_ONLY = {
    'cam1-a': {
        1: ((18,26),(26,37)), 2: ((40,46),(46,57)),
        3: ((60,66),(66,78)), 4: ((81,86),(86,97)),
    },
    'cam2-a': {
        1: (((2,'R'),(6,'L')),((6,'L'),(12,'R'))),
        2: (((14,'L'),(17,'L')),((17,'L'),(23,'R'))),
        3: (((25,'L'),(29,'L')),((29,'L'),(34,'R'))),
        4: (((36,'L'),(39,'R')),((39,'R'),(45,'R'))),
    },
    'cam11-a': {4: (None,(86,99))},
    'cam11-g': {2: (None,(41,53))},
}


def archive_text(page, rect, top=0):
    """Keep the physical blocks' column order, joining typeset line wraps."""
    paragraphs=[]
    for block in page.get_text('dict',flags=pymupdf.TEXTFLAGS_TEXT)['blocks']:
        lines=[]
        for line in block.get('lines',[]):
            box=pymupdf.Rect(line['bbox'])*page.rotation_matrix
            if box.y0<top-2 or not rect.contains((box.tl+box.br)/2): continue
            s=''.join(span['text'] for span in line['spans']).replace('\xad','').strip()
            s=re.sub(r'\s+',' ',s)
            for broken,word in (('P e r c u s s i o n','Percussion'),('R E C R U I T M E N T','RECRUITMENT'),
                                ('E x a m p l e','Example'),('A n s w e r','Answer'),('S E C T I O N','SECTION'),
                                ("4 8 % o f A u s t r a l i a ' s w a t e r .","48% of Australia's water.")):
                s=s.replace(broken,word)
            if not s: continue
            marginal=box.y1<rect.height*.15 or box.y0>rect.height*.88
            if marginal and re.fullmatch(r'Practice Test \d+|Test \d+|\d(?:\s?\d){0,2}|Reading|Listening|General Training Module',s,re.I):continue
            starts_item = re.match(r'^(?:\d{1,2}[.)]?|[A-H]|[ivx]+|[•–])\s',s)
            if lines and not starts_item and not re.search(r'[:?]$',lines[-1]):
                lines[-1]+=' '+s
            else: lines.append(s)
        if lines: paragraphs.append('\n'.join(lines))
    return '\n\n'.join(paragraphs)


def reference_note(book, reason):
    if book in EARLY_NOTES:
        return EARLY_NOTES[book]
    question = re.search(r'Q(\d+)', reason)
    label = f'第 {question[1]} 题' if question else '个别题目'
    return f'原卷{label}的答案与题目选项不一致。本卷供逐页阅读与核对。'


def original_pages(path, root, book, tests, issues, out, render_figure=figure):
    """Make quarantined material available without exposing a grading form."""
    reasons={(i.get('test'),i.get('skill')):i['reason'] for i in issues}
    with gzip.open(BASE/'scripts/real-exam-passage-ocr.json.gz','rt',encoding='utf-8') as stream:
        corrected=json.load(stream).get(book,{})
    passage_bounds=load(BASE/'scripts/real-exam-passage-pages.json').get(book,{})
    # Source-checked question pages whose native OCR confuses English letters
    # with CJK glyphs. These accompany the existing passage transcriptions.
    corrected_questions=load(BASE/'scripts/real-exam-archive-text.json').get(book,{})
    with pymupdf.open(path) as doc:
        for n,bounds in READ_ONLY[book].items():
            for skill,interval in zip(('listening','reading'),bounds):
                if not interval or skill in tests[n]: continue
                first,stop=interval
                if book=='cam2-a':
                    def leaf(ref): return (ref[0]-1)*2+(ref[1]=='R')
                    pages=[(k//2+1,'R' if k%2 else 'L') for k in range(leaf(first),leaf(stop))]
                else:
                    pages=[(k,'') for k in range(first,stop)]
                reason=reasons[(n,skill)]
                item={'reason':reference_note(book, reason),'pages':[]}
                for number,side in pages:
                    page=doc[number-1]
                    rect=pymupdf.Rect(page.rect)
                    if side: rect=leaf_bounds(page,side)
                    name=f'{book}-original-p{number}{side.lower()}'
                    frame={'number':number,'figure':render_figure(page,out,name,rect)}
                    revised=corrected.get(str(number)) if skill=='reading' and not side else None
                    if str(number) in corrected_questions:
                        frame['text']=corrected_questions[str(number)]
                    elif revised:
                        limit=next(y for entries in passage_bounds[str(n)].values()
                                   for p,y in entries if p==number)
                        frame['text']='\n\n'.join(filter(None,(revised,archive_text(page,rect,limit))))
                    elif side: frame['text']=read_leaf(page,side,archive_text)
                    else: frame['text']=archive_text(page,rect)
                    if not frame['text']:
                        raise ValueError(f'{book} {skill}: empty archive page {number}{side}')
                    if side: frame['side']=side
                    item['pages'].append(frame)
                tests[n].setdefault('readOnly',{})[skill]=item


def save(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(path.suffix+'.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
    tmp.replace(path)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def discover(root):
    shelf=next(root.glob('05.*'))
    academic=next(shelf.glob('01.*'))
    general=shelf/'雅思真题G类'/'真题G类'
    sources={}
    scanned=[]
    for cat,folder in [('a',academic),('g',general)]:
        for pdf in sorted(folder.glob('*.pdf')):
            n=int(re.search(r'\d+',pdf.name)[0])
            if cat=='g' and n<=10:
                # Older copies are combined A/G editions; not four General tests.
                if n==9: scanned.append(pdf)
                continue
            if cat=='a' and n==9 and '（1）' not in pdf.name:
                scanned.append(pdf)
                continue
            if cat=='a' and n in (16,18): scanned.append(pdf)
            sources[f'cam{n}-{cat}']=pdf
    scanned.extend(sorted(shelf.glob('00.*/**/*.pdf')))
    scanned.extend(sorted(shelf.glob('剑桥20*/*.pdf')))
    scanned.extend(sorted(shelf.glob('04.*/**/*.pdf')))
    return shelf,sources,scanned


def audio_inventory(root,shelf):
    maps={}
    for cat,folder in [('a',next(shelf.glob('01.*/*听力*'))),('g',shelf/'雅思真题G类'/'听力音频')]:
        for subdir in sorted(folder.iterdir()):
            if not subdir.is_dir(): continue
            m=re.search(r'\d+',subdir.name)
            n=int(m[0]) if m else 17
            for path in sorted(subdir.rglob('*.mp3')):
                stem=re.sub(r'\s','',path.stem.lower())
                match=re.search(r'(?:tests?|tes|tst|t)([1-8])[._-]?(?:section|secton|seciton|audio|part|p)?[-_.]?([1-4])$',stem)
                if not match: match=re.fullmatch(r'18-([1-4])-([1-4])',stem)
                if match:
                    test,part=map(int,match.groups())
                else:
                    match=re.fullmatch(r'test([1-4])',stem)
                    if not match or n>3: continue
                    test,part=int(match[1]),0  # one track for the entire test
                slot=(n,cat,test,part)
                if slot in maps: raise ValueError(f'Ambiguous audio: {path} and {maps[slot]}')
                maps[slot]=path.relative_to(root).as_posix()
    return maps


def test_audio(audio,n,cat,test):
    found={}
    for part in range(1,5):
        variants=[(n,c,test,p) for p in [part,0] for c in [cat,('a' if cat=='g' else 'g')]]
        path=next((audio[k] for k in variants if k in audio),None)
        if path: found[str(part)]=path
    return found


def scan_list(root,shelf,files,audio):
    records=[]
    for path in files:
        rel=path.relative_to(root).as_posix()
        paired=[]
        if '9分达人' in rel:
            skill=next((x for x in ('听力','阅读','写作','口语') if x in path.parent.as_posix()),'')
            if skill=='听力':
                m=re.search(r'听力([1-7])',path.stem) or re.search(r'解析\s*([1-7])',path.stem)
                if m:
                    folder=next(shelf.glob('04.*/达人听力系列'))
                    paired=[p.relative_to(root).as_posix() for p in sorted(folder.iterdir())
                            if p.is_dir() and re.search(rf'听力{m[1]}(?:音频|$)',p.name)]
            title=path.stem
        elif '剑桥20' in rel:
            n=int(re.search(r'(?i)test\s*([1-4])',path.stem)[1])
            paired=[p.relative_to(root).as_posix() for p in sorted(path.parent.rglob(f'T{n}S*.mp3'))]
            title=f'剑桥雅思 20 Academic · Test {n}'
        elif '《剑19》' in rel:
            folder=next(shelf.glob('00.*'))
            paired=[p.relative_to(root).as_posix() for p in sorted(folder.glob('*音频*')) if p.is_dir()]
            title='剑桥雅思 19 '+('General Training' if 'G类' in path.name else 'Academic')
        else:
            n=int(re.search(r'\d+',path.name)[0]); cat='g' if '真题G类' in rel else 'a'
            paired=sorted({str(Path(v).parent.as_posix()) for t in range(1,5) for v in test_audio(audio,n,cat,t).values()})
            title='剑桥雅思 '+str(n)+' '+('General Training' if cat=='g' else 'Academic')+' · 本地 PDF'
            if n==9:
                title='剑桥雅思 9 合订扫描本 · '+('G 类资料目录副本' if cat=='g' else 'A 类资料目录')
        with pymupdf.open(path) as doc:
            text_pages=0
            for page in doc:
                if page.get_text().strip(): text_pages+=1
            pages=len(doc)
        records.append({'title':title,'sourcePath':rel,'audioPaths':paired,'pages':pages,'textPages':text_pages,
                        'reason':('纯扫描版；全书没有可提取的文字层。' if text_pages==0 else
                                  f'{pages} 页中有 {text_pages} 页含文字层；当前保留原书索引。')})
    return records


def cached_productive(path,book,numbers,out_dir):
    # Cache only locally; invalidate when the source file or extraction code changes.
    info=path.stat()
    digest=hashlib.sha256()
    for name in ('real_exam_productive.py','real_exam_samples.py','real-exam-writing-text.json','real-exam-speaking-text.json.gz','real-exam-sample-text.json.gz'):
        digest.update((BASE/'scripts'/name).read_bytes())
    digest=digest.hexdigest()
    key=f'{info.st_size}-{info.st_mtime_ns}-{digest}'
    cache=CACHE/(book+'.json')
    if cache.exists():
        data=load(cache)
        if data['key']==key and all((out_dir/p).exists() for p in data['figures']):
            return {int(n):v for n,v in data['tests'].items()},data['issues']
    with pymupdf.open(path) as doc:
        tests,issues=productive_skills(doc,book,numbers,out_dir)
    figures=[x['figure'] for t in tests.values() for group in [t['writing']['tasks'],t['speaking']['parts']]
             for x in group if 'figure' in x]
    figures.extend(p for t in tests.values() for task in t['writing']['tasks'] for p in task.get('sampleFigures', []))
    figures.extend(p for t in tests.values() for task in t['writing']['tasks'] for p in task.get('graphicFigures', []))
    save(cache,{'key':key,'tests':tests,'issues':issues,'figures':figures})
    return tests,issues


def get_lr(path,book,numbers,out_dir,options):
    if options.reuse_lr_cache:
        cache=BASE/'.local/lr-cache'/(book+'.json')
        if cache.is_file():
            data=load(cache)
            return {int(n):v for n,v in data['tests'].items()},data['issues']
        return {},[{'book':book,'skill':skill,'test':n,'reason':'尚无通过验收的题干与答案映射。'}
                   for skill in ('listening','reading') for n in numbers]
    extractor=runpy.run_path(str(BASE/'scripts/extract-lr.py'))['extract_book']
    return extractor(path,book,numbers,out_dir)


def get_scripts(path,book,options):
    if options.skip_scripts:
        return {},[]
    mod=runpy.run_path(str(BASE/'scripts/extract-audioscripts.py'))
    with pymupdf.open(path) as doc:
        return mod['extract_scripts'](doc,book)


def assemble(options, out):
    root=options.root.resolve()
    if not root.is_dir(): raise SystemExit(f'Local source directory unavailable: {root}')
    shelf,sources,scanned=discover(root)
    audio=audio_inventory(root,shelf)
    titles=load(BASE/'scripts/real-exam-titles.json')
    supplements=extract_supplements(root,sources,out,archive_text)
    apply_supplements(supplements)
    provenance = {'books': {}, 'audio': {}, 'essays': {}, 'supplements': {}}
    for paper in supplements['papers']:
        provenance['supplements'][paper['id']] = paper.pop('sourcePath')
    save(out/'supplements.json',supplements)
    essays=extract_essays(root)
    for essay in essays:
        provenance['essays'][str(essay['year'])] = essay.pop('sourcePath')
    save(out/'essays-2015-2020.json',{'essays':essays})
    all_books={}
    issues=[]
    summaries=[]
    for book,path in sorted(sources.items(),key=lambda pair:(int(re.search(r'\d+',pair[0])[0]),pair[0])):
        volume=int(re.search(r'\d+',book)[0]); cat=book[-1]
        if cat=='a' and volume in (16,18): continue
        numbers=list(range(5,9) if volume==12 else range(1,5))
        print(f'Extracting {book} from {path.name}',flush=True)
        tests,problems=cached_productive(path,book,numbers,out)
        issues.extend(dict(p,book=book) for p in problems)
        lr,problems=get_lr(path,book,numbers,out,options)
        if book in EARLY_NOTES:
            issues.extend(dict(book=book,test=n,skill=sk,reason=EARLY_NOTES[book]) for n in numbers for sk in ('listening','reading'))
        else:
            issues.extend(dict(p,book=book) for p in problems)
        scripts,problems=get_scripts(path,book,options)
        issues.extend(problems)
        for num,test in tests.items():
            test.update(lr.get(num,{}))
            scripts_by_part=scripts.get(num,{})
            if 'listening' in test:
                for part in test['listening'].get('parts',[]):
                    script=scripts_by_part.get(part.get('number',part.get('part')))
                    if script:
                        part['audioscript']=script
                        part['audioscriptPages']=list(getattr(script,'source_pages',[]))
                if not all(part.get('audioscript') for part in test['listening']['parts']):
                    del test['listening']
                    issues.append(dict(book=book,test=num,skill='listening',reason='未验证四段完整 Audioscript；本卷暂未开放判分。'))
            elif scripts_by_part:
                test['audioscripts']=scripts_by_part
        if book in READ_ONLY:
            original_pages(path,root,book,tests,[i for i in issues if i.get('book')==book],out)
        if options.reuse_lr_cache:
            check_display(tests.values())
        attach_graphics(tests.values(), path, out)
        all_books[book]=list(tests.values())
    # A16 / A18 only have a scan in this collection. The shared skills come
    # from the General book, with the source book/physical PDF retained per skill.
    for volume in (16,18):
        target=f'cam{volume}-a'; origin=f'cam{volume}-g'; dest=[]
        for t in all_books[origin]:
            item={'number':t['number']}
            for sk in ('listening','speaking'):
                if sk in t:
                    item[sk]=dict(t[sk],sourceBook=origin)
            if 'audioscripts' in t: item['audioscripts']=t['audioscripts']
            for sk in ('reading','writing'):
                issues.append(dict(book=target,test=t['number'],skill=sk,reason='A 类原书此科为扫描页，可在本地扫描版索引查阅。'))
            dest.append(item)
        all_books[target]=dest
    for book,tests in sorted(all_books.items(),key=lambda pair:(int(re.search(r'\d+',pair[0])[0]),pair[0])):
        volume=int(re.search(r'\d+',book)[0]); cat=book[-1]; source=sources[book].relative_to(root).as_posix()
        summary={'id':book,'number':volume,'category':cat.upper(),
                 'title':f'剑桥雅思 {volume} '+('Academic' if cat=='a' else 'General Training'),
                 'shard':book+'.json','tests':[]}
        provenance['books'][book] = source
        provenance['audio'][book] = {}
        if book in EARLY_NOTES: summary['sourceNote']=EARLY_NOTES[book]
        if cat=='a' and volume in (16,18):
            summary['sourceNote']=f'听力和口语采用剑 {volume} General Training 的同卷原题。'
        for ordinal,t in enumerate(tests):
            n=t['number']
            counts={sk:len(t.get(sk,{}).get(key,[])) for sk,key in zip(SKILLS,['questions','questions','tasks','parts'])}
            tracks=test_audio(audio,volume,cat,n)
            provenance['audio'][book][str(n)] = tracks
            fingerprints = {part: {'name': Path(track).name, 'size': (root / track).stat().st_size}
                            for part, track in tracks.items()}
            entry={'number':n,'counts':counts,'audio':fingerprints}
            if t.get('readOnly'):
                entry['readOnly']={sk:{'reason':body['reason']} for sk,body in t['readOnly'].items()}
            entry['titles']=[]
            if 'reading' in t and book in titles:
                checked=titles[book][ordinal]
                for part,title in zip(t['reading']['parts'],checked,strict=True):
                    part['title']=title or f"Reading Passage {part['number']}"
                entry['titles']=[title for title in checked if title]
            if len(set(tracks.values()))==1: entry['audioLayout']='full-test'
            summary['tests'].append(entry)
        apply_book(book,tests)
        apply_reading_proofs(book,tests)
        save(out/(book+'.json'),{'id':book,'tests':tests})
        summaries.append(summary)
    save(out/'archive-reading-text.json', {f['figure']: f['text'] for tests in all_books.values()
        for t in tests for f in t.get('readOnly',{}).get('reading',{}).get('pages',[])})
    # An index is the final write. The site never points to a partially written JSON file.
    scans=scan_list(root,shelf,scanned,audio)
    summaries.sort(key=lambda b: (-b['number'], -sum(bool(t['counts']['reading']) for t in b['tests']), b['id']))
    provenance['scans'] = scans
    save(out/'sources.json', provenance)
    index={'schemaVersion':2,'books':summaries,
           'supplements':{'shard':'supplements.json','count':len(supplements['papers'])},
           'essays':{'shard':'essays-2015-2020.json','count':len(essays),'ids':[q['id'] for q in essays],'years':dict(Counter(q['year'] for q in essays))}}
    save(out/'quality-report.json',{'issues':issues,'books':[{'id':b['id'],'totals':{sk:sum(t['counts'][sk] for t in b['tests']) for sk in SKILLS}} for b in summaries]})
    save(out/'counts.json', {'papers':sum(any(t['counts'].values()) for b in summaries for t in b['tests']), 'essays':len(essays)})
    save(out/'index.json',index)
    print(f'{len(summaries)} books, {len(scans)} indexed PDFs, {len(essays)} essay prompts',flush=True)


def build(options):
    target = options.output.resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    # Stage the complete generation first. A failed source, OCR or verifier
    # leaves the previous catalogue available for practice.
    scratch=BASE/'.local' if target == BASE/'public/real-exams' else target.parent
    scratch.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(prefix='.exam-build-', dir=scratch) as tmp:
        stage=Path(tmp)
        if options.reuse_lr_cache and (target/'figures').is_dir():
            shutil.copytree(target/'figures', stage/'figures')
        assemble(options, stage)
        referenced=set()
        for book in load(stage/'index.json')['books']:
            content=(stage/book['shard']).read_text(encoding='utf-8')
            referenced.update(re.findall(r'"(?:/real-exams/)?figures/([A-Za-z0-9_.-]+)"', content))
        own_name=re.compile(r'cam\d+-[ag]-(?:p\d+-\d+-\d+\.png|t\d+-[ws]\d+\.webp|(?:original|sample)-p\d+[lr]?\.webp)')
        for file in (stage/'figures').glob('*'):
            if file.name not in referenced and own_name.fullmatch(file.name): file.unlink()
        subprocess.run(['node', str(BASE/'scripts/verify-real-exams.mjs'), '--dir', str(stage),
                        '--sources', str(stage/'sources.json'), '--report', str(stage/'quality-report.json'), '--record'],check=True)
        internal = BASE/'scripts' if target == BASE/'public/real-exams' else target.parent
        prefix = 'real-exam-' if internal == BASE/'scripts' else target.name + '-'
        for name in ('sources.json', 'quality-report.json'):
            (stage/name).replace(internal/(prefix + name))
        target.mkdir(exist_ok=True)
        manifest=stage/'index.json'
        for file in sorted(stage.rglob('*')):
            if file.is_file() and file != manifest:
                dst=target/file.relative_to(stage)
                dst.parent.mkdir(exist_ok=True,parents=True)
                file.replace(dst)
        manifest.replace(target/'index.json')
        # An upgraded output directory may still contain the previous public QA report.
        (target/'quality-report.json').unlink(missing_ok=True)
        for file in (target/'figures').glob('*'):
            if file.name not in referenced and own_name.fullmatch(file.name): file.unlink()


if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root',type=Path,default=Path('E:/yasi'))
    ap.add_argument('--output',type=Path,default=BASE/'public/real-exams')
    ap.add_argument('--reuse-lr-cache',action='store_true',help='Use existing local LR results for incremental catalogue assembly')
    ap.add_argument('--skip-scripts',action='store_true',help='Assemble without audioscripts (development)')
    build(ap.parse_args())

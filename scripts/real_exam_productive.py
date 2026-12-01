"""Extract the productive skills with original-coordinate crops for visual tasks."""
import gzip
import hashlib
import json
import re
import unicodedata
from pathlib import Path

import pymupdf
from PIL import Image, ImageFilter
from real_exam_samples import collect_samples

# One-based PDF pages, checked against WRITING TASK headings and the adjacent
# speaking page. These are PDF positions; printed folios often differ by 1–6.
WRITING_STARTS = {
    'cam1-a': [37, 57, 78, 97], 'cam2-a': [12, 23, 34, 45],
    'cam3-a': [31, 55, 77, 101], 'cam4-a': [32, 55, 79, 101],
    'cam5-a': [30, 53, 76, 99], 'cam6-a': [31, 53, 76, 99],
    'cam7-a': [35, 58, 83, 106], 'cam8-a': [29, 52, 77, 100],
    'cam9-a': [22, 45, 68, 93], 'cam10-a': [23, 47, 70, 94],
    'cam11-a': [29, 53, 76, 99], 'cam12-a': [28, 51, 72, 93],
    'cam13-a': [30, 52, 74, 95], 'cam14-a': [30, 51, 73, 95],
    'cam15-a': [29, 50, 72, 94], 'cam17-a': [28, 50, 72, 93],
    'cam11-g': [31, 53, 76, 98], 'cam12-g': [30, 51, 78, 100],
    'cam13-g': [21, 43, 65, 86], 'cam14-g': [31, 52, 75, 97],
    'cam15-g': [29, 51, 73, 95], 'cam16-g': [32, 54, 76, 98],
    'cam17-g': [32, 54, 76, 98], 'cam18-g': [31, 56, 79, 102],
}
PART_HEADER = re.compile(r"^P\s*A\s*R\s*T\s*([123Il]?)\s*[:.]?$", re.I)


def clean_line(s):
    s = unicodedata.normalize('NFKC', s).replace('\xad', '').strip()
    return re.sub(r'\s+', ' ', s)


def lines_of(page):
    lines = []
    # get_text(sort=True) interleaves cue cards and the adjacent timing column.
    # A rotated PDF stores coordinates in the unrotated page space.
    for block in page.get_text('dict', flags=pymupdf.TEXTFLAGS_TEXT)['blocks']:
        for row in block.get('lines', []):
            box = pymupdf.Rect(row['bbox']) * page.rotation_matrix
            words = clean_line(''.join(span['text'] for span in row['spans']))
            if words:
                lines.append((box, words))
    return sorted(lines, key=lambda item: (round(item[0].y0/3), item[0].x0))


def within(lines, bbox):
    return [(r,s) for r,s in lines if bbox.contains(pymupdf.Point((r.x0+r.x1)/2, (r.y0+r.y1)/2))]


def figure(page, out_dir, name, bbox, trim=False):
    base = Path(out_dir) / 'figures'
    base.mkdir(exist_ok=True, parents=True)
    filename = name + '.webp'
    # Render the visible page, then crop in the same rotated coordinate space.
    # PIL's crop avoids differences in clip handling in older MuPDF versions.
    zoom = min(2.4, 1190 / bbox.width)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom,zoom), alpha=False)
    im = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
    edges = (int(bbox.x0*zoom), int(bbox.y0*zoom),
             min(pix.width, int(bbox.x1*zoom+.999)), min(pix.height, int(bbox.y1*zoom+.999)))
    im = im.crop(edges)
    if trim:
        ink=im.convert('L').filter(ImageFilter.MedianFilter(3)).point(lambda value: 255 if value<170 else 0)
        bounds=ink.getbbox()
        if bounds:
            l,t,r,b=bounds
            im=im.crop((max(0,l-12),max(0,t-12),min(im.width,r+12),min(im.height,b+12)))
    im.save(base / filename, 'WEBP', quality=88 if trim else 78, method=3)
    return 'figures/' + filename


def noised(text):
    return (not text or len(text) < 30 or
            bool(re.search(r'[\u2e80-\u9fff\ufffd\x00-\x08\x0e-\x1f{}|\\]|(?:\W\s*){6,}', text.replace('...', ''))))


def connected(lines):
    # Preserve question and bullet boundaries, join physical line wraps.
    out = []
    for s in lines:
        if not s or re.fullmatch(r'\d+|[•■]', s):
            continue
        if not out or re.search(r'[.?:!\]]$',out[-1]) or s.startswith(('•', '– ', '- ')):
            out.append(s)
        else:
            out[-1] += ' ' + s
    return '\n'.join(out)


def chart_crop(page, rows, box, book, test):
    # The last word-count instruction is above every Academic Task 1 visual,
    # including the right-hand pages of the Cambridge 2 double spreads.
    bottom = next((r.y1 for r, s in rows if re.search(r'at least|at leas[tl]', s, re.I)
                   and .22 < r.y0 / page.rect.height < .48), None)
    if bottom is None:
        raise ValueError(f'Missing chart boundary on PDF page {page.number+1}')
    footers = [r.y0 for r, s in rows if r.y0 > .86 * box.height and
               (re.fullmatch(r'(?:p\.\s*)?\d{1,3}', s) and
                (r.x0 < box.x0 + box.width*.18 or r.x1 > box.x1 - box.width*.18))]
    end = max(footers, default=box.y1*.935)
    right = box.x1
    if book == 'cam3-a': end=box.y1*.81
    if book == 'cam15-a': end=box.y1*.912
    if book == 'cam10-a' and test == 4:
        # The salmon size legend and the printed folio share a baseline.
        end,right=box.y1*.978,box.x1*.85
    return pymupdf.Rect(box.x0, bottom+1, right, end-1)


def writing_task(page, number, book, test, out_dir, bbox, reviewed):
    rows = within(lines_of(page),bbox)
    flat = [(r,s) for r,s in rows if not re.fullmatch(r'(?i)test\s*[1-8]|writing|\d+|p\.\s*\d+',s)]
    line_texts = [s for _,s in flat]
    start = next((i for i,s in enumerate(line_texts) if re.search(r'spend|minutes on this task',s,re.I)),None)
    if start is None:
        start = next((i for i,s in enumerate(line_texts) if 'TASK' in s.upper()),0)
    body = line_texts[start+1:]
    if number == 1 and book.endswith('-a'):
        end = next((i for i,s in enumerate(body) if re.search(r'(?:150|l50|150\s*)\s*words',s,re.I)), None)
        # Early books sometimes give the word count before the assignment.
        if end is not None and end >= 2:
            body = body[:end+1]
    prompt = connected(body)
    evidence = reviewed.get(f'{test}-{number}')
    if evidence:
        if evidence['page'] != page.number + 1:
            raise ValueError(f'{book} Test {test} Writing {number}: source page changed')
        prompt = evidence['prompt']
    prompt = re.sub(r'\s+(?=(?:Summarise the information|Write a report for|Give reasons for your answer|(?:You should write|Write) at least)\b)',
                    '\n\n',prompt)
    visual = number == 1 and book.endswith('-a')
    result = {'number':number, 'prompt':prompt, 'sourcePages':[page.number+1], 'hasGraphic':visual}
    if visual:
        kind = ('map' if re.search(r'\bmaps?\b|layout|plans below|village of Chorleywood',prompt,re.I) else
                'diagram' if re.search(r'\bdiagram|life cycle|stages|forecast',prompt,re.I) else 'chart')
        result.update(graphicKind=kind, graphicFigures=[
            figure(page,out_dir,f'{book}-t{test}-w1-graphic',chart_crop(page,rows,bbox,book,test),trim=True)])
    # Every figure-dependent task retains the complete original assignment.
    if evidence or (book.endswith('-a') and number==1) or noised(prompt) or book in ('cam1-a','cam2-a'):
        result['figure'] = figure(page,out_dir,f'{book}-t{test}-w{number}',bbox)
    if not evidence and noised(prompt):
        raise ValueError(f'{book} Test {test}: check Writing Task {number} on page {page.number+1}')
    return result


def speaking_tasks(page, book, test, out_dir, reviewed):
    rect = page.rect
    rows = lines_of(page)
    if book in ('cam1-a','cam2-a'):
        box = pymupdf.Rect(rect.width/2 if book=='cam2-a' else 0, 0, rect.width,rect.height)
        text = [s.replace("`", "'").replace('exursion', 'excursion') for r,s in within(rows,box)]
        # Typeset heading of the candidate's card. Everything after the cue list
        # belongs to the interviewer and must not appear among the prompts.
        name = next(i for i,s in enumerate(text) if len(s)>4 and s.isupper() and
                    not re.search(r'SPEAKING|CUE CARD',s))
        ask = next(i for i,s in enumerate(text[name:],name) if re.search('Ask the examiner',s,re.I))
        end = next(i for i,s in enumerate(text[ask:],ask) if re.search(r'interviewer|information for the examiner',s,re.I))
        cues = '\n'.join('• '+s for s in text[ask+1:end]).replace('\n• (', ' (')
        prompt = '\n\n'.join([text[name],' '.join(text[name+1:ask]),text[ask]+'\n'+cues])
        entry = {'number':1,'prompt':prompt,'figure':figure(page,out_dir,f'{book}-t{test}-s1',box), 'hasGraphic':False,
                 'sourcePages':[page.number+1]}
        return {'sourceFormat':'legacy', 'parts':[entry]}
    starts = {}
    for r,s in rows:
        m = PART_HEADER.fullmatch(s)
        if m:
            starts[{'1':1,'2':2,'3':3,'I':1,'l':1,'':1}.get(m[1],1)] = r.y0
    if list(sorted(starts)) != [1,2,3]:
        # Some OCRs split the headers into multiple spans. Identify the printed
        # part using the cue 'Describe...' or the discussion subheading.
        for n,pat in [(1,r'(?i)the exam'),(2,r'(?i)^describe\b'),(3,r'(?i)^discuss.{0,3}on\s+topics')]:
            if n not in starts:
                pos = next((r.y0 for r,s in rows if re.search(pat,s)),None)
                if pos is not None:
                    starts[n]=pos-15
    if set(starts) != {1,2,3} or not starts[1]<starts[2]<starts[3]:
        raise ValueError(f'{book} Test {test}: missing speaking part header on PDF page {page.number+1}: {starts}')
    parts=[]
    for n in [1,2,3]:
        box=pymupdf.Rect(0,max(0,starts[n]-2),rect.width,starts.get(n+1,rect.height)-2)
        segment=within(rows,box)
        if n==2:
            # The standard timing paragraph sits in a separate right-hand column.
            right=[r.x0 for r,s in segment if re.search(r'(?i)you (?:will have|have one minute|can make)',s)]
            if right:
                segment=[(r,s) for r,s in segment if r.x0 < min(right)-4]
        text_rows=[s for _,s in segment if not PART_HEADER.fullmatch(s) and not re.fullmatch(r'\d+|[pP]\.\s*\d+|Example Speaking test video',s)]
        if n==1:
            ex=next((i for i,s in enumerate(text_rows) if re.fullmatch('EXAMPLE',s,re.I)),None)
            if ex is not None: text_rows=text_rows[ex+1:]
        prompt=connected(text_rows)
        evidence=reviewed.get(f'{test}-{n}')
        if evidence:
            if evidence['page']!=page.number+1: raise ValueError(f'{book} Test {test} Speaking {n}: source page changed')
            prompt=evidence['prompt']
        image = evidence or book not in ('cam17-a','cam3-a') or noised(prompt)
        if n == 2:
            # Use the original task card's line breaks when the source is
            # typeset. Otherwise use the physical lines in the checked transcript.
            raw = prompt.splitlines() if evidence else text_rows
            cue = next((i for i,s in enumerate(raw) if re.match(r'You should say',s,re.I)),None)
            if cue is not None:
                bullets = []
                for s in raw[cue+1:]:
                    s=s.strip().lstrip('•').strip()
                    if not s: continue
                    if not bullets or re.match(r'^(?:who|when|where|what|how|why|which|whether|(?:and )?explain)\b',s,re.I):
                        bullets.append(s)
                    else: bullets[-1] += ' ' + s
                if len(bullets)==1:
                    body,sep,explain=bullets[0].partition(' and explain ')
                    bullets=re.split(r'(?<! and)(?<! or)\s+(?=(?:where|when|who|what|how|why|which)\b)',body)
                    if sep: bullets.append('and explain '+explain)
                cues=re.sub(r'\b(and explain|and|or)\n',r'\1 ','\n'.join(bullets))
                prompt = ' '.join(raw[:cue])+'\n\nYou should say:\n'+re.sub(r'([.!?])\s*:$',r'\1',cues)
        if n == 1:
            prompt=re.sub(r'^([^?\n]{2,40}?) (?=(?:Do|How|What|Did|Are|Is|Where|When|Who|Which)\b)',r'\1\n',prompt)
        if n == 3:
            prompt=prompt.replace(' Example questions:', '\nExample questions:')
        entry={'number':n,'prompt':prompt,'sourcePages':[page.number+1], 'hasGraphic':False}
        if image: entry['figure']=figure(page,out_dir,f'{book}-t{test}-s{n}',box)
        if not evidence and noised(prompt):
            raise ValueError(f'{book} Test {test}: check Speaking Part {n} on page {page.number+1}')
        parts.append(entry)
    return {'parts':parts}


def writing_samples(doc, book):
    # This digitally typeset Academic edition includes both typed candidate
    # responses and examiner comments. Retain the candidates' own spelling.
    if book != 'cam17-a':
        return {}
    by_task={}
    current=None
    for i in range(126,138):
        blocks = doc[i].get_text('blocks',sort=True)
        lines = [clean_line(block[4]) for block in blocks]
        lines = [s for s in lines if s and s not in ('Sample Writing answers','Additional sample Writing answers in Resource Bank') and not s.isdigit()]
        flat='\n\n'.join(lines)
        m=re.search(r'TEST ([1-4]), WRITING TASK ([12])',flat)
        if m:
            current=(int(m[1]),int(m[2]))
            by_task[current]={'text':'','samplePages':[]}
            flat=flat[m.end():].strip()
        if current is None: raise ValueError(f'Unexpected writing sample on PDF {i+1}')
        by_task[current]['text']+='\n\n'+flat
        by_task[current]['samplePages'].append(i+1)
    for item in by_task.values():
        parts=re.split(r"Here is the examiner[’']s comment:\s*",item.pop('text').strip(),maxsplit=1)
        if len(parts)!=2: raise ValueError('Missing examiner comment')
        item['sample'],item['comment']=[s.strip() for s in parts]
    return by_task


def productive_skills(doc, book, numbers, out_dir):
    issues=[]
    result={}
    samples=writing_samples(doc,book) or collect_samples(doc,book,numbers,out_dir)
    # The reviewed transcription is tied to the physical PDF and page. Every
    # corrected task retains the original visual text for independent checking.
    spec=json.loads(Path(__file__).with_name('real-exam-writing-text.json').read_text('utf8')).get(book,{})
    with gzip.open(Path(__file__).with_name('real-exam-speaking-text.json.gz'),'rt',encoding='utf8') as stream:
        oral=json.load(stream).get(book,{})
    if spec or oral:
        with open(doc.name,'rb') as source:
            digest=hashlib.file_digest(source, 'sha256').hexdigest()
            if any(d['sha256']!=digest for d in (spec,oral) if d):
                raise ValueError(f'{book}: source changed, recheck the prompt transcriptions')
    for start,number in zip(WRITING_STARTS[book],numbers,strict=True):
        together=book=='cam11-g'
        spread=book=='cam2-a'
        first=doc[start-1]
        second=doc[start-1 if together else start]
        first_box,second_box=pymupdf.Rect(first.rect),pymupdf.Rect(second.rect)
        if spread:
            first_box.x0=first_box.width*.5
            second_box.x1=second_box.width*.5
        if together:
            matches=[r for r,s in lines_of(first) if re.search(r'(?i)TASK\s*2',s)]
            if len(matches)!=1: raise ValueError(f'Cannot locate second task on {book} page {start}')
            first_box.y1=second_box.y0=matches[0].y0-1
        tasks=[writing_task(first,1,book,number,out_dir,first_box,spec.get('tasks',{})),
               writing_task(second,2,book,number,out_dir,second_box,spec.get('tasks',{}))]
        for task in tasks: task.update(samples.get((number,task['number']),{}))
        speaking_page = doc[start if together or spread else start+1]
        result[number]={'number':number,'writing':{'tasks':tasks},
                        'speaking':speaking_tasks(speaking_page,book,number,out_dir,oral.get('parts',{}))}
    return result,issues

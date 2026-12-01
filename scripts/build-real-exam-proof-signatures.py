"""Rebuild offline release witnesses from the source PDFs and question-region ledgers."""
import argparse
import gzip
import hashlib
import json
import runpy
import tempfile
from functools import cache
from pathlib import Path

import pymupdf

from real_exam_copyedits import apply_book, apply_supplements
from real_exam_display_text import apply_group_text
from real_exam_reading_proofs import apply_reading_proofs, proofs
from real_exam_supplements import extract_supplements

HERE = Path(__file__).resolve().parent
PUBLISHED = HERE.parent / 'public' / 'real-exams'


def read(path):
    return json.loads(path.read_text('utf8'))


def signature(value):
    data = json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode()
    return hashlib.sha256(data).hexdigest()


def figure_id(page, output, name, rect):
    # Physical figure identities select the archived transcriptions. The
    # release verifier separately checks the existence of the artwork.
    return f'figures/{name}.webp'


def build(root):
    by_page = read(HERE / 'real-exam-passage-pages.json')
    titles = read(HERE / 'real-exam-passage-titles.json')
    published_titles = read(HERE / 'real-exam-titles.json')
    with gzip.open(HERE / 'real-exam-passage-ocr.json.gz', 'rt', encoding='utf8') as stream:
        ocr = json.load(stream)
    lr = runpy.run_path(str(HERE / 'extract-lr.py'))
    content = runpy.run_path(str(HERE / 'extract-passage-text.py'))['content']
    scanner = runpy.run_path(str(HERE/'extract-audioscripts.py'))['extract_scripts']
    extractor = runpy.run_path(str(HERE/'extract-real-exams.py'))
    books = read(PUBLISHED/'index.json')['books']
    paths = {name: root/path for name, path in read(HERE/'real-exam-sources.json')['books'].items()}
    @cache
    def scripts(name):
        with pymupdf.open(paths[name]) as pdf:
            tests, issues = scanner(pdf,name)
        if issues:
            raise ValueError(issues)
        return tests
    result = {}
    with tempfile.TemporaryDirectory() as work:
        supplements = extract_supplements(root,paths,Path(work),extractor['archive_text'],figure_id)
        apply_supplements(supplements)
        for appendix in supplements['papers']:
            result[appendix['id']] = signature([[p['number'],p.get('side',''),p['text']]
                                                 for skill in ['reading','writing'] for p in appendix[skill]])
        for entry in books:
            book = read(PUBLISHED / entry['shard'])
            name = book['id']
            # The shard supplies only the mapping of printed region IDs to questions.
            # Discard its display text before assembling the independent transcription.
            source = paths[name]
            key_file = HERE / 'real-exam-keys' / f'{name}.json'
            if key_file.is_file():
                with source.open('rb') as stream:
                    if hashlib.file_digest(stream,'sha256').hexdigest() != read(key_file)['sha256']:
                        raise ValueError(f'{name}: edition fingerprint changed')
            if name in extractor['READ_ONLY']:
                # Re-read the printed pages. Only the descriptive reason for
                # withholding a grade comes from the published catalog.
                tests = {t['number']:t for t in book['tests']}
                reasons = [dict(test=n,skill=skill,reason=v['reason']) for n,t in tests.items()
                           for skill,v in t.pop('readOnly',{}).items()]
                extractor['original_pages'](source,root,name,tests,reasons,Path(work),figure_id)
            with pymupdf.open(source) as document:
                for ordinal, test in enumerate(book['tests']):
                    number = str(test['number'])
                    edition = test.get('listening',{}).get('sourceBook',name)
                    script = scripts(edition)[test['number']]
                    if 'audioscripts' in test:
                        test['audioscripts'] = {str(n):copy for n,copy in script.items()}
                    else:
                        for p in test['listening']['parts']:
                            p['audioscript'] = script[p['number']]
                            p['audioscriptPages'] = script[p['number']].source_pages
                    for skill in ['reading','listening']:
                        paper = test.get(skill)
                        if not paper:
                            continue
                        for g in paper['groups']:
                            members = [q for q in paper['questions'] if q['group'] == g['id']]
                            apply_group_text(g,members)
                    for p in test.get('reading', {}).get('parts', []):
                        part = p['number']
                        label = f'{name} T{number} P{part}'
                        folios = by_page[name][number][str(part)]
                        p['sourcePages'] = [page for page, limit in folios]
                        p['title'] = published_titles[name][ordinal][part-1] or f'Reading Passage {part}'
                        p.pop('text')
                        if label not in proofs():
                            lines = {page: lr['body_lines'](document[page-1]) for page, limit in folios}
                            overrides = titles.get(name, {}).get(number)
                            fixed, _ = lr['make_part'](document,lines,part,folios,ocr.get(name,{}),content,
                                                       Path(work),name,overrides[part-1] if overrides else None,render_figures=False)
                            p['text'] = fixed['text']
                apply_book(name, book['tests'])
                apply_reading_proofs(name,book['tests'])
            for test in book['tests']:
                for skill, reference in test.get('readOnly',{}).items():
                    result[f"{name} T{test['number']} {skill} reference"] = signature([
                        [p['number'],p.get('side',''),p['text']] for p in reference['pages']
                    ])
                parts = test.get('listening',{}).get('parts',[])
                transcript_fields = [[p['number'],p['audioscriptPages'],p['audioscript']] for p in parts]
                if not parts:
                    transcript_fields = [[int(n),s] for n,s in test['audioscripts'].items()]
                result[f"{name} T{test['number']} scripts"] = signature(transcript_fields)
                for skill in ['reading','listening']:
                    paper = test.get(skill)
                    if not paper:
                        continue
                    identifier = f"{name} T{test['number']} {skill}"
                    result[identifier] = signature([
                        [[g['id'],g['sourcePages'],g['instruction'],g['text']] for g in paper['groups']],
                        [[q['number'],q['sourcePage'],q['prompt']] for q in paper['questions']],
                        [[p['number'],p['sourcePages'],p['title'],p['text']] for p in paper['parts']] if skill == 'reading' else []
                    ])
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('E:/yasi'))
    parser.add_argument('--output', type=Path, default=HERE/'real-exam-proof-signatures.json')
    options = parser.parse_args()
    options.output.write_text(json.dumps(build(options.root), indent=2, sort_keys=True)+'\n','utf8')

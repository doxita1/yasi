"""Reapply source-specific Cambridge copyedits to display fields.

Transcriptions are keyed by book, test, skill, physical folio and item. The
ledger contains presentation text only. The scoring keys live separately.

The local Cambridge 2 PDF crops the right edge of T4 reading questions 14-17
(physical leaf 42R). The missing line endings are also present in these copies:
https://ieltsextremes.com/wp-content/uploads/2020/11/Cambridge-ielts-2.pdf#page=86
https://jupiterstudyabroad.com/swjsa/wp-content/uploads/2020/04/TEST-4-2.pdf#page=6
The same edition's General Training Test B flow chart (local leaf 59R, printed
page 118) has a shaded example box. Its sentence and example answer were
checked against the legible scan on PDF page 119:
https://ieltsextremes.com/wp-content/uploads/2020/11/Cambridge-ielts-2.pdf#page=119
The variant spelling of Vallecchi's given name on Cambridge 1 leaf 71 was
checked against https://www.upwego.ru/reading/59.pdf#page=2.
"""
from functools import lru_cache
import gzip
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


@lru_cache(maxsize=1)
def copy_ledger():
    with gzip.open(HERE / 'real-exam-reviewed-copy.json.gz', 'rt', encoding='utf8') as source:
        return json.load(source)


def fields(test):
    for skill in ('reading', 'listening'):
        paper = test.get(skill, {})
        for group in paper.get('groups', []):
            for field in ('instruction', 'text'):
                yield f'{skill}/group/{group["id"]}/{field}', group, field
        for q in paper.get('questions', []):
            yield f'{skill}/question/{q["number"]}/prompt', q, 'prompt'
        if skill == 'listening':
            for part in paper.get('parts', []):
                yield f'listening/script/{part["number"]}', part, 'audioscript'
            for n in test.get('audioscripts', {}):
                yield f'listening/script/{n}', test['audioscripts'], n
        for frame in test.get('readOnly', {}).get(skill, {}).get('pages', []):
            yield f'{skill}/leaf/{frame["number"]}{frame.get("side","")}', frame, 'text'


def apply_book(book_id, tests):
    from real_exam_choice_repair import apply_choice_repair
    from real_exam_productive_copyedits import apply_productive

    for t in tests:
        key = f'{book_id}/{t["number"]}'
        patches = copy_ledger().get(key, {})
        for ident, obj, field in fields(t):
            if ident in patches:
                obj[field] = patches[ident]
    apply_choice_repair(book_id, tests)
    apply_productive(book_id, tests)


def apply_supplements(data):
    reviewed = {}
    for filename in ('real-exam-appendix-advertisements.json', 'real-exam-appendix-later-copy.json'):
        reviewed.update(json.loads((HERE / filename).read_text('utf-8-sig')))
    for paper in data['papers']:
        patches = copy_ledger().get(paper['id'], {})
        for skill in ('reading', 'writing'):
            for frame in paper[skill]:
                key = f'{skill}/leaf/{frame["number"]}{frame.get("side","")}'
                if key in patches:
                    frame['text'] = patches[key]
                if frame['figure'] in reviewed:
                    frame['text'] = reviewed[frame['figure']]


def refresh(directory):
    import runpy
    save = runpy.run_path(str(HERE / 'extract-real-exams.py'))['save']
    def load(path):
        return json.loads(path.read_text('utf8'))
    legacy = {}
    for shard in sorted(directory.glob('cam*.json')):
        book = load(shard)
        apply_book(book['id'], book['tests'])
        save(shard, book)
        for test in book['tests']:
            for frame in test.get('readOnly', {}).get('reading', {}).get('pages', []):
                legacy[frame['figure']] = frame['text']
    save(directory / 'archive-reading-text.json', legacy)
    path = directory / 'supplements.json'
    data = load(path)
    apply_supplements(data)
    save(path, data)


if __name__ == '__main__':
    from argparse import ArgumentParser
    ap = ArgumentParser(description=__doc__)
    ap.add_argument('--apply', action='store_true', required=True)
    ap.add_argument('--dir', type=Path, default=HERE.parent/'public/real-exams')
    refresh(ap.parse_args().dir)

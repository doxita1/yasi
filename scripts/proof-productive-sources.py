"""Rebuild writing/speaking text signatures from the source editions and page-bound transcriptions."""
from argparse import ArgumentParser
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import pymupdf

from real_exam_productive import WRITING_STARTS, productive_skills
from real_exam_productive_copyedits import apply_productive


def signature(item):
    values = [item['sourcePages'], item['prompt'], item.get('samplePages'), item.get('sample'), item.get('comment')]
    encoded = json.dumps(values, ensure_ascii=False, separators=(',', ':')).encode()
    return hashlib.sha256(encoded).hexdigest()


if __name__ == '__main__':
    scripts = Path(__file__).resolve().parent
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('E:/yasi'))
    args = parser.parse_args()
    index = json.loads((scripts.parent / 'public/real-exams/index.json').read_bytes())
    paths = json.loads((scripts/'real-exam-sources.json').read_bytes())['books']
    records = {}
    with TemporaryDirectory(prefix='yasi-productive-proof-') as directory:
        for book in index['books']:
            book_id = book['id']
            if book_id not in WRITING_STARTS:
                continue  # Academic 16/18 share the General speaking source.
            pdf = args.root / paths[book_id]
            with pdf.open('rb') as source:
                edition = hashlib.file_digest(source, 'sha256').hexdigest()
            numbers = [test['number'] for test in book['tests']]
            with pymupdf.open(pdf) as doc:
                tests, issues = productive_skills(doc, book_id, numbers, directory)
            if issues:
                raise ValueError(f'{book_id}: {issues}')
            apply_productive(book_id, tests.values())
            rows = {}
            for n, test in tests.items():
                for skill, name in [('writing', 'tasks'), ('speaking', 'parts')]:
                    for item in test[skill][name]:
                        rows[f'{n}/{skill}/{item["number"]}'] = signature(item)
            records[book_id] = {'pdf': edition, 'items': rows}
            print(book_id, len(rows), flush=True)
    destination = scripts / 'real-exam-productive-source.json'
    temporary = destination.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(records, indent=2) + '\n', encoding='utf-8', newline='\n')
    temporary.replace(destination)

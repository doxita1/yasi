"""Verified physical folios for the candidate scripts and examiner comments.

Older editions print the candidates' scripts in handwriting. The page-bound
transcription keeps those scripts separate from the examiner's typed feedback.
"""
import gzip
import hashlib
import json
from pathlib import Path

import pymupdf
from PIL import Image


STARTS = {
    'cam3-a': 163, 'cam4-a': 163, 'cam5-a': 163, 'cam6-a': 162,
    'cam7-a': 167, 'cam8-a': 161, 'cam9-a': 154, 'cam10-a': 154,
    'cam11-a': 131, 'cam12-a': 125, 'cam11-g': 129, 'cam12-g': 132,
    'cam13-g': 118, 'cam14-g': 130, 'cam15-g': 129,
    'cam13-a': [127, 128, 129, 130, 131, 132, 134, 135, 137],
    'cam14-a': [128, 129, 131, 132, 133, 134, 135, 136, 138],
    'cam15-a': [128, 129, 130, 132, 134, 135, 137, 138, 139],
    'cam16-g': [132, 133, 135, 136, 137, 139, 140, 141, 142],
    'cam17-g': [132, 133, 134, 135, 136, 137, 139, 140, 142],
    'cam18-g': [133, 134, 135, 136, 137, 138, 140, 141, 142],
}


def collect_samples(doc, book, numbers, out_dir):
    boundaries = STARTS.get(book)
    if boundaries is None:
        return {}
    ledger = Path(__file__).with_name('real-exam-keys') / (book + '.json')
    with open(doc.name, 'rb') as source:
        digest = hashlib.file_digest(source, 'sha256').hexdigest()
    if digest != json.loads(ledger.read_text('utf-8'))['sha256']:
        raise ValueError(f'{book}: recheck sample folios for this edition')
    with gzip.open(Path(__file__).with_name('real-exam-sample-text.json.gz'), 'rt', encoding='utf-8') as stream:
        transcription = json.load(stream)[book]
    if transcription['sha256'] != digest:
        raise ValueError(f'{book}: sample text is from another edition')
    if isinstance(boundaries, int):
        boundaries = list(range(boundaries, boundaries + 9))
    figures = Path(out_dir) / 'figures'
    figures.mkdir(parents=True, exist_ok=True)
    tasks = [(number, task) for number in numbers for task in (1, 2)]
    result = {}
    for key, first, end in zip(tasks, boundaries[:-1], boundaries[1:], strict=True):
        pages = list(range(first, end))
        images = []
        for n in pages:
            page = doc[n-1]
            zoom = 1230 / page.rect.width
            pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), colorspace=pymupdf.csGRAY, alpha=False)
            name = f'{book}-sample-p{n}.webp'
            Image.frombytes('L', (pix.width, pix.height), pix.samples).save(figures / name, 'WEBP', quality=80, method=3)
            images.append('figures/' + name)
        record = transcription['tasks'][f'{key[0]}-{key[1]}']
        if record['pages'] != pages or not record['sample'].strip():
            raise ValueError(f'{book} {key}: incomplete sample text')
        result[key] = {'samplePages': pages, 'sampleFigures': images, 'sample': record['sample']}
        if record.get('comment'):
            result[key]['comment'] = record['comment']
    return result

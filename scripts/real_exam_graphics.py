"""Render only the visual evidence used by a numbered question group.

Each ledger entry identifies an edition-specific group by its original crop
and its artwork by physical PDF page and rectangle in displayed PDF points.
This also covers diagrams that sit in the passage on a different page.
"""
import json
from pathlib import Path

import pymupdf
from PIL import ImageOps

REGIONS = json.loads(Path(__file__).with_name('real-exam-graphic-regions.json').read_text('utf8'))


def attach_graphics(tests, pdf_path, out):
    with pymupdf.open(pdf_path) as doc:
        for test in tests:
            for skill in ('listening', 'reading'):
                paper = test.get(skill)
                if not paper:
                    continue
                for group in paper['groups']:
                    original = Path(group['figures'][0]).name
                    entry = REGIONS.get(original)
                    group['hasGraphic'] = entry is not None
                    if entry is None:
                        continue
                    images = []
                    for index, (page, *bounds) in enumerate(entry['regions'], 1):
                        filename = f'{Path(original).stem}-graphic-{index}.webp'
                        dst = out / 'figures' / filename
                        dst.parent.mkdir(parents=True, exist_ok=True)
                        pix = doc[page - 1].get_pixmap(matrix=pymupdf.Matrix(2.6, 2.6),
                                                       clip=pymupdf.Rect(bounds), colorspace=pymupdf.csGRAY)
                        ImageOps.autocontrast(pix.pil_image(), cutoff=(0, 1)).save(dst, quality=92, method=5)
                        images.append('figures/' + filename)
                    group.update(graphicKind=entry['kind'], graphicFigures=images)

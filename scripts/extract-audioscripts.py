"""Extract Cambridge transcript sections by physical page, in printed reading order."""
import hashlib
import os
from pathlib import Path
import re
import unicodedata

import pymupdf

# Inclusive, one-based PDF pages. These end immediately before the official keys.
RANGES = {
    'cam1-a': (113, 135), 'cam2-a': (61, 70), 'cam3-a': (131, 152),
    'cam4-a': (131, 152), 'cam5-a': (129, 152), 'cam6-a': (128, 151),
    'cam7-a': (134, 156), 'cam8-a': (129, 150), 'cam9-a': (123, 143),
    'cam10-a': (123, 143), 'cam11-a': (102, 122), 'cam12-a': (96, 116),
    'cam13-a': (98, 118), 'cam14-a': (98, 119), 'cam15-a': (97, 119),
    'cam17-a': (96, 118), 'cam12-g': (103, 123), 'cam14-g': (100, 121),
    'cam15-g': (98, 120), 'cam16-g': (101, 123), 'cam17-g': (101, 123),
    'cam18-g': (105, 124), 'cam11-g': (100, 120), 'cam13-g': (89, 109),
}
PROJECT = Path(__file__).resolve().parents[1]
OCR = PROJECT / '.local' / 'tessdata'
CACHE = PROJECT / '.local' / 'real-exam-transcripts'
GROUP = re.compile(r'(?:SECTION|PART)\s*([1-4Il])[\s.:,|“”"]*', re.I)


class Transcript(str):
    """A plain JSON string paired with its physical source folios during extraction."""
    def __new__(cls, text, source_pages):
        value = super().__new__(cls, text)
        value.source_pages = source_pages
        return value


def transcript_page(doc, page_number, book, fingerprint):
    page = doc[page_number - 1]
    cache = CACHE / f'v5-{book}-{fingerprint}-{page_number}.txt'
    if cache.exists():
        return cache.read_text(encoding='utf-8')
    if book == 'cam17-a':
        text = page.get_text(sort=True)
    else:
        model = os.environ.get('TESSDATA_PREFIX') or str(OCR)
        # Re-OCR photographed text layers. The layout is upright in the rendered
        # pixmap even when the PDF's underlying coordinates are rotated.
        parts = [page.rect]
        if book == 'cam2-a':
            parts = [pymupdf.Rect(page.rect.x0, page.rect.y0, page.rect.x1/2, page.rect.y1),
                     pymupdf.Rect(page.rect.x1/2, page.rect.y0, page.rect.x1, page.rect.y1)]
        texts = []
        for clip in parts:
            pix = page.get_pixmap(dpi=240, clip=clip, colorspace=pymupdf.csRGB)
            with pymupdf.open('pdf', pix.pdfocr_tobytes(language='eng', tessdata=model)) as ocr:
                # Reordering by y-coordinate can interleave two dialogue lines
                # whose word boxes overlap vertically. Keep OCR line order.
                texts.append(ocr[0].get_text())
        text = '\n'.join(texts)
    CACHE.mkdir(parents=True, exist_ok=True)
    cache.write_text(text, encoding='utf-8')
    return text


def extract_scripts(doc, book_id):
    if book_id not in RANGES:
        return {}, []
    first, last = RANGES[book_id]
    tests = {}
    issues = []
    start_test = 5 if book_id.startswith('cam12-') else 1
    sections = []
    digest = hashlib.sha256(Path(doc.name).read_bytes()).hexdigest()[:16]
    for page_number in range(first, last + 1):
        try:
            page_text = transcript_page(doc, page_number, book_id, digest)
        except (RuntimeError, OSError) as exc:
            return {}, [dict(book=book_id, skill='audioscript', page=page_number, reason=str(exc))]
        page_text = re.sub(r'(?im)^\s*(SECTION|PART)\s*\n\s*([1-4Il])[. ]*$',r'\1 \2',page_text)
        for raw in page_text.splitlines():
            line = ' '.join(unicodedata.normalize('NFKC', raw).split())
            if book_id == 'cam6-a' and page_number in (139,140,141):
                line = line.replace('R-I-E~L-S-D-O-R-F','R-I-E-L-S-D-O-R-F')
            if book_id == 'cam11-g' and page_number in (105,106):
                line = line.replace('PE9Q 7QT','PE9 7QT')
            # Question anchors and "Example" are marginal annotations in the
            # printed book. OCR sometimes attaches a digit or punctuation.
            line = re.sub(r'(?<!\w)(?:Q|@)(?:\s?[0-9Il]{1,4}(?:[sgSI]|&\d*)?)(?:/Q?\d+)?', '', line)
            line = re.sub(r'(?<!\w)Example\s*$', '', line)
            line = re.sub(r'(?<!\w)_{1,3}(?!\w)|(?<=:)\s*=', ' ', line).strip()
            if not line or re.fullmatch(r'(?:[1-9]\d{1,2}|(?:practice\s*)?test\s*[1-8Il]?|(?:audio|tape)\s*scripts?)', line, re.I):
                continue
            match = GROUP.fullmatch(line)
            if match:
                sections.append((int(match[1]) if match[1].isdigit() else 1, page_number, [], set()))
            elif sections:
                line = re.sub(r'\s*\|\s*', ' I ', line).strip()
                line = re.sub(r'\bI\s+([’\'](?:m|ve|d|ll)\b)',r'I\1',line)
                sections[-1][2].append(line)
                sections[-1][3].add(page_number)
    numbers = [section[0] for section in sections]
    if numbers != [1, 2, 3, 4] * 4:
        return {}, [dict(book=book_id, skill='audioscript', sourcePages=[first,last],
                         reason='Unresolved section landmarks', detected=[s[:2] for s in sections])]
    for idx, (part, page, lines, folios) in enumerate(sections):
        test = start_test + idx // 4
        prose = ''
        for line in lines:
            speaker = re.match(r"^[\w][\w .'-]{0,24}:(?:\s|$)", line)
            prose += ('\n' if speaker and prose else ' ' if prose else '') + line
        if len(prose.split()) < 250:
            issues.append(dict(book=book_id, test=test, part=part, skill='audioscript', page=page,
                               reason='Insufficient transcript length'))
        else:
            tests.setdefault(test, {})[part] = Transcript(prose, sorted(folios))
    return tests, issues


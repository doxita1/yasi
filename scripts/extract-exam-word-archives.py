"""Cache text for readOnly originals, early speaking cards and image-only question groups.

Regenerate with: python scripts/extract-exam-word-archives.py --root E:/yasi --tessdata .local/tessdata
Node index builds and tests read the checked-in cache without a PDF runtime.
"""
import argparse
import gzip
import json
import re
import runpy
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pymupdf

from real_exam_archive_columns import read_leaf

HERE = Path(__file__).resolve().parent
SHARDS = HERE.parent / "public" / "real-exams"
OUTPUT = HERE / "exam-word-archive-pages.json.gz"
body_lines = runpy.run_path(str(HERE / "extract-lr.py"))["body_lines"]
running_header = re.compile(r"^(?:practice test \d+|r?reading|listening|speaking|test \d+|\d+)$", re.I)


def read_crop(task):
    figure, tessdata = task
    png = SHARDS.parent / figure.lstrip("/")
    pix = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.Pixmap(str(png)))
    pix.set_dpi(160, 160)
    raw = pix.pdfocr_tobytes(language="eng", tessdata=str(tessdata))
    with pymupdf.open(stream=raw, filetype="pdf") as doc:
        lines = doc[0].get_text().splitlines()
    return figure, "\n".join(line for line in lines if not re.fullmatch(
        r"(?:listening test audio.*|practice test \d+|test \d+|reading|listening|www\..*)",
        line.strip(), re.I))


def build(library, tessdata):
    corrections = json.loads(gzip.decompress((HERE / "real-exam-passage-ocr.json.gz").read_bytes()))
    ledger = json.loads((HERE / "real-exam-passage-pages.json").read_text("utf8"))
    paths = json.loads((HERE / "real-exam-sources.json").read_bytes())["books"]
    pages = {}
    crops = set()
    for shard in sorted(SHARDS.glob("cam*.json")):
        book = json.loads(shard.read_text("utf8"))
        for test in book["tests"]:
            for skill in ("reading", "listening"):
                paper = test.get(skill, {})
                for group in paper.get("groups", []):
                    controls = [q for q in paper["questions"]
                                if q["part"] == group["part"] and q["group"] == group["id"]]
                    if not group["text"] or any(not re.search("[A-Za-z]{2}", q["prompt"]) for q in controls):
                        crops.update(group["figures"])
            archives = dict(test.get("readOnly", {}))
            speaking = test.get("speaking", {})
            if speaking.get("sourceFormat") == "legacy":
                # The task card in a double spread is on the right, matching
                # the crop in real_exam_productive.speaking_parts().
                archives["speaking"] = {"pages": [
                    {"number": part["sourcePages"][0], "figure": part["figure"], "text": part.get("prompt"),
                     "side": "R" if book["id"] == "cam2-a" else None}
                    for part in speaking["parts"]]}
            for skill, archive in archives.items():
                with pymupdf.open(library / paths[book["id"]]) as doc:
                    for frame in archive["pages"]:
                        if frame.get("text"):
                            pages[frame["figure"]] = frame["text"]
                            continue
                        number, side = frame["number"], frame.get("side")
                        page = doc[number - 1]
                        width = page.rect.width / (2 if side else 1)
                        left = width if side == "R" else 0
                        if side:
                            archive_text = runpy.run_path(str(HERE / "extract-real-exams.py"))["archive_text"]
                            pages[frame["figure"]] = read_leaf(page, side, archive_text)
                            continue
                        # Follow the page ledger for older single-leaf snapshots.
                        rows = [(y, line) for x, y, ex, ey, line in body_lines(page)
                                if left <= (x + ex) / 2 < left + width
                                and not ((y < page.rect.height * .16 or ey > page.rect.height * .88)
                                         and running_header.fullmatch(line))]
                        parts = []
                        revised = corrections.get(book["id"], {}).get(str(number))
                        if revised and skill == "reading" and not side:
                            passage_pages = ledger[book["id"]][str(test["number"])]
                            limit = next(height for entries in passage_pages.values()
                                         for n, height in entries if n == number)
                            parts.append(revised)
                            rows = [row for row in rows if row[0] >= limit - 2]
                        parts.append("\n".join(line for _, line in rows))
                        pages[frame["figure"]] = "\n\n".join(parts).strip()
    # Use the exact printed crop displayed by the question UI. Unrelated page
    # regions (and the answer section of the book) never enter recognition.
    with ProcessPoolExecutor(max_workers=4) as pool:
        pages.update(pool.map(read_crop, ((crop, tessdata.resolve()) for crop in sorted(crops))))
    encoded = json.dumps(pages, ensure_ascii=False, separators=(",", ":")).encode("utf8")
    OUTPUT.write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("E:/yasi"))
    parser.add_argument("--tessdata", type=Path, default=HERE.parent / ".local" / "tessdata")
    args = parser.parse_args()
    build(args.root, args.tessdata)

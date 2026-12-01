"""Read Cambridge 2 by printed leaf and column in upright PDF coordinates."""
import re
import statistics

import pymupdf


# Folio and printed side -> (start of columns, end of columns, measured gutters).
# Full-width titles, questions below passages and source credits stay outside the columns.
COLUMNS = {
    (6, 'L'): (195, 550, (180, 294)), (6, 'R'): (0, 310, (541, 654)),
    (10, 'R'): (155, 570, (583,)), (11, 'L'): (0, 450, (261,)),
    (17, 'L'): (179, 580, (237,)), (17, 'R'): (0, 352, (592,)),
    (19, 'L'): (100, 575, (233,)), (19, 'R'): (0, 480, (590,)),
    (29, 'L'): (205, 580, (288,)), (29, 'R'): (0, 472, (664,)),
    (31, 'L'): (164, 575, (221,)), (31, 'R'): (0, 325, (618,)),
    (39, 'R'): (177, 575, (618,)), (40, 'L'): (0, 264, (217,)),
    (43, 'R'): (136, 575, (545, 662)), (44, 'L'): (0, 481, (202, 321)),
}


def leaf_bounds(page, side):
    """Physical gutter varies on each scanned spread. Locate its white strip."""
    words = page.get_text('words')
    guess = page.rect.width * .51
    def intersection_cost(x):
        return sum(max(0, 5 - max(w[0] - x, x - w[2], 0)) for w in words)
    split = min(range(round(guess - 42), round(guess + 42) + 1),
                key=lambda x: (intersection_cost(x), abs(x - guess)))
    r = pymupdf.Rect(page.rect)
    if side == 'L':
        r.x1 = split
    else:
        r.x0 = split
    return r


def column_text(words):
    if not words:
        return ''
    rows = []
    for w in sorted(words, key=lambda w: w[1]):
        if not rows or w[1] - rows[-1][0][1] > 2.8:
            rows.append([])
        rows[-1].append(w)
    for row in rows:
        row.sort(key=lambda w: w[0])
    margin = min(row[0][0] for row in rows)
    ys = [statistics.median(w[1] for w in row) for row in rows]
    deltas = [b-a for a, b in zip(ys, ys[1:]) if b-a > 5]
    leading = statistics.median(deltas) if deltas else 12
    paragraphs = []
    for i, row in enumerate(rows):
        line = ' '.join(w[4] for w in row)
        indent = row[0][0] - margin > 6
        if not paragraphs or ys[i]-ys[i-1] > leading*1.48 or (
                indent and re.search(r'[.!?]["”’\']?$', paragraphs[-1])) or re.match(r'^[A-H]\s+[A-Z]', line):
            paragraphs.append(line)
        else:
            paragraphs[-1] += ' ' + line
    return '\n\n'.join(paragraphs)


def read_leaf(page, side, archive_text):
    number = page.number + 1
    rect = leaf_bounds(page, side)
    if (number, side) not in COLUMNS:
        return archive_text(page, rect)
    start, end, cuts = COLUMNS[number, side]
    words = [w for w in page.get_text('words') if rect.x0 <= (w[0]+w[2])/2 < rect.x1]
    def section(x0, x1, y0, y1):
        return column_text([w for w in words if x0 <= (w[0]+w[2])/2 < x1 and y0 <= (w[1]+w[3])/2 < y1])
    boundaries = [rect.x0, *cuts, rect.x1]
    content = [section(rect.x0, rect.x1, 0, start)]
    content.extend(section(x0, x1, start, end) for x0, x1 in zip(boundaries, boundaries[1:]))
    # Footer questions are typeset as rows. Keep the original items and line breaks.
    content.append(archive_text(page, rect, end))
    return '\n\n'.join(s for s in content if s.strip())

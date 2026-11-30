"""Read edition-bound, visually proofread keys and audit the two printed columns.

The optional CLI compares the PDF text layer and two OCR readings with the
transcription. OCR disagreements require review and never replace a key.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import unicodedata

import pymupdf

KEY_START = {'cam3-a':153,'cam4-a':153,'cam5-a':153,'cam6-a':152,'cam7-a':157,
    'cam8-a':151,'cam9-a':144,'cam10-a':144,'cam11-a':123,'cam12-a':117,
    'cam13-a':119,'cam14-a':120,'cam15-a':120,'cam17-a':119,'cam12-g':124,
    'cam11-g':121,'cam13-g':110,
    'cam14-g':122,'cam15-g':121,'cam16-g':124,'cam17-g':124,'cam18-g':125}
ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.local' / 'real-exam-keys'


def words_for(page, dpi):
    pix = page.get_pixmap(dpi=dpi, colorspace=pymupdf.csRGB)
    data = pix.pdfocr_tobytes(language='eng', tessdata=os.getenv('TESSDATA_PREFIX') or str(ROOT/'.local/tessdata'))
    with pymupdf.open('pdf',data) as ocr:
        page = ocr[0]
        return [[round(w[0]/page.rect.width,4),round(w[1]/page.rect.height,4),
                 round(w[2]/page.rect.width,4),round(w[3]/page.rect.height,4),w[4]]
                for w in page.get_text('words')]


def get_words(doc,book,num,dpi):
    page=doc[num-1]
    pix=page.get_pixmap(matrix=pymupdf.Matrix(.5,.5))
    sig=hashlib.sha256(pix.samples).hexdigest()[:20]
    cache=CACHE/f'{book}-{num}-{sig}-{dpi}.json'
    if cache.exists():
        return json.loads(cache.read_text('utf8'))
    result=words_for(page,dpi)
    CACHE.mkdir(exist_ok=True,parents=True)
    cache.write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
    return result


def columns(words):
    # Find the two columns from the positions of aligned question numbers.
    from statistics import median
    xs=[w[0] for w in words if re.fullmatch(r'(?:[1-3]\d|40)',w[4]) and .35 < w[0] < .68 and w[1] < .84]
    if not xs:
        raise ValueError('Missing second key column')
    divide=median(xs)-.012
    rows=[]
    for col in [False,True]:
        lines=[]
        for w in sorted((w for w in words if (w[0]>=divide)==col),key=lambda w:(w[1]+w[3])/2):
            mid=(w[1]+w[3])/2
            if lines and abs(mid-lines[-1][0]) < max(.0033, .43*(w[3]-w[1])):
                lines[-1][1].append(w)
            else:
                lines.append((mid,[w]))
        for _,line in lines:
            line.sort(key=lambda w:w[0])
            s=' '.join(w[4] for w in line)
            if re.match(r'If\s*you\s*score',s,re.I):
                break
            rows.append(s)
    return rows

def native_words(page):
    words=[]
    for w in page.get_text('words'):
        r=pymupdf.Rect(w[:4])*page.rotation_matrix
        words.append([r.x0/page.rect.width,r.y0/page.rect.height,r.x1/page.rect.width,
                      r.y1/page.rect.height,w[4]])
    return words


def normalize(text):
    text=unicodedata.normalize('NFKC',text).replace('’',"'").replace('–','-').replace('—','-')
    text=re.sub(r'^\s*[^\w£$€(]+(?=[a-zA-Z(])','',text).strip()
    text=re.sub(r'\s*//\s*', ' // ',text)
    if re.fullmatch(r'(TRUE|FALSE|YES|NO|NOT\s*GIVEN)\s*(?://\s*\w+)?',text,re.I):
        return 'NOT GIVEN' if text.upper().startswith('NOT') else text.split()[0].upper()
    if re.fullmatch(r'[A-Z]|[ivx]+',text):return text
    return re.sub(r'\s+',' ',text).strip()


def parse_rows(rows):
    values={};groups={};pending=[];extra=None
    for raw in rows:
        row=normalize(raw)
        if re.search(r'(?:PART|SECTION|PASSAGE|Questions|answer key|scores|acceptable)',row,re.I):
            extra=None
            continue
        group=re.match(r'^(\d+)(?:\s*[-&,]\s*(\d+))?\s*[. ]*\s*(?:.?.?IN\s*)?(?:EITHER|ANY)\s*ORDER\b',row,re.I)
        if group:
            start=int(group[1]);end=int(group[2] or group[1])
            if start!=end and 0<end-start<=4:
                pending=list(range(start,end+1));groups.update({i:f'{start}-{end}' for i in pending})
            elif start==end:
                values[start]='[multiple items required]';extra=None
            continue
        label=re.match(r'^(\d{1,2})[.:]?\s+(.+)$',row)
        if label and 0<int(label[1])<=40:
            n=int(label[1]); extra=n
            values[n]=normalize(label[2]);pending=[]
        elif pending and re.fullmatch('[A-Za-z]{1,2}',row):
            n=pending.pop(0)
            values[n]=row
        elif extra and row and re.match(r"^[a-z(]",row) and not re.search(r'score|mark|conditions',row,re.I):
            values[extra]+=' '+row
    return values,groups


def evidence(doc,book,num):
    pg=doc[num-1]
    readings=[]
    for words in [native_words(pg),get_words(doc,book,num,300),get_words(doc,book,num,240)]:
        try:readings.append(parse_rows(columns(words)))
        except ValueError:readings.append(({},{}))
    return readings


def keynorm(s):
    return re.sub(r'\s+', '',s.casefold()).replace('’',"'").strip('.,')


def matching_candidates(proofs,n):
    candidates=[p[0].get(n,'') for p in proofs]
    for cand in candidates:
        if cand and sum(keynorm(cand)==keynorm(c) for c in candidates)>1:
            return cand
    return None

def get_keys(doc, book_id, test, skill):
    """Read the verified transcription for this exact edition and physical key page."""
    offset = test - (5 if book_id.startswith('cam12-') else 1)
    if book_id not in KEY_START or offset not in range(4) or skill not in ('reading','listening'):
        raise ValueError(f'Unknown printed paper {book_id} {test} {skill}')
    source=ROOT/'scripts/real-exam-keys'/(book_id+'.json')
    if not source.is_file():
        raise ValueError(f'{book_id}: official key transcription pending')
    ledger=json.loads(source.read_text('utf8'))
    if not hasattr(doc,'_real_exam_digest'):
        with open(doc.name, 'rb') as source_file:
            doc._real_exam_digest=hashlib.file_digest(source_file,'sha256').hexdigest()
    if ledger['sha256']!=doc._real_exam_digest:
        raise ValueError('Source edition fingerprint changed. Recheck numbered key pages.')
    page=KEY_START[book_id]+2*offset+int(skill=='reading')
    checked=ledger['keys'].get(str(page))
    if not checked:
        raise ValueError(f'Official key on PDF page {page} pending verification')
    answers=checked['answers']
    if len(answers)!=40 or not all(answers):
        raise ValueError(f'Incomplete transcription on PDF page {page}')
    return dict(enumerate(answers,1)),{int(k):v for k,v in checked['unordered'].items()},page


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('book', choices=sorted(KEY_START))
    parser.add_argument('pdf', type=Path)
    parser.add_argument('--report', type=Path, required=True)
    args = parser.parse_args()
    first = 5 if args.book.startswith('cam12-') else 1
    findings = []
    with pymupdf.open(args.pdf) as document:
        for test_number in range(first, first+4):
            for kind in ('listening', 'reading'):
                answers, _, page_num = get_keys(document, args.book, test_number, kind)
                readings = evidence(document, args.book, page_num)
                for number, answer in answers.items():
                    candidates = [table.get(number) for table, _ in readings]
                    if any(keynorm(answer) != keynorm(candidate or '') for candidate in candidates):
                        findings.append(dict(test=test_number, skill=kind, pdfPage=page_num,
                                             number=number, verified=answer, textLayer=candidates[0],
                                             ocr300=candidates[1], ocr240=candidates[2],
                                             consensus=matching_candidates(readings,number)))
    args.report.write_text(json.dumps(findings, ensure_ascii=False, indent=2), encoding='utf-8')

"""Build the offline OCR reading-page corrections for the fingerprinted local editions.

Usage: python scripts/extract-passage-text.py --root E:/yasi --tessdata .local/tessdata
PyMuPDF's embedded Tesseract reads only passage pages from the page ledger.
The application ships the resulting text, so deployment does not require OCR.
"""
import argparse
import difflib
import gzip
import json
import re
import runpy
from pathlib import Path

import pymupdf
from PIL import Image

HERE=Path(__file__).resolve().parent
lr=runpy.run_path(str(HERE/'extract-lr.py'))
clean=lr['clean']
PAGE_LEDGER=HERE/'real-exam-passage-pages.json'
OUTPUT=HERE/'real-exam-passage-ocr.json.gz'

def scrub(line):
    line=clean(line)
    line=re.sub(r'_+', ' ',line)
    line=re.sub(r'^[|:;_]+\s*|\s*[|_]+$', '',line)
    line=re.sub(r'^([A-N])\s+[_—-]+\s*',r'\1 ',line)
    line=line.replace('|','I') if "I’m" in line or len(line)>15 else line
    return re.sub(r'\s+',' ',line).strip()

def strip_running(rows,height):
    content=[]
    for x,y,ex,ey,line in rows:
        line=scrub(line)
        if not line or not re.search('[A-Za-z0-9]',line):continue
        if y>height*.87 and (re.fullmatch(r'\d{1,3}',line) or re.search(r'\bp\.\s*\d+',line)):continue
        if re.fullmatch(r'(?:Test|Reading)\s*[1-8Il]?[.:]?|(?:READING\s*)?(?:PASSAGE|SECTION)\s*[1-3lI]?|Questions?\s*[1-9Il]\d?\s*-\s*[1-9Il]\d?|(?:Passage\s*\d+\s*)?below\.|on the following pages\.|pages?\.',line,re.I):continue
        if re.match(r'^(?:You should spend|Read the (?:text|passage|information|article)|Passage \d+ (?:below|on pages?)|on (?:the )?(?:next|following) page|on pages? [\d-]+\.?$|www\.|facebook\.com)',line,re.I):continue
        if y<height*.09 and re.fullmatch(r'[\d.I ]+',line):continue
        content.append((x,y,ex,ey,line))
    return content

def ordered(rows,width):
    # Find a genuine gutter (many narrow lines on both sides). Only reorder
    # vertical bands in which both columns contain prose, preserving captions
    # and full-width introductions above or below those bands.
    prose=[r for r in rows if len(r[4])>=15]
    opts=[]
    for split in [width*x/100 for x in range(43,59)]:
        left=[r for r in prose if r[2]<=split]
        right=[r for r in prose if r[0]>=split]
        cross=[r for r in prose if r[0]<split<r[2]]
        opts.append((min(len(left),len(right))-len(cross)*.42,split,left,right))
    score,split,left,right=max(opts,key=lambda v:v[0])
    if score<5:return lr['flow'](rows)
    spans=sorted([r for r in prose if r[0]<split-6 and r[2]>split+6],key=lambda r:r[1])
    cuts=[]
    for r in spans:
        if not cuts or abs(cuts[-1]-r[1])>3:cuts.append(r[1])
    result=[]; rest=rows
    def columns(chunk):
        return lr['flow']([r for r in chunk if (r[0]+r[2])/2<split])+lr['flow']([r for r in chunk if (r[0]+r[2])/2>=split])
    for y in cuts:
        chunk=[r for r in rest if r[1]<y-3]
        result.extend(columns(chunk))
        across=[r for r in rest if y-3<=r[1]<y+3]
        result.extend(lr['flow'](across))
        rest=[r for r in rest if r[1]>=y+3]
    result.extend(columns(rest))
    return result

def content(rows,width,height):
    lines=ordered(strip_running(rows,height),width)
    paragraphs=[];paragraph='';last=None; title=None
    for r in lines:
        line=scrub(r[4])
        if re.fullmatch(r'[1-8]',line) and (not paragraph or r[1]<height*.25):continue
        if not line:continue
        new=not last or r[1]<last[1]-6 or r[1]-last[3]>5
        if last:
            new|=bool(re.match(r'^[A-N]\s+(?=[A-Z"\'])',line) or re.fullmatch('[A-N]',line) or re.match(r'^[-•]\s',line))
        if new and paragraph:
            paragraphs.append(paragraph);paragraph=''
        if paragraph.endswith('-') and line[0].islower():
            # Join a word divided at the right margin. Common compound words
            # keep their hyphen on the preceding line.
            paragraph+=line if re.search(r'(?:self|long|short|well|pre|non|co|post|high|low)-$',paragraph,re.I) else ''
            if paragraph.endswith('-'):paragraph=paragraph[:-1]+line
        else:paragraph=(paragraph+' '+line).strip()
        last=r
    if paragraph:paragraphs.append(paragraph)
    return '\n\n'.join(paragraphs)

def consensus(preferred,first,second):
    """Correct OCR spans only when two independent readings agree verbatim."""
    pattern=r"[^\W_]+(?:['’-][^\W_]+)*|[^\w\s]"
    matches=list(re.finditer(pattern,preferred))
    values=[m[0].casefold() for m in matches]
    def alternatives(text):
        result={}; tokens=list(re.finditer(pattern,text))
        words=[m[0].casefold() for m in tokens]
        for tag,a,b,c,d in difflib.SequenceMatcher(None,values,words,autojunk=False).get_opcodes():
            # Limit changes to short, locally aligned pieces of text. This
            # avoids treating two disagreed column orders as dictation errors.
            if tag=='equal' or b-a>7 or d-c>7 or a==b:continue
            if c<d:
                result[a,b]=text[tokens[c].start():tokens[d-1].end()]
            else:
                result[a,b]=''
        return result
    left=alternatives(first);right=alternatives(second)
    fixes=[(matches[a].start(),matches[b-1].end(),replacement)
           for (a,b),replacement in left.items()
           if replacement and replacement.casefold()==right.get((a,b),'').casefold()]
    for start,end,replacement in sorted(fixes,reverse=True):
        preferred=preferred[:start]+replacement+preferred[end:]
    return preferred


def page_ocr(page,book,dpi,cache,tessdata):
    path=cache/f'{book}-{page.number+1}.json' if cache else None
    if path and path.is_file():return json.loads(path.read_text('utf8'))
    result=page.get_textpage_ocr(language='eng',full=True,dpi=dpi,tessdata=str(tessdata.resolve())).extractDICT()
    return [(*tuple(pymupdf.Rect(ln['bbox'])*page.rotation_matrix),' '.join(s['text'] for s in ln['spans']))
            for block in result['blocks'] for ln in block.get('lines',[])]


def masked_ocr(page,book,tessdata,cache=None):
    """Use the native baselines to exclude pictures, not their neighbouring prose."""
    target=cache/f'{book}-{page.number+1}.json' if cache else None
    if target and target.is_file():return json.loads(target.read_text('utf8'))
    dpi=330
    pix=page.get_pixmap(dpi=dpi,colorspace=pymupdf.csRGB,alpha=False)
    rgb=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
    canvas=Image.new('RGB',rgb.size,'white')
    factor=dpi/72
    for x,y,x1,y1,t in lr['body_lines'](page):
        # Keep the original printed lines, margin paragraph letters, captions
        # and footnotes. Stray OCR over photographs is omitted. The page is
        # copied at its original scale, enabling correct column coordinates.
        if not re.search(r'[a-zA-Z]{2}|^[A-Z]$|^[0-9]+$',t):continue
        if len(re.findall(r'[\\@~^{}<>\[\]]',t))>3:continue
        box=(max(0,int((x-2)*factor)),max(0,int((y-1.5)*factor)),
             min(rgb.width,int((x1+2)*factor)),min(rgb.height,int((y1+1.5)*factor)))
        if box[2]>box[0] and box[3]>box[1]:canvas.paste(rgb.crop(box),box[:2])
    masked=pymupdf.Pixmap(pymupdf.csRGB,canvas.width,canvas.height,canvas.tobytes(),False)
    masked.set_dpi(dpi,dpi)
    with pymupdf.open(stream=masked.pdfocr_tobytes(language='eng',tessdata=str(tessdata.resolve())),filetype='pdf') as pdf:
        data=pdf[0].get_text('dict',flags=pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES)
    rows=[(*ln['bbox'],' '.join(s['text'] for s in ln['spans'])) for b in data['blocks'] for ln in b.get('lines',[])]
    if target:
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
    return rows


def revised_page(leaf,book,spec,limit,standard,native,tessdata,mask_cache=None):
    transcriptions=json.loads((HERE/'real-exam-passage-transcriptions.json').read_text('utf8'))
    verified=transcriptions.get(f'{book}-{leaf.number+1}')
    if verified:return verified
    if spec['method']=='regions':
        sections=[]
        if spec.get('prefix'):sections.append(spec['prefix'])
        for region in spec['rects']:
            box=pymupdf.Rect(region)&leaf.rect
            # Include descenders and characters at the margins of these
            # regions. Some editions place the PDF OCR word box several
            # points away from the actual baseline.
            initial=pymupdf.Rect(box)
            for word in leaf.get_text('words'):
                bounds=pymupdf.Rect(word[:4])*leaf.rotation_matrix
                if bounds.is_empty or not re.search('[A-Za-z]',word[4]):continue
                if (bounds&initial).get_area()>.65*bounds.get_area():box|=bounds
            box=(box+(-1,-1,1,1))&leaf.rect
            # Read each physical column on its own. Text from the neighbouring
            # column must never appear between two words on the same line.
            readings=[]
            for dpi in (280,330):
                pix=leaf.get_pixmap(clip=box,dpi=dpi,colorspace=pymupdf.csRGB,alpha=False)
                raw=pix.pdfocr_tobytes(language='eng',tessdata=str(tessdata.resolve()))
                with pymupdf.open(stream=raw,filetype='pdf') as fragment:
                    p=fragment[0]
                    readings.append(content(lr['lines'](p),p.rect.width,p.rect.height))
            rows=[r for r in lr['body_lines'](leaf) if box.contains(pymupdf.Point((r[0]+r[2])/2,(r[1]+r[3])/2))]
            native_column=content(rows,leaf.rect.width,leaf.rect.height)
            sections.append(consensus(*readings,native_column))
        result='\n\n'.join(sections)
    else:
        rows=masked_ocr(leaf,book,tessdata,mask_cache)
        masked=content([r for r in rows if r[1]<limit-2],leaf.rect.width,leaf.rect.height)
        result=consensus(masked,standard,native)
    if spec.get('start'):
        found=re.search(re.escape(spec['start']),result,re.I)
        if found:result=result[found.start():]
    for before,after in spec.get('replace',{}).items():
        result=result.replace(before,after)
    return result


def build(args):
    ledger=json.loads(PAGE_LEDGER.read_text('utf8'))
    layout=json.loads((HERE/'real-exam-passage-regions.json').read_text('utf8'))
    source=runpy.run_path(str(HERE/'extract-real-exams.py'))
    _,books,_=source['discover'](args.root.resolve())
    out={}
    for book,tests in ledger.items():
        if book=='cam17-a':continue
        with pymupdf.open(books[book]) as doc:
            corrections={}
            for parts in tests.values():
                for pages in parts.values():
                    for page,limit in pages:
                        leaf=doc[page-1]
                        def extract(rows):
                            return content([r for r in rows if r[1]<limit-2],leaf.rect.width,leaf.rect.height)
                        native=extract(lr['body_lines'](leaf))
                        standard=extract(page_ocr(leaf,book,220,args.cache,args.tessdata))
                        high=extract(page_ocr(leaf,book,330,args.high_cache,args.tessdata))
                        txt=consensus(high,standard,native)
                        spec=layout.get(book,{}).get(str(page))
                        if spec:
                            txt=revised_page(leaf,book,spec,limit,standard,native,args.tessdata,args.mask_cache)
                        if book=='cam11-a' and page==17:
                            txt=re.sub(r'estimated 10[?9°⁹]? hectares','estimated 10⁹ hectares',txt)
                        corrections[str(page)]=txt
            out[book]=corrections
    raw=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode()
    with open(args.output,'wb') as handle:
        handle.write(gzip.compress(raw,compresslevel=9,mtime=0))

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root',type=Path,default=Path('E:/yasi'))
    ap.add_argument('--tessdata',type=Path,default=HERE.parent/'.local/tessdata')
    ap.add_argument('--cache',type=Path,help='Optional cache of rotated page OCR bounding boxes.')
    ap.add_argument('--high-cache',type=Path,help='Optional cache of independent 330 dpi OCR rows.')
    ap.add_argument('--mask-cache',type=Path,help='Optional directory for OCR with photographs masked.')
    ap.add_argument('--output',type=Path,default=OUTPUT)
    build(ap.parse_args())

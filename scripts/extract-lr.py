"""Coordinate-preserving Cambridge paper extraction.

The physical page boundaries below refer to the local editions, not to the
printed folios. An entire objective paper is withheld if either its key or
its question groups fail alignment. No OCR is attempted on image-only books.
"""
import gzip
import difflib
import json
import re
import unicodedata
from pathlib import Path

import pymupdf as fitz
from PIL import Image, ImageOps

# Per test: listening start, reading start, writing start. Last entry: first key.
LAYOUT = {
    'cam3-a': ([12,34,58,80], [18,42,64,88], [31,55,77,101], 153),
    'cam4-a': ([11,35,58,82], [19,43,66,89], [32,55,79,101], 153),
    'cam5-a': ([11,33,56,79], [17,39,63,86], [30,53,76,99], 153),
    'cam6-a': ([11,34,56,79], [19,41,64,86], [31,53,76,99], 152),
    'cam7-a': ([15,38,61,86], [23,45,70,94], [35,58,83,106], 157),
    'cam8-a': ([9,32,55,80], [17,40,64,87], [29,52,77,100], 151),
    'cam9-a': ([2,25,48,71], [9,33,55,79], [22,45,68,93], 144),
    'cam10-a': ([3,26,50,73], [10,34,57,81], [23,47,70,94], 144),
    'cam11-a': ([9,32,56,79], [17,40,64,86], [29,53,76,99], 123),
    'cam12-a': ([11,31,54,75], [17,37,60,81], [28,51,72,93], 117),
    'cam13-a': ([11,33,55,77], [17,39,61,83], [30,52,74,95], 119),
    'cam14-a': ([11,33,54,76], [17,39,60,83], [30,51,73,95], 120),
    'cam15-a': ([11,32,53,75], [17,38,59,81], [29,50,72,94], 120),
    'cam17-a': ([10,31,53,75], [16,37,59,81], [28,50,72,93], 119),
    'cam11-g': ([10,33,55,78], [18,41,63,85], [31,53,76,98], 121),
    'cam13-g': ([3,24,46,68], [9,30,52,74], [21,43,65,86], 110),
    'cam12-g': ([11,33,54,81], [17,39,60,87], [30,51,78,100], 124),
    'cam14-g': ([11,34,55,78], [17,40,61,85], [31,52,75,97], 122),
    'cam15-g': ([10,32,54,76], [16,38,60,82], [29,51,73,95], 121),
    'cam16-g': ([13,35,57,79], [19,41,63,85], [32,54,76,98], 124),
    'cam17-g': ([11,35,57,79], [17,41,63,85], [32,54,76,98], 124),
    'cam18-g': ([12,34,59,82], [18,41,65,88], [31,56,79,102], 125),
}
ROMANS = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv']
HERE = Path(__file__).resolve().parent
REVISED_PASSAGES=json.loads((HERE/'real-exam-passage-regions.json').read_text('utf8'))

def clean(value):
    value = unicodedata.normalize('NFKC', value).replace('\ufeff','')
    value = re.sub(r'[\x00-\x1f\x7f]', ' ', value)
    value = value.translate(str.maketrans({'–':'-', '—':'-', '−':'-', '一':'-', '’':"'", '‘':"'",'“':'"', '”':'"'}))
    value = re.sub(r'\bJetter(s?)\b',r'letter\1',value)
    value = re.sub(r'\berosicm\b','erosion',value,flags=re.I)
    value = re.sub(r'\s+', ' ', value).strip()
    value = re.sub(r'\s+([.,?!:)])',r'\1',value)
    value = re.sub(r"(?<=\w)\s*'\s*(s|t|d|m|re|ve|ll)\b",r"'\1",value,flags=re.I)
    value = re.sub(r"(?<=[A-Za-z])\s+-\s+(?=[A-Za-z])","-",value)
    return re.sub(r'\(\s+', '(', value)

def lines(pg):
    data = pg.get_text('dict',flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)
    out=[]
    for block in data['blocks']:
        for ln in block.get('lines', []):
            text=clean(' '.join(s['text'] for s in ln['spans']))
            if text:
                box=fitz.Rect(ln['bbox'])*pg.rotation_matrix
                out.append((box.x0,box.y0,box.x1,box.y1,text))
    return out

HEAD = re.compile(r'^(?:SECTION\s*\d+\s*|PART\s*\d+\s*)?Q\s*u\s*estions?\s*[.:~]*\s*([1-9Iil]\s?\d?)(?:\s*(?:[-+~:ι]+|and|&|to)\s*([1-9Iil]\s?\d?))?\s*[.:]?$', re.I)
def heading(line):
    m=HEAD.fullmatch(line)
    if not m:return None
    conv=lambda t: int(re.sub('[Iil]','1',t.replace(' ','')))
    a,b=conv(m[1]),conv(m[2] or m[1])
    if 1<=a<=b<=40:return a,b
    return None

def body_lines(pg):
    rows=lines(pg); h=pg.rect.height
    return [r for r in rows if not (
        re.fullmatch(r'Test\s*\d+|Listening|Reading|p\.\s*\d+',r[4],re.I)
        or (r[1]>h*.9 or r[1]<h*.09) and re.fullmatch(r'\d+',r[4])
        or (r[1]>h*.9 and re.search(r'\bp\.\s*\d+',r[4])) or 'facebook.com' in r[4].lower() or 'Listening test audio' in r[4])]

def part_start(rows,kind):
    top=[r[4] for r in sorted(rows, key=lambda c:(round(c[1]/3), c[0])) if r[1]<260][:24]
    text=' '.join(top)
    pat=(r'\b(?:READING\s*)?(?:PASSAGE|SECTION)\s*([123I])\b' if kind=='reading'
         else r'\b(?:SECTION|PART)\s*([1234I])\b')
    m=re.search(pat,text,re.I)
    if m and (kind=='listening' or re.search(r'you\s*shou.{0,4}d\s*spend|read\s+the\s+text|SECTION\s*[123I]\s*Questions', text,re.I)):
        return int(m[1].replace('I','1'))
    return None

def read_paper(doc,begin,end,kind):
    pages={p:body_lines(doc[p-1]) for p in range(begin,end)}
    parts={1:begin}; headings=[]
    for p,rows in pages.items():
        part=part_start(rows,kind)
        if part and part not in parts:parts[part]=p
        # OCR engines sometimes place 'Questions' and the range in separate spans.
        for r in rows:
            text=r[4]
            if re.fullmatch('Questions?',text,re.I):
                adjacent=[c for c in rows if abs(c[1]-r[1])<4 and 0<=c[0]-r[2]<35]
                if adjacent:text+=' '+adjacent[0][4]
            found=heading(text)
            if found:
                headings.append((p,round(r[1]),*found))
    return pages,parts,sorted(set(headings))

def choose_groups(candidates):
    # A section heading (e.g. 1–10) often encloses several smaller question
    # groups. Prefer the finest exact partition that follows source order.
    memo={}
    def solve(start,after):
        if start==41:return []
        key=(start,after)
        if key in memo:return memo[key]
        best=None
        for idx in range(after,len(candidates)):
            g=candidates[idx]
            if g[2]!=start:continue
            rest=solve(g[3]+1,idx+1)
            if rest is not None and (best is None or len(rest)+1>len(best)):
                best=[g,*rest]
        memo[key]=best
        return best
    return solve(1,0)

def joined(rows):
    # Preserve line reading order in the PDF; lines of body paragraphs in the
    # next column must follow the bottom of the previous one.
    return '\n'.join(r[4] for r in rows)

def group_type(rows):
    txt=clean(joined(rows))
    low=txt.lower()
    # Limit to the question instructions; witnesses may include both examples
    # and distractors containing ordinary words like 'true' or 'yes'.
    lead=txt[:1000]
    comp=re.sub(r'\s+','',lead.lower())
    if 'notgiven' in comp and (re.search(r'\bTRUE\b',lead) or 'tr ue' in low or 'ifthestatementagreeswiththeinformation' in comp):
        return 'tfng', ['TRUE','FALSE','NOT GIVEN']
    if 'notgiven' in comp and (re.search(r'\bYES\b',lead) or 'claimsofthewriter' in comp or 'viewsofthewriter' in comp):
        return 'ynng', ['YES','NO','NOT GIVEN']
    romans=re.search(r'\b(i)\s*-\s*([ivx]{2,4}|[vx])\b',lead,re.I)
    if romans and romans[2].lower() in ROMANS:
        return 'matching', ROMANS[:ROMANS.index(romans[2].lower())+1]
    letter=re.search(r'\b(A)\s*-\s*([B-Z])\b',lead)
    if not letter:
        letter=re.search(r'\b(A)\s*,?\s*B\s*(?:,\s*C\s*)?(?:,\s*D\s*)?(?:,?\s*or\s*|,\s*)([C-F])\b',lead,re.I)
    if letter:
        typ='choice' if re.search(r'choose.{0,18}(?:right|correct|letters?)|choose\s+(two|three|four|five)',lead,re.I) else 'matching'
        return typ, [chr(x) for x in range(65,ord(letter[2].upper())+1)]
    if re.search(r'(?:one|two|three|four|more|ONLY)\s+(?:word|number)|\bwords?\s+(?:and|or|only|from|for)|words?\s*and\s*/\s*or|choose\s+your\s+answers\s+from\s+the\s+box',lead,re.I):
        return 'fill',[]
    return None,[]

def source_regions(pages,fr,to):
    out={}
    for p,rows in pages.items():
        if fr[0]<=p<=to[0]:
            out[p]=[r for r in rows if (p!=fr[0] or r[1]>=fr[1]-1.5) and (p!=to[0] or r[1]<to[1]-1.5)]
            if not out[p]:del out[p]
    return out


def flow(rows):
    """Text rows in visual, left-to-right order on a question page."""
    rows=sorted(rows,key=lambda r:(r[1],r[0]))
    flattened=[]
    for r in rows:
        if flattened and abs(r[1]-flattened[-1][0][1])<max(2.4,(r[3]-r[1])*.20):
            flattened[-1].append(r)
        else:flattened.append([r])
    return [(min(r[0] for r in line), min(r[1] for r in line), max(r[2] for r in line), max(r[3] for r in line),
             clean(' '.join(r[4] for r in sorted(line,key=lambda r:r[0])))) for line in flattened]

def effective_type(rows):
    # Numerical instruction precedes examples and question body. Some older
    # forms use italic lowercase L for uppercase I in option ranges.
    text=clean(joined(rows))
    text=re.sub(r'\bA\s*-\s*[l1]\b','A-I',text)
    text=re.sub(r'\b([A-Z])\s*,\s*([A-Z])or\s+',r'\1, \2 or ',text)
    if re.search(r'\b(?:Write|Choose|Use|USING|using)\s+(?:NO\s+MORE\s+THAN\s+)?(?:ONE|TWO|THREE|FOUR)\s+(?:WORD|NUMBER)',text[:310],re.I):
        return 'fill',[]
    typ,options=group_type([(0,0,0,0,text[:720])])
    explicit=re.search(r'\bwrite\s+(?:the\s+)?(?:correct|appropriate)\s+letters?\s*[,.:]?\s*A\s*-\s*([B-Z])\b',text[:620],re.I)
    if explicit and typ in ('matching','choice'):
        options=[chr(x) for x in range(65,ord(explicit[1].upper())+1)]
    if typ=='matching' and options and options[0]=='i':
        found={r[4].lower() for r in rows if r[4].lower() in ROMANS}
        if 'x' in found and options[-1]=='ix':options=ROMANS[:10]
    if typ=='choice' and re.search(r'choose\s+(?:two|three|four|five|six|seven|eight)\s+answers\s+from|match each|label the (?:map|plan|diagram)',text[:500],re.I):
        typ='matching'
    if not typ and re.search(r'\b(headings|List of Headings)\b',text,re.I):
        found={r[4].lower().split()[0] for r in rows if r[4]}
        seq=[v for v in ROMANS if v in found]
        if len(seq)>=4 and seq==ROMANS[:len(seq)]:return 'matching',seq
    return typ,options

def readable(text):
    return not re.search(r'[\u3400-\u9fff\ufffd\u3000-\u303f]|(?:[|~^]{2,})|[A-Za-z][|~][A-Za-z]',text)

def facsimile(pg,begin,end,book,out):
    # All coordinates in displayed, rotated PDF space. No answer-key pages
    # are rendered. One-bit PNG keeps diagrams and print legible at phone zoom.
    top=max(0,int(begin)-4); bottom=min(int(pg.rect.height),int(end)+1)
    if bottom<=top:return None
    width=pg.rect.width
    token=f'{book}-p{pg.number+1}-{top}-{bottom}.png'
    target=out/'figures'/token
    if not target.exists():
        target.parent.mkdir(parents=True,exist_ok=True)
        clip=fitz.Rect(0,top,width,bottom)
        pix=pg.get_pixmap(matrix=fitz.Matrix(1.95,1.95),clip=clip,colorspace=fitz.csGRAY,alpha=False)
        im=Image.frombytes('L',(pix.width,pix.height),pix.samples)
        im=ImageOps.autocontrast(im,cutoff=.2).point(lambda x:255 if x>184 else 0,mode='1')
        bounds=ImageOps.invert(im.convert('L')).getbbox()
        if bounds:
            x0,y0,x1,y1=bounds
            im=im.crop((max(0,x0-8),max(0,y0-5),min(im.width,x1+8),min(im.height,y1+5)))
        im.save(target,optimize=True)
    return '/real-exams/figures/'+token

def word_similarity(native,ocr):
    tokens=lambda x: re.findall(r"[a-z]+|[0-9]+",x.lower())
    return difflib.SequenceMatcher(None,tokens(native),tokens(ocr)).ratio()


def make_part(doc,pages,part,passage_pages,corrections,render_text,out,book,official_title):
    # The page ledger comes from the reading section and the physical question
    # headings. A long passage following an exercise on the previous page is
    # still reading material, even when its paragraph labels resemble options.
    texts=[];figs=[];body_pages=set();title=None;source=[]
    for page,limit in passage_pages:
        pg=doc[page-1]; source.append(page)
        rs=[r for r in pages[page] if r[1]<limit-2]
        native=render_text(rs,pg.rect.width,pg.rect.height)
        ocr=corrections.get(str(page),'')
        text=native
        if book!='cam17-a':
            if ocr and (str(page) in REVISED_PASSAGES.get(book,{}) or not readable(native) or word_similarity(native,ocr)<.92):
                text=ocr
            # A short page consisting of charts, e.g. Cambridge 3 Test 4
            # Figures 3–4, is preserved as an image with its original axes.
            if book=='cam3-a' and page==98:text=''
            if len(text.split())<12:text=''
            fig=facsimile(pg,0,limit-3,book,out)
            if fig:figs.append(fig)
        if limit>=pg.rect.height-1:body_pages.add(page)
        if text and readable(text):
            texts.append(text)
            if not title:
                for candidate in text.split('\n\n'):
                    candidate=candidate.strip()
                    if 2<len(candidate)<=110 and len(candidate.split())<=18 and re.search('[A-Za-z]{2}',candidate):
                        title=candidate
                        break
    title=official_title if official_title is not None else title
    if not title or (official_title is None and (len(title)>82 or re.match(r'^[A-N]\s+[A-Z]',title))):
        title=f'Reading {"section" if book.endswith("-g") else "passage"} {part}'
    paragraphs='\n\n'.join(texts).split('\n\n')
    # Remove the printed title, including titles set over several display
    # lines, but preserve the subtitle and the beginning of the article.
    normalized=lambda v: re.sub('[^a-z0-9]','',v.lower())
    variants=[(difflib.SequenceMatcher(None,normalized(' '.join(paragraphs[:count])),normalized(title)).ratio(),count)
              for count in range(1,min(6,len(paragraphs))+1) if len(' '.join(paragraphs[:count]))<=len(title)*1.7+12]
    if variants:
        ratio,count=max(variants)
        if ratio>.58:paragraphs=paragraphs[count:]
    return {'number':part,'title':title, 'text':'\n\n'.join(paragraphs),
            'figures':figs,'sourcePages':source},body_pages


def find_prompt(regs,n,typ,first,last):
    needle=re.compile(r'(?<![\w-])'+str(n)+r'(?![\w-])')
    other={str(i) for i in range(first,last+1) if i!=n}
    blank=re.compile(r'(?:[.·…_ ]{4,})')
    def contains_other_item(line):
        return bool(other.intersection(re.findall(r'(?<![\w-])\d{1,2}(?![\w-])',line)))
    candidates=[]
    for page,rows in regs.items():
        merged=flow(rows)
        for ix,r in enumerate(merged):
            s=r[4]
            if heading(s) or re.search(r'^(?:Questions?|Section|Part|Reading|Write|Choose|In box|Example|p\.)\b',s,re.I):continue
            hit=needle.search(s)
            if not hit or contains_other_item(s):continue
            before=s[:hit.start()];after=s[hit.end():]
            lead_number=not before.strip(' •')
            gap=bool(blank.search(after[:15]))
            # Distinguish numbered sentence-completion prompts from numerals
            # inserted at the answer gap in unnumbered notes and tables.
            numbered_sentence=lead_number and bool(re.match(r"\s+[A-Za-z]",after)) and bool(blank.search(after))
            if typ=='fill' and not numbered_sentence:
                prompt=before+' ____ '+after
                if ix and hit.start()<8 and not s.startswith('•'):
                    previous=merged[ix-1]
                    if -6<=r[1]-previous[3]<6 and len(previous[4])>20 and not re.search(r'[.!?:]$',previous[4]) and not contains_other_item(previous[4]) and not heading(previous[4]):
                        prompt=previous[4]+' '+prompt
            elif lead_number:prompt=after.lstrip(' .:•-')
            else:continue
            for following in merged[ix+1:ix+4]:
                if re.search(r'[.!?:]$',prompt) or following[1]-r[3]>=5 or following[1]-r[3]<-6:break
                line=following[4]
                if contains_other_item(line) or heading(line) or re.match(r'^(?:[A-J]|[1-9]\d?|•)(?:\s|$)|^(?:Questions?|Section|Part|Options|Write|Choose)\b',line):break
                prompt+=' '+line
                r=following
            prompt=clean(blank.sub(' ____ ',prompt)).strip(' •·‹›')
            if readable(prompt) and re.search('[A-Za-z]{3}',prompt):
                score=3 if gap or lead_number else 2 if hit.end()==len(s) else 1
                candidates.append((score,page,prompt))
    if not candidates:return None,''
    _,page,prompt=max(candidates,key=lambda x:x[0])
    return page,prompt


def numbered_leaf(regions,number):
    """Locate the printed item independently of both answer-key columns."""
    token=re.compile(r'(?<![\w.\d+-])'+str(number)+r'(?![\w\d+-])')
    for page,rows in regions.items():
        for row in rows:
            value=row[4]
            if re.search(r'questions?|in boxes|next to|parts?\s+\d|section\s+\d|^p\.?\s*\d+',value,re.I):
                continue
            if token.search(value):return page
    return None


def record_issue(skill,test,reason):
    return {'skill':skill,'test':test,'reason':reason}

def extract_paper(doc,book,kind,begin,end,keys,unordered,key_page,out,repairs,witnesses,passage_ledger,corrections,render_text,titles):
    pages,starts,anchors=read_paper(doc,begin,end,kind)
    extra=repairs.get('anchors',[])
    anchors=sorted(set(anchors) | set(map(tuple,extra)))
    for p,y in repairs.get('drop',[]):
        anchors=[v for v in anchors if not(v[0]==p and abs(v[1]-y)<=2)]
    starts.update({int(i):v for i,v in repairs.get('parts',{}).items()})
    defs=choose_groups(anchors)
    if not defs:raise ValueError('Question headings do not cover Q1–40: '+', '.join(f'{a}–{b} (p{p})' for p,y,a,b in anchors))
    if kind=='listening':
        for part in range(1,5):
            first=next((g for g in defs if g[2]==(part-1)*10+1),None)
            if first:starts[part]=first[0]
    want=3 if kind=='reading' else 4
    if sorted(starts)!=list(range(1,want+1)):raise ValueError(f'Part boundaries not verified: {starts}')
    if list(starts[i] for i in range(1,want+1))!=sorted(set(starts.values())):raise ValueError(f'Unexpected part order: {starts}')
    parts=[];body_pages=set()
    for part in range(1,want+1):
        if kind=='reading':
            item,read=make_part(doc,pages,part,passage_ledger.get(str(part),[]),corrections,render_text,out,book,titles[part-1] if titles else None)
            if not item['text'] and not item['figures']:raise ValueError(f'Reading passage {part} missing')
            parts.append(item);body_pages.update(read)
        else:parts.append({'number':part,'title':f'Part {part}','text':'','sourcePages':list(range(starts[part],starts.get(part+1,end)))})
    groups=[];questions=[]
    for i,g in enumerate(defs):
        p,y,a,b=g
        part=max(k for k,v in starts.items() if v<=p)
        endp=starts.get(part+1,end)
        finish=min((endp,0),defs[i+1][:2] if i+1<len(defs) else (end,0))
        regs=source_regions(pages,g[:2],finish)
        # Covered source pages include bitmap-only leaves of otherwise
        # searchable editions. Keep the complete question area even when a
        # missing text layer supplies zero bounding boxes.
        for leaf in range(p,finish[0]):
            if leaf in pages:regs.setdefault(leaf,[])
        # Include a continuation before the following heading only if the page
        # contains real question material. Running titles and empty margins do
        # not belong to either exercise.
        if finish[0]!=p and finish[0] in regs:
            previous_text=' '.join(r[4] for r in regs[finish[0]])
            if len(previous_text)<55 and finish[1]<doc[finish[0]-1].rect.height*.22:
                regs.pop(finish[0])
        regs={leaf:rs for leaf,rs in sorted(regs.items()) if leaf==p or leaf not in body_pages}
        allrows=[row for rs in regs.values() for row in flow(rs)]
        typ,opts=effective_type(allrows)
        repair=repairs.get('types',{}).get(str(a))
        if repair:
            typ,spec=repair
            if isinstance(spec,list):opts=spec
            elif spec=='roman':opts=ROMANS[:10]
            elif spec.startswith('i-'):opts=ROMANS[:ROMANS.index(spec[2:])+1]
            elif len(spec)==1:opts=[chr(x) for x in range(65,ord(spec)+1)]
            elif typ=='tfng':opts=['TRUE','FALSE','NOT GIVEN']
            elif typ=='ynng':opts=['YES','NO','NOT GIVEN']
            else:opts=[]
        if typ is None:raise ValueError(f'Q{a}–{b} (p{p}): unreadable question-type or option declaration')
        group_id=a
        text=joined(allrows)
        figures=[]
        for num,rs in regs.items():
            next_y=finish[1] if num==finish[0] else doc[num-1].rect.height
            top=y if num==p else 0
            bottom=min(next_y-3,doc[num-1].rect.height-8)
            # Include bottom artwork in large maps/plans even if it lacks text.
            if re.search(r'\b(?:map|diagram|plan|chart|picture)\s+below',text,re.I) and num!=finish[0]:bottom=doc[num-1].rect.height*.94
            figures.append(facsimile(doc[num-1],top,bottom,book,out))
        instruction=' '.join(r[4] for r in allrows[:5] if r[4])[:430]
        if not instruction or not readable(instruction):instruction=f'Questions {a}–{b}'
        groups.append({'id':group_id,'part':part,'instruction':instruction,'text':text if readable(text) else '', 'figures':[v for v in figures if v],'sourcePages':list(regs),'first':a,'last':b})
        group_type_name,group_options=typ,opts
        for n in range(a,b+1):
            typ,opts=repairs.get('questionTypes',{}).get(str(n),(group_type_name,group_options))
            ans=keys.get(n,'')
            if not ans:raise ValueError(f'Q{n}: official answer missing (p{key_page})')
            selection_count=0
            if opts and a==b and re.search(r'(?:choose|select)\s+(TWO|THREE)\s+letters',text,re.I):
                selection_count=3 if re.search(r'(?:choose|select)\s+THREE\s+letters',text,re.I) else 2
                variants=[v.split() for v in re.split(r'\s*/\s*',ans.upper())]
                if any(len(v)!=selection_count or len(set(v))!=selection_count or not set(v)<=set(opts) for v in variants):
                    raise ValueError(f'Q{n}: invalid combination {ans!r} for {opts}')
            elif opts:
                match=next((v for v in opts if v.casefold()==ans.casefold()),None)
                if match is None:raise ValueError(f'Q{n}: official answer {ans!r} on PDF p{key_page} is outside the options {opts} declared on question p{p}. Entire paper withheld.')
                ans=match
            elif re.fullmatch(r'[A-J]|TRUE|FALSE|NOT ?GIVEN|YES|NO|ii+|iii?v|vii+',ans):
                raise ValueError(f'Q{n}: {ans!r} incompatible with a fill-in instruction on p{p}')
            page=numbered_leaf(regs,n)
            witness='text-layer'
            if not page and (n in unordered or a==b):
                page=p
                witness='printed-heading'
            if not page:
                recorded=witnesses.get(str(n))
                if recorded and recorded[0] in regs:
                    page,witness=recorded
            if not page:raise ValueError(f'Q{n}: numbered question not verified on source pages {list(regs)}')
            _,prompt=find_prompt({page:regs.get(page,[])},n,typ,a,b)
            if n in unordered:
                for pos,line in enumerate(allrows):
                    if re.search(r'\bwhich\s+(?:two|three|four|five)\b',line[4],re.I):
                        prompt=line[4]
                        for continuation in allrows[pos+1:pos+4]:
                            if '?' in prompt or re.match(r'^[A-K](?:\s|$)',continuation[4]):break
                            prompt+=' '+continuation[4]
                        break
            if not prompt or not readable(prompt):
                prompt=f'请作答上方原题中标为 {n} 的题目。'
            q={'number':n,'type':typ,'answer':ans,'group':group_id,'part':part,'prompt':prompt,'sourcePage':page,'numberEvidence':witness,'answerPage':key_page}
            if selection_count:q['selectionCount']=selection_count
            if opts:q['options']=opts
            if n in unordered:q['unorderedGroup']=str(unordered[n])
            questions.append(q)
    return {'questions':questions,'groups':groups,'parts':parts,'answerPage':key_page}

def extract_book(pdf_path, book_id, test_numbers, out_dir):
    import runpy
    out_dir=Path(out_dir)
    plan=LAYOUT.get(book_id)
    if not plan:return {},[record_issue('listening/reading',None,'This edition requires a separately verified page layout.')]
    repairs_file=HERE/'real-exam-layout-repairs.json'
    repairs=json.loads(repairs_file.read_text(encoding='utf8')).get(book_id,{}) if repairs_file.is_file() else {}
    extra_file=HERE/('real-exam-layout-early.json' if book_id=='cam3-a' else 'real-exam-layout-general.json')
    if extra_file.is_file():
        repairs.update(json.loads(extra_file.read_text(encoding='utf8')).get(book_id,{}))
    witness_file=HERE/'real-exam-number-evidence.json'
    witnesses=json.loads(witness_file.read_text(encoding='utf8')).get(book_id,{}) if witness_file.is_file() else {}
    all_pages=json.loads((HERE/'real-exam-passage-pages.json').read_text('utf8')).get(book_id,{})
    with gzip.open(HERE/'real-exam-passage-ocr.json.gz','rt',encoding='utf8') as stream:
        corrections=json.load(stream).get(book_id,{})
    render_text=runpy.run_path(str(HERE/'extract-passage-text.py'))['content']
    titles=json.loads((HERE/'real-exam-passage-titles.json').read_text('utf8')).get(book_id,{})
    keys_path=HERE/'real-exam-keys.py'
    get_keys=runpy.run_path(str(keys_path)).get('get_keys') if keys_path.is_file() else None
    result={};issues=[]
    ls,rs,ws,key_start=plan
    with fitz.open(pdf_path) as doc:
        for i,test in enumerate(test_numbers):
            result[test]={}
            for idx,(kind,start,end) in enumerate([('listening',ls[i],rs[i]),('reading',rs[i],ws[i])]):
                try:
                    if get_keys:keys,unordered,kp=get_keys(doc,book_id,test,kind)
                    else:raise ValueError('Independent key verification pending')
                    if set(keys)!=set(range(1,41)):raise ValueError('Missing official answers: '+str(sorted(set(range(1,41))-set(keys))))
                    result[test][kind]=extract_paper(doc,book_id,kind,start,end,keys,unordered,kp,out_dir,repairs.get(f'{test}-{kind}',{}),witnesses.get(f'{test}-{kind}',{}),all_pages.get(str(test),{}),corrections,render_text,titles.get(str(test)))
                except ValueError as exc:issues.append(dict(record_issue(kind,test,str(exc)),book=book_id))
    return result,issues


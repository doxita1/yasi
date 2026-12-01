"""The older composite editions have an additional General Reading/Writing appendix.

The ranges are inclusive physical PDF pages, independently checked against the
printed Test A/B, Writing Task 1 and following Test/Tapescripts headings.
"""
import hashlib
import gzip
import json
from pathlib import Path

import pymupdf

from real_exam_productive import figure

# (first reading page, first writing page, last writing page). Cambridge 2
# is two printed leaves per physical page, split left-to-right while rendering.
MODULES = {
    1: [(100,111,112)], 2: [(47,53,53),(54,60,60)],
    3: [(104,116,117),(118,129,130)], 4: [(104,116,116),(117,130,130)],
    5: [(102,114,114),(115,128,128)], 6: [(102,114,114),(115,127,127)],
    7: [(109,121,121),(122,133,133)], 8: [(103,115,115),(116,128,128)],
    9: [(96,109,109),(110,122,122)], 10: [(97,109,109),(110,122,122)],
}
EARLY_SOURCE_HASH = {
    1: '93ba03c19ef5ab281e7282a60a6da5224e5b77cbe2bd66c75e81c180a784e527',
    2: 'c4cda460f7db248583e91509813829a5944e6a459cdf3b11501968216dfda32d',
}


def extract_supplements(root, sources, out, archive_text, render_figure=figure):
    papers=[]
    with gzip.open(Path(__file__).with_name('real-exam-supplement-text.json.gz'), 'rt', encoding='utf8') as file:
        corrected = json.load(file)
    for volume,ranges in MODULES.items():
        path=sources[f'cam{volume}-a']
        signature=EARLY_SOURCE_HASH.get(volume)
        if signature is None:
            ledger=Path(__file__).with_name('real-exam-keys')/f'cam{volume}-a.json'
            signature=json.loads(ledger.read_text('utf8'))['sha256']
        with path.open('rb') as source:
            if hashlib.file_digest(source,'sha256').hexdigest()!=signature:
                raise ValueError(f'剑{volume} G 类附卷的本地 PDF 已变更，需重新核对页码')
        with pymupdf.open(path) as doc:
            for index,(first,writing,last) in enumerate(ranges):
                ref='General Training Module' if volume==1 else ('Test A' if index==0 else 'Test B')
                id=f'cam{volume}-appendix-{index+1}'
                paper={'id':id,'title':f'剑桥雅思 {volume} General Training · {ref}',
                       'sourcePath':path.relative_to(root).as_posix(),'reading':[],'writing':[]}
                for number in range(first,last+1):
                    page=doc[number-1]
                    skill='reading' if number<writing else 'writing'
                    for side in (('L','R') if volume==2 else ('',)):
                        box=pymupdf.Rect(page.rect)
                        if side=='L': box.x1=box.width/2
                        if side=='R': box.x0=box.width/2
                        frame={'number':number,'figure':'supplements/'+render_figure(page,out/'supplements',
                               f'{id}-p{number}{side.lower()}',box)}
                        frame['text']=corrected.get(frame['figure']) or archive_text(page,box)
                        if side: frame['side']=side
                        paper[skill].append(frame)
                papers.append(paper)
    return {'papers':papers}

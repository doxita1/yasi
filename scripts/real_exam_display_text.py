"""Only expose optional objective-question text when its OCR is legible.

The complete printed question group, including all captions and instructions,
remains visible in the question workspace. The independently transcribed key
and the physical question/answer page mapping are never inferred from this
display text.
"""
import re

# Observed in the locally supplied editions. These are not answer substitutions:
# ambiguous words or concatenated fragments are not guessed back into English.
DAMAGED_WORDS = frozenset("""
abietifo accou ajor appropr areae behavi bodylanguage cauee cltiee cltlee
conferenc ctivity deeign defin deosions descnptions deveioped diffi durin ects
essentia eunllght ewit facil frec hanctle ibout idence ider incompiete inspi
itants ities leamng licen ligh llllia looke musicalinstrument nhab ocalories
oice opene paeeee particip proj provi publi ragraph rary rbgtuire
rcent rdance recommen reepondente requi resu rmer rried skil slands specia
surtace survi tjcience tallvuildinge teiepathy theee therr tigate treee tuency
umented unusua usto visiitors wate erosicm jetter
""".split())
SIGNS = re.compile(r'[{}<>~^\\\uFFFD]|[a-z][0-9][a-z]|[a-z][@_][a-z]|\bo{4,}\b|[a-z][|][a-z]',re.I)
EMAIL = re.compile(r'\b[\w.%+-]+@[\w.-]+\.[A-Z]{2,}\b',re.I)
WORD = re.compile(r'[A-Za-z]+')


def damaged(value):
    text=EMAIL.sub('',value)
    return bool(SIGNS.search(text)) or any(w.lower() in DAMAGED_WORDS for w in WORD.findall(text))


def check_display(tests):
    for test in tests:
        for skill in ('reading','listening'):
            paper=test.get(skill)
            if not paper:continue
            groups={g['id']:g for g in paper['groups']}
            for group in groups.values():
                if not group['figures']:raise ValueError('Missing original printed question group')
                if damaged(group['instruction']):
                    group['instruction']=f"Questions {group['first']}–{group['last']}"
                if damaged(group['text']):group['text']=''
            for q in paper['questions']:
                if damaged(q['prompt']):
                    q['prompt']=f"请作答上方原题中标为 {q['number']} 的题目。"

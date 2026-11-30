"""Read dated Task 2 entries from the six local annual compilations."""
from collections import Counter
from datetime import date
import re
import unicodedata

import pymupdf


# Topic tags are for browsing. The question wording and dated variants come from the PDF.
TOPICS = {
    "教育": r"school|student|teach|educat|universit|homework|curricul|college|lesson",
    "环境与动物": r"environment|climate|animal|pollut|recycl|energy|forest|wildlife|planet|waste",
    "科技与媒体": r"internet|technolog|computer|television|advertis|media|phone|robot|news|online",
    "工作与经济": r"employ|career|compan|business|job|salary|salaries|workplace|econom|worker",
    "家庭与社会": r"parent|mother|father|famil|elder|children|generation|ageing|old people",
    "法律与犯罪": r"crim|punish|prison|police|offender|law|court",
    "文化与艺术": r"cultur|tradition|museum|artist|music|art |histor|language|film",
    "健康与运动": r"health|medical|sport|diet|food|exercise|hospital|obes|doctor",
    "城市与交通": r"traffic|transport|cit(?:y|ies)|urban|car |vehicle|road|building|housing",
    "政府与国际": r"government|internation|public fund|politic|nation|tax",
}


def topic(prompt):
    scores = {label: len(re.findall(words, prompt, re.I)) for label, words in TOPICS.items()}
    return max(scores, key=scores.get) if any(scores.values()) else "社会生活"


def heading(text, year):
    norm = unicodedata.normalize("NFKC", text).strip()
    if norm == "2016813" and year == 2016:
        return "2016-08-13"
    m = re.fullmatch(rf"{year}\.(\d{{1,2}})\.(\d{{1,2}})", norm)
    if not m:
        m = re.fullmatch(rf"(?:{year})?(\d{{2}})(\d{{2}})\s*(?:[AB]|\(机考\))?", norm)
    if not m:
        return None
    return date(year, int(m[1]), int(m[2])).isoformat()


def extract_essays(root):
    files = sorted(root.glob("07.*/历年雅思大作文真题/*年雅思大作文总结.pdf"))
    if [p.name[:4] for p in files] != [str(y) for y in range(2015, 2021)]:
        raise ValueError("Expected all six annual essay source PDFs")
    essays = []
    exact = {}
    serials = Counter()
    for path in files:
        year = int(path.name[:4])
        entries = []
        current = None
        with pymupdf.open(path) as doc:
            for page in doc:
                number = page.number + 1
                for line in page.get_text().splitlines():
                    line = unicodedata.normalize("NFKC", line).strip()
                    if not line or re.match(r"^(?:羊驼|更多雅思|新冠疫情|20\d\d\s*(?:年雅思|雅思))", line):
                        continue
                    if re.fullmatch(r"[。.]|\d{1,2}", line):
                        continue
                    date_value = heading(line, year)
                    if date_value:
                        current = {"date": date_value, "heading": line, "pages": [number], "lines": []}
                        entries.append(current)
                        continue
                    # The 18 January heading has two prompts underneath. The second
                    # has no independently printed exam date. Preserve that provenance.
                    if year == 2020 and line.startswith("Some experts think that for the countries"):
                        current = {"date": "", "heading": "2020 年汇编，1 月 18 日题后，未另标日期",
                                   "pages": [number], "lines": []}
                        entries.append(current)
                    if current is None:
                        raise ValueError(f"Orphan essay line in {path.name}, page {number}: {line}")
                    line = line.replace("(开头)", "").strip()
                    if number not in current["pages"]:
                        current["pages"].append(number)
                    current["lines"].append(line)
        for item in entries:
            prompt = " ".join(item["lines"]).strip()
            prompt = re.sub(r"\s+", " ", prompt).replace("spo rts", "sports")
            prompt = re.sub(r"\s+([?.!,;])", r"\1", prompt)
            if len(prompt) < 35 or re.search(r"[\u4e00-\u9fff]|\b20\d{5,6}\b", prompt):
                raise ValueError(f"Unresolved essay in {path.name}: {item['heading']}")
            key = (item["date"], re.sub(r"\W+", "", prompt).lower())
            if key in exact:
                prev = exact[key]
                prev["sourcePages"] = sorted(set(prev["sourcePages"] + item["pages"]))
                continue
            base = f"essay-{item['date'] or str(year) + '-undated'}"
            serials[base] += 1
            eid = base if serials[base] == 1 else f"{base}-{serials[base]}"
            entry = {"id": eid, "year": year, "date": item["date"], "sourceHeading": item["heading"],
                     "topic": topic(prompt), "prompt": prompt, "sourcePages": item["pages"],
                     "sourcePath": path.relative_to(root).as_posix()}
            exact[key] = entry
            essays.append(entry)
    return essays


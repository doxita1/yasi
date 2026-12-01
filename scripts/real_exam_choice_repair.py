"""Question and option boundaries transcribed from the numbered source PDF pages.

Keys without an A/G suffix denote an identical listening paper in both books.
Each tuple contains the printed stem and the options in printed order.
"""

import re

# (book, test, skill, question) -> transcription. The question record retains
# its sourcePage for traceability, its official answer, and its grading rules.
QUESTIONS = {
    ("cam3-a", 1, "reading", 5): (
        "The greatest outcome of the discovery of the reaction principle was that",
        "rockets could be propelled into the air.", "space travel became a reality.",
        "a major problem had been solved.", "bigger rockets were able to be built."),
    ("cam3-a", 1, "reading", 6): (
        "According to the text, the greatest progress in rocket technology was made",
        "from the tenth to the thirteenth centuries.", "from the seventeenth to the nineteenth centuries.",
        "from the early nineteenth to the late nineteenth century.", "from the late nineteenth century to the present day."),
    ("cam3-a", 2, "listening", 21): (
        "At the start of the tutorial, the tutor emphasises the importance of", "interviews.", "staff selection.", "question techniques."),
    ("cam3-a", 2, "listening", 22): (
        "An example of a person who doesn't 'fit in' is someone who", "is over-qualified for the job.",
        "lacks experience of the tasks set.", "disagrees with the rest of the group."),
    ("cam3-a", 2, "listening", 23): (
        "An important part of teamwork is having trust in your", "colleagues' ability.", "employer's directions.", "company training."),
    ("cam3-a", 2, "listening", 24): (
        "The tutor says that finding out personal information is", "a skill that needs practice.", "avoided by many interviewers.",
        "already a part of job interviews."),
    ("cam3-a", 4, "reading", 28): (
        "The experiment was designed to", "establish whether increased productivity should be sought at any cost.",
        "show that four divisions could use the same technology.", "perfect a system for processing accounts.",
        "exploit the human organisation of a company in order to increase profits."),
    ("cam3-a", 4, "listening", 21): ("Amina’s project is about a local", "school.", "hospital.", "factory."),
    ("cam3-a", 4, "listening", 22): ("Dr Bryson particularly liked", "the introduction.", "the first chapter.", "the middle section."),
    ("cam3-a", 4, "listening", 23): ("Amina was surprised because she", "thought it was bad.", "wrote it quickly.", "found it difficult to do."),
    ("cam4-a", 4, "listening", 38): ("Most sharks are caught in", "spring.", "summer.", "winter."),
    ("cam7-a", 1, "reading", 28): (
        "Lozanov’s theory claims that, when we try to remember things,", "unimportant details are the easiest to recall.",
        "concentrating hard produces the best results.", "the most significant facts are most easily recalled.",
        "peripheral vision is not important."),
    ("cam8-a", 4, "reading", 11): (
        "When a new maths topic is introduced,", "students answer questions on the board.", "students rely entirely on the textbook.",
        "it is carefully and patiently explained to the students.", "it is usual for students to use extra worksheets."),
    ("cam8-a", 2, "listening", 24): (
        "Grant Freeman says that if Asian honey bees got into Australia,", "the country's economy would be affected.",
        "they could be used in the study of allergies.", "certain areas of agriculture would benefit."),
    ("cam9-a", 2, "listening", 15): ("For the activity on Wednesday,", "only group bookings are accepted.",
                                      "visitors should book in advance.", "attendance is free."),
    ("cam10-a", 1, "reading", 28): (
        "James Watson suggests that he and Francis Crick won the race to discover the DNA code because they",
        "were conscious of their own limitations.", "brought complementary skills to their partnership.",
        "were determined to outperform their brighter rivals.", "encouraged each other to realise their joint ambition."),
    ("cam12", 8, "listening", 12): (
        "The speaker recommends the side streets in the Sheepmarket for their", "international restaurants.", "historical buildings.", "arts and crafts."),
    ("cam12", 8, "listening", 13): (
        "Clothes designed by entrants for the Young Fashion competition must", "be modelled by the designers themselves.",
        "be inspired by aspects of contemporary culture.", "be made from locally produced materials."),
    ("cam12", 8, "listening", 14): (
        "Car parking is free in some car parks if you", "stay for less than an hour.", "buy something in the shops.", "park in the evenings or at weekends."),
    ("cam13", 1, "listening", 22): (
        "Jack and Emma agree the main advantage of their present experiment is that it can be",
        "described very easily.", "carried out inside the laboratory.", "completed in the time available."),
    ("cam13", 1, "listening", 24): (
        "They agree that Graves’ book on seed germination is disappointing because", "it fails to cover recent advances in seed science.",
        "the content is irrelevant for them.", "its focus is very theoretical."),
    ("cam13", 3, "listening", 21): (
        "What first inspired Jim to choose this project?", "textiles displayed in an exhibition", "a book about a botanic garden", "carpets he saw on holiday"),
    ("cam13", 4, "listening", 22): (
        "Alice says that before doing this project,", "she was unaware of what certain foods contained.",
        "she was too lazy to read food labels.", "she was only interested in the number of calories."),
    ("cam13-a", 2, "reading", 31): (
        "What was original about the ME2?", "It contained technology that had been developed for the sports industry.",
        "It appealed to young people who were keen to improve their physical fitness.",
        "It took advantage of a current trend for video games with colourful 3D graphics.",
        "It was a handheld game that addressed people's concerns about unhealthy lifestyles."),
    ("cam14", 2, "listening", 23): (
        "The students will use an animated diagram to demonstrate how the mammoths", "became isolated on the island.",
        "spread from the island to other areas.", "coexisted with other animals on the island."),
    ("cam14-g", 3, "reading", 29): (
        "When discussing the cultivation of cabbages in Ghana, the writer says that this crop", "was introduced from outside Africa.",
        "is not eaten much by local people.", "is not grown correctly by many farmers.", "requires the use of fertiliser and special equipment."),
    ("cam14-g", 3, "reading", 30): (
        "Fening believed that the new disease destroying cabbages was", "caused by overuse of pesticides.",
        "also affecting other locally grown vegetables.", "linked to insect attacks on these vegetables.", "connected with the development of new insect breeds."),
    ("cam14-g", 3, "reading", 31): (
        "Fening first suspected that the cabbage disease was caused by a virus because", "evidence of viral disease could be seen on the cabbage leaves.",
        "pink and green aphids did not commonly attack cabbages.", "viral diseases affecting vegetables had occurred elsewhere in Africa.",
        "aphids would not have caused so much damage to the crops."),
    ("cam14-g", 3, "reading", 32): (
        "When doing further research in Cambridge, Fening and Carr discovered that", "the virus was unfamiliar to them.",
        "two different viruses were present.", "the aphids’ DNA was more complex than expected.", "one aphid was more harmful than the other."),
    ("cam17", 2, "listening", 29): ("The students found watching Romeo and Juliet in another language", "frustrating.", "demanding.", "moving."),
}

# Printed-page checks for useful words/surnames that OCR also misreads as
# valid English (Ian/lan), as well as plausible-looking scientific names.
COPY = {
    ("cam3-a", 1, "listening"): [("Bedrest is advised", "Bed rest is advised")],
    ("cam14-a", 1, "listening"): [("in Miami in ' the 1950s", "in Miami in the 1950s")],
    ("cam14-g", 1, "listening"): [("in Miami in ' the 1950s", "in Miami in the 1950s")],
    ("cam13-g", 2, "reading"): [("Orithomimosaur", "Ornithomimosaur")],
    ("cam16-a", 1, "listening"): [("Ancient Stolcs", "Ancient Stoics")],
    ("cam16-g", 1, "listening"): [("Ancient Stolcs", "Ancient Stoics")],
    ("cam16-g", 3, "reading"): [("I-vIII", "i–viii")],
    ("cam17-g", 3, "reading"): [("boxes 1 fr21", "boxes 15–21"), ("itis attractive", "It is attractive")],
    ("cam17-g", 4, "reading"): [("lan White", "Ian White")],
}


def repair_pool(key, group):
    # PDF pp. 71, 67 and 42 respectively. The columns/rows in the printed
    # boxes are separate options, including A where it touched the summary.
    replacements = {
        ("cam5-a", 3, "reading", 24): [
            ("longer term. A artificial floods B desalination C delta waterways D natural floods",
             "longer term.\n\nA artificial floods\nB desalination\nC delta waterways\nD natural floods")],
        ("cam10-a", 3, "reading", 27): [
            ("are Lapita. A proof", "are Lapita.\n\nA proof"),
            ("___ 28 ___ was uncovered", "___ 28 ___, was uncovered"),
            ("agricultural worker. The Lapita", "agricultural worker.\n\nThe Lapita")],
        ("cam11-a", 2, "reading", 5): [
            ("A 1836 E 1971\nB 1840 F 1979\nC 1965 G 1982\nD 1967",
             "A 1836\nB 1840\nC 1965\nD 1967\nE 1971\nF 1979\nG 1982")],
        ("cam15-g", 2, "reading", 28): [
            ("\nI Developing an item", "\ni Developing an item")],
    }
    for old, new in replacements.get(key, []):
        group["text"] = group["text"].replace(old, new)
    if key == ("cam15-g", 2, "reading", 28):
        group["instruction"] = group["instruction"].replace("I-VII", "i-vii")
    # These are genuine source discrepancies. Preserve the printed directions
    # while only offering options actually present in the box (PDF pp. 49/91).
    if key == ("cam12-g", 6, "reading", 28):
        group["printedPoolEnd"] = "ix"
    if key == ("cam15-a", 4, "reading", 27):
        group["printedPoolEnd"] = "I"


def apply_choice_repair(book_id, tests):
    for test in tests:
        for skill in ("listening", "reading"):
            paper = test.get(skill) or {}
            edits = COPY.get((book_id, test["number"], skill), [])
            for group in paper.get("groups", []):
                for old, new in edits:
                    for field in ("text", "instruction"):
                        group[field] = group[field].replace(old, new)
                repair_pool((book_id, test["number"], skill, group["first"]), group)
            for q in paper.get("questions", []):
                for old, new in edits:
                    q["prompt"] = q["prompt"].replace(old, new)
                number = q["number"]
                key = (test["number"], skill, number)
                if ((book_id, *key[:2]) == ("cam13-g", 4, "reading") and 28 <= number <= 33
                    or (book_id, *key[:2]) == ("cam3-a", 1, "listening") and 37 <= number <= 40):
                    q["type"] = "matching"
                if (book_id, *key) == ("cam3-a", 2, "reading", 28):
                    q["type"] = "choice"
                row = QUESTIONS.get((book_id, *key)) or QUESTIONS.get((book_id.split("-")[0], *key))
                if row is None:
                    continue
                g = next(g for g in paper["groups"] if g["id"] == q["group"] and g["part"] == q["part"])
                letters = q["options"]
                if len(letters) != len(row) - 1:
                    raise ValueError(f"{book_id} {key}: option count differs from the printed question")
                block = "\n".join([f"{number} {row[0]}"] + [f"{k} {text}" for k, text in zip(letters, row[1:])])
                pattern = rf"^{number}[.)]?\s+[^\n]*(?:\n(?!\d{{1,2}}[.)]?\s)[^\n]*)*"
                g["text"], count = re.subn(pattern, lambda _: block, g["text"], count=1, flags=re.M)
                if not count:
                    raise ValueError(f"{book_id} {key}: printed question number missing")
                q["prompt"] = row[0]


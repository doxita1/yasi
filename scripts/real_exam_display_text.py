"""Native question copy, keyed by the physical question-region images.

The ledger transcribes question pages only. A source crop can contain several
numbered fields, a shared stem, or artwork with no numbered text objects.
The transcription stores instructions, body text and prompts in printed item
order. It contains no answers. Shared A/G crops reuse the same transcription.
"""
from functools import lru_cache
from pathlib import Path
import gzip
import json
import re

INVALID = re.compile(r'[\x00-\x08\x0b-\x1f\x7f\u3400-\u9fff\ufffd]')

SOURCE = Path(__file__).with_name('real-exam-question-text.json.gz')


@lru_cache(maxsize=1)
def transcriptions():
    with gzip.open(SOURCE, 'rt', encoding='utf8') as stream:
        return json.load(stream)


def source_key(group):
    return '+'.join(Path(p).stem for p in group['figures'])


def apply_group_text(group, questions):
    record = transcriptions().get(source_key(group))
    if record is None:
        raise ValueError(f"No verified question transcription for {group['figures']}")
    instruction, text, prompts = record
    numbers = [q['number'] for q in questions]
    if numbers != list(range(group['first'], group['last'] + 1)) or len(prompts) != len(numbers):
        raise ValueError(f"Question count or order differs from the source in {source_key(group)}")
    if any(not value.strip() or INVALID.search(value) for value in (instruction, text, *prompts)):
        raise ValueError(f"Unreadable question transcription for {source_key(group)}")
    group['instruction'] = instruction
    group['text'] = text
    for question, prompt in zip(questions, prompts):
        question['prompt'] = prompt


def check_display(tests):
    # Also upgrades locally cached extracts with the same physical witnesses.
    for test in tests:
        for skill in ('reading', 'listening'):
            paper = test.get(skill)
            if not paper:
                continue
            for group in paper['groups']:
                apply_group_text(group, [q for q in paper['questions'] if q['group'] == group['id']])

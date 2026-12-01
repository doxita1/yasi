"""Replay physically ordered reading transcriptions after extracting a Cambridge shard."""
import gzip
import json
from functools import cache
from pathlib import Path


@cache
def proofs():
    with gzip.open(Path(__file__).with_name('real-exam-reading-proofs.json.gz'), 'rt', encoding='utf8') as stream:
        return json.load(stream)


def apply_reading_proofs(book, tests):
    for test in tests:
        for part in test.get('reading', {}).get('parts', []):
            label = f"{book} T{test['number']} P{part['number']}"
            if label in proofs():
                proof = proofs()[label]
                if proof['pages'] != part['sourcePages']:
                    raise ValueError(f"{label}: physical source pages changed")
                part['text'] = proof['text']

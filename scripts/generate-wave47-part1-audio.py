"""Render the Part 1 sprites with piper-tts 1.8.0, en_GB-vctk-medium and FFmpeg.

    python scripts/generate-wave47-part1-audio.py --model path/to/en_GB-vctk-medium.onnx

Cues start just before the speech and stop in the trailing silence. Spelling
uses explicit letter names in continuous speech. Each cue is checked against
the decoded MP3.
"""
import argparse
from importlib.metadata import version
import json
import os
from pathlib import Path
import subprocess
import tempfile

import numpy as np
import onnxruntime
from piper import PiperVoice, SynthesisConfig


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "input-audio"
RATE = 22050
PCM = ["-ar", str(RATE), "-ac", "1", "-f", "s16le"]
CATEGORIES = ("phones", "numbers", "dates", "spelling")
SPEAKERS = ("p225", "p226", "p243")


def silence(seconds):
    return bytes(2 * round(seconds * RATE))


def speech_parts(item, voice):
    """Check that a comma-separated spelling keeps every isolated letter name.

    Render the entire sequence together: synthesizing very short letters as
    standalone utterances can clip initial stops and distort final nasals.
    """
    text = item["transcript"]
    if item["kind"] not in {"code", "postcode", "spelling"}:
        # eSpeak otherwise removes the word boundary in e.g. "forty-seven".
        yield text.replace("-", " "), 0
        return
    intro, spelling = text.rsplit(". ", 1)
    tokens = spelling.removesuffix(".").split(", ")
    def sounds(sequence):
        return "".join(p for phrase in voice.phonemize(sequence) for p in phrase if p not in " ,.")
    if sounds(spelling) != "".join(sounds(token) for token in tokens):
        raise ValueError(f"Spelling phonemes changed in context: {spelling}")
    yield intro + ".", 0.24
    yield spelling, 0


def speak(voice, config, text):
    chunks = []
    for chunk in voice.synthesize(text, config):
        samples = np.frombuffer(chunk.audio_int16_bytes, dtype="<i2")
        signal = np.flatnonzero(np.abs(samples.astype(np.int32)) > 80)
        if not signal.size:
            raise ValueError(f"Empty speech: {text}")
        # Keep low-energy final fricatives, distinguishing e.g. fifteen/fifty.
        margin = round(0.045 * RATE)
        chunks.append(samples[max(0, signal[0] - margin):signal[-1] + margin + 1].tobytes())
    if not chunks:
        raise ValueError(f"No speech: {text}")
    return silence(0.18).join(chunks)


def verify_audio(source, decoded, intervals):
    reference = np.frombuffer(source, dtype="<i2")
    actual = np.frombuffer(decoded, dtype="<i2")
    # Some FFmpeg/LAME builds retain part of a silent final MP3 granule.
    if abs(len(reference) - len(actual)) >= 576 or intervals[-1][1] >= len(actual):
        raise ValueError("Encoder delay or padding changed cue positions")
    for start, end, label in intervals:
        before = reference[start:end].astype(np.float64)
        after = actual[start:end].astype(np.float64)
        if len(before) < RATE * 0.1 or np.max(np.abs(after)) < 1500:
            raise ValueError(f"Inaudible speech: {label}")
        # Detect a shifted boundary, missing letter or damaged frame after encoding.
        similarity = np.dot(before, after) / (np.linalg.norm(before) * np.linalg.norm(after))
        if similarity < 0.94:
            raise ValueError(f"Encoded speech differs at {label} ({similarity:.3f})")


def render(category, items, voice, command, scratch):
    name = f"part1-{category}.mp3"
    pcm, intervals, cues = bytearray(), [], []
    for index, item in enumerate(items):
        spelled = item["kind"] in {"code", "postcode", "spelling"}
        speaker = "p226" if spelled else SPEAKERS[index % len(SPEAKERS)]
        config = SynthesisConfig(speaker_id=voice.config.speaker_id_map[speaker], volume=0.88,
                                 length_scale=1.12 if spelled else 1.04)
        start = len(pcm) // 2
        pcm.extend(silence(0.055))
        for text, pause in speech_parts(item, voice):
            first = len(pcm) // 2
            pcm.extend(speak(voice, config, text))
            intervals.append((first, len(pcm) // 2, f'{item["id"]} / {text}'))
            pcm.extend(silence(pause))
        # This guard also accommodates media-element scheduling jitter.
        pcm.extend(silence(0.32))
        end = len(pcm) // 2
        cues.append({"id": item["id"], "audio": "/input-audio/" + name,
                     "start": start / RATE, "end": end / RATE})
    path = scratch / name
    subprocess.run([*command, *PCM, "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "48k",
                    "-map_metadata", "-1", str(path)], input=pcm, check=True)
    decoded = subprocess.check_output([*command, "-i", str(path), *PCM, "pipe:1"])
    verify_audio(pcm, decoded, intervals)
    cues[-1]["end"] = len(decoded) / (2 * RATE)
    print(f"{name}: {len(items)} cues, {len(intervals)} speech intervals, "
          f"{len(decoded) / (2 * RATE):.3f} seconds", flush=True)
    return cues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--ffmpeg", default=os.environ.get("FFMPEG_PATH", "ffmpeg"))
    args = parser.parse_args()
    if version("piper-tts") != "1.8.0" or args.model.name != "en_GB-vctk-medium.onnx":
        parser.error("Use piper-tts 1.8.0 with en_GB-vctk-medium.onnx")
    onnxruntime.set_seed(47)
    voice = PiperVoice.load(args.model)
    if voice.config.sample_rate != RATE:
        raise ValueError("The model must use 22050 Hz")
    export = "import {part1Items} from './public/part1-drill-data.js'; console.log(JSON.stringify(part1Items));"
    items = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", export], cwd=ROOT))
    command = [args.ffmpeg, "-nostdin", "-v", "error", "-xerror"]
    with tempfile.TemporaryDirectory(prefix=".wave47-", dir=OUTPUT) as staging:
        scratch = Path(staging)
        cues = []
        for category in CATEGORIES:
            subset = [item for item in items if item["category"] == category]
            if len(subset) != 12:
                raise ValueError(f"Expected twelve items in {category}")
            cues.extend(render(category, subset, voice, command, scratch))
        manifest = "part1-drills.json"
        (scratch / manifest).write_text(json.dumps(cues, indent=2) + "\n", encoding="utf-8", newline="\n")
        for name in [*(f"part1-{category}.mp3" for category in CATEGORIES), manifest]:
            os.replace(scratch / name, OUTPUT / name)


if __name__ == "__main__":
    main()

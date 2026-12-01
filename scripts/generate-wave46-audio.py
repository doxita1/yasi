"""Render the four Wave 46 recordings with Piper 1.8.0, FFmpeg and the
en_GB-vctk-medium.onnx model (with its companion .onnx.json).

    python scripts/generate-wave46-audio.py --model path/to/en_GB-vctk-medium.onnx
    node scripts/measure-listening-cues.mjs --verify
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from piper import PiperVoice, SynthesisConfig


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "input-audio"
SAMPLE_RATE = 22050
CAST = {
    "community-sports": {"Receptionist": "p226", "Resident": "p225"},
    "harbour-museum": {"Guide": "p243"},
    "river-plastic": {"Tutor": "p243", "Ruth": "p225", "Ben": "p226"},
    "dry-stone-walls": {"Lecturer": "p226"},
}
PCM = ["-ar", str(SAMPLE_RATE), "-ac", "1", "-f", "s16le"]


def seconds(samples):
    return round(samples / SAMPLE_RATE, 6) if samples % SAMPLE_RATE else samples // SAMPLE_RATE


def sentence_audio(voice, config, sentence):
    parts = [chunk.audio_int16_bytes for chunk in voice.synthesize(sentence, config)]
    samples = np.frombuffer(b"".join(parts), dtype="<i2")
    speech = np.flatnonzero(np.abs(samples.astype(np.int32)) > 80)
    if speech.size == 0:
        raise ValueError(f"Empty utterance: {sentence}")
    # Retain low-level consonants around the voice before adding the known seek margin.
    edge = round(0.035 * SAMPLE_RATE)
    return samples[max(0, speech[0] - edge):speech[-1] + edge + 1].tobytes()


def render(set_data, voice, ffmpeg, scratch):
    name = set_data["id"]
    rows, pcm = [], bytearray()
    for (role, _), lines in zip(set_data["turns"], set_data["sentences"], strict=True):
        speaker = CAST[name][role]
        config = SynthesisConfig(speaker_id=voice.config.speaker_id_map[speaker], volume=0.88)
        row = []
        for i, sentence in enumerate(lines):
            row.append(len(pcm) // 2)
            pcm.extend(bytes(2 * round(0.05 * SAMPLE_RATE)))
            pcm.extend(sentence_audio(voice, config, sentence))
            pause = 0.48 if i == len(lines) - 1 else 0.26
            pcm.extend(bytes(2 * round(pause * SAMPLE_RATE)))
        rows.append(row)

    mp3 = scratch / (name + ".mp3")
    command = [ffmpeg, "-nostdin", "-v", "error", "-xerror"]
    subprocess.run([*command, *PCM, "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "48k",
                    "-map_metadata", "-1", str(mp3)], input=pcm, check=True)
    decoded = subprocess.check_output([*command, "-i", str(mp3), *PCM, "pipe:1"])
    frames = len(decoded) // 2
    if abs(frames - len(pcm) // 2) >= 576:
        raise ValueError(f"Unexpected MP3 padding in {name}")
    mp3_hash = hashlib.sha256(mp3.read_bytes()).hexdigest()
    binding = json.dumps([set_data["turns"], rows, frames, mp3_hash], ensure_ascii=False, separators=(",", ":"))
    timeline = {
        "marks": [seconds(row[0]) for row in rows],
        "duration": seconds(frames),
        "sha256": hashlib.sha256(binding.encode("utf-8")).hexdigest(),
    }
    print(f"{name}: {sum(map(len, rows))} sentences, {timeline['duration']:.2f} seconds", flush=True)
    return timeline, [[seconds(start) for start in row] for row in rows]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", required=True, type=Path)
    parser.add_argument("--ffmpeg", default=os.environ.get("FFMPEG_PATH", "ffmpeg"))
    args = parser.parse_args()
    voice = PiperVoice.load(args.model)
    if voice.config.sample_rate != SAMPLE_RATE:
        raise ValueError("Use the en_GB-vctk-medium 22050 Hz model.")
    # Use the very same sentence boundaries that the transcript and blind player render.
    export = """
      import { listeningSets } from './public/input-listening.js';
      import { tedSentences } from './public/ted-segments.js';
      console.log(JSON.stringify(listeningSets.map(({id, turns}) =>
        ({id, turns, sentences: turns.map(([, text]) => tedSentences(text))}))));
    """
    catalogue = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", export], cwd=ROOT))
    sets = {row["id"]: row for row in catalogue}
    manifests = {file: json.loads((OUTPUT / file).read_bytes())
                 for file in ("marks.json", "sentence-marks.json")}
    with tempfile.TemporaryDirectory(prefix=".wave46-", dir=OUTPUT) as staging:
        scratch = Path(staging)
        for name in CAST:
            timing, sentences = render(sets[name], voice, args.ffmpeg, scratch)
            manifests["marks.json"][name] = timing
            manifests["sentence-marks.json"][name] = sentences
        for file, data in manifests.items():
            (scratch / file).write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8", newline="\n")
        for file in [*(name + ".mp3" for name in CAST), *manifests]:
            os.replace(scratch / file, OUTPUT / file)


if __name__ == "__main__":
    main()

# Input Lab audio

The first four listening passages and first 60 academic dictation clips were synthesized for this site from original scripts and lexical examples. Piper produced the educational narration with the **en_GB-alan-medium** and **en_US-lessac-medium** voice models. Alan voices the British lecturer and one student. Lessac voices the American guide and the other student. The models alternate across these academic clips. The 936 course pronunciations use Windows' Microsoft Zira voice in the course audio directory.

- [Alan model card and dataset credit](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_GB/alan/medium/MODEL_CARD) — the Alan dataset is attributed to the Mycroft mimic3 **apope_low** voice.
- [Lessac model card and dataset credit](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/medium/MODEL_CARD) — Lessac Blizzard Challenge 2013 speech corpus, with linked dataset terms.
- [Piper synthesis engine](https://github.com/OHF-Voice/piper1-gpl) — original engine software, installed outside this repository for audio generation.

Wave 1 adds four original listening passages, 60 academic expressions and 48 dictation items. Microsoft Zira Desktop narrates them through Windows System.Speech. Dialogue roles use different speaking rates and pitch. FFmpeg encodes the passages at 64 kbps and the short clips at 48 kbps in mono. The listening review player uses turn boundaries measured in the original PCM recording.

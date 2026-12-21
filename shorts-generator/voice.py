#!/usr/bin/env python3
"""Generate AI voiceover for each script with Kokoro TTS (offline, free).

  python3 voice.py              # every script in scripts/
  python3 voice.py morning      # only scripts/morning.json

Writes public/voice/<name>/line-<n>.wav and generated/<name>.json, which is
the script plus the voice timing. render-all.mjs renders from generated/.
First run downloads the model (~120 MB) to ~/.cache/shorts-voice.
"""
import json, re, sys, urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).parent
CACHE = Path.home() / ".cache" / "shorts-voice"
BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
FILES = {"kokoro.onnx": "kokoro-v1.0.int8.onnx", "voices.bin": "voices-v1.0.bin"}


def model() -> Kokoro:
    CACHE.mkdir(parents=True, exist_ok=True)
    for local, remote in FILES.items():
        if not (CACHE / local).exists():
            print(f"Downloading {remote}…")
            urllib.request.urlretrieve(BASE + remote, CACHE / local)
    return Kokoro(str(CACHE / "kokoro.onnx"), str(CACHE / "voices.bin"))


def trim(samples: np.ndarray, sr: int) -> np.ndarray:
    """Cut silence at both ends, keeping 40 ms of air."""
    loud = np.where(np.abs(samples) > 0.01)[0]
    if len(loud) == 0:
        return samples
    pad = int(0.04 * sr)
    return samples[max(0, loud[0] - pad): loud[-1] + pad]


def main() -> None:
    names = sys.argv[1:] or [p.stem for p in sorted((ROOT / "scripts").glob("*.json"))]
    tts = model()
    (ROOT / "generated").mkdir(exist_ok=True)
    for name in names:
        script = json.loads((ROOT / "scripts" / f"{name}.json").read_text())
        voice = script.get("voice", "am_michael")
        speed = script.get("speed", 0.95)
        out_dir = ROOT / "public" / "voice" / name
        out_dir.mkdir(parents=True, exist_ok=True)
        lines = list(script["lines"])
        if script.get("cta"):
            lines.append({"text": script["cta"], "isCta": True})
        for i, line in enumerate(lines):
            spoken = re.sub(r"[*]", "", line["text"])
            samples, sr = tts.create(spoken, voice=voice, speed=speed, lang="en-us")
            samples = trim(samples, sr)
            path = out_dir / f"line-{i}.wav"
            sf.write(path, samples, sr)
            line["voice"] = {"src": f"voice/{name}/line-{i}.wav", "duration": round(len(samples) / sr, 3)}
            print(f"  {name} {i}: {line['voice']['duration']:.2f}s  {spoken}")
        script["lines"] = [l for l in lines if not l.get("isCta")]
        if script.get("cta"):
            script["ctaVoice"] = lines[-1]["voice"]
        (ROOT / "generated" / f"{name}.json").write_text(json.dumps(script, indent=2) + "\n")
        print(f"✔ {name}")


if __name__ == "__main__":
    main()

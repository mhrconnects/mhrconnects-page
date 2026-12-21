#!/usr/bin/env python3
"""Synthesises the royalty-free sound effects in public/sfx (run once)."""
from pathlib import Path
import numpy as np, soundfile as sf

SR = 44100
out = Path(__file__).parent / "public" / "sfx"
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)

def lowpass(x, a):  # one-pole filter, a may vary per sample
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a[i] * (v - acc); y[i] = acc
    return y

# Whoosh: noise with a sweeping filter and a swell
n = int(0.55 * SR); t = np.linspace(0, 1, n)
env = np.sin(np.pi * t ** 0.7) ** 2
sweep = 0.02 + 0.25 * np.sin(np.pi * t) ** 2
w = lowpass(rng.standard_normal(n), sweep) * env
sf.write(out / "whoosh.wav", (w / np.abs(w).max() * 0.8).astype(np.float32), SR)

# Impact: falling sine thump + short noise click
n = int(0.7 * SR); t = np.arange(n) / SR
freq = 40 + 110 * np.exp(-t * 18)
thump = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 6)
click = lowpass(rng.standard_normal(n), np.full(n, 0.3)) * np.exp(-t * 60) * 0.5
hit = thump + click
sf.write(out / "impact.wav", (hit / np.abs(hit).max() * 0.85).astype(np.float32), SR)
print("sfx written to", out)

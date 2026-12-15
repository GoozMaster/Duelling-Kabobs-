"""
Trim and level the chosen intro voice takes.

Reads video/out/intro/vo-takes/<take>.wav (Voice Studio, Omid, 24 kHz), cuts each to
its speech with a short pre-roll and a natural tail, matches the lines' loudness on
their voiced parts, resamples to 48 kHz and writes video/public/intro/vo/<line>.wav
plus vo.json (durations). Run with the Voice Studio venv's python (soundfile, scipy).
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "out", "intro", "vo-takes")
DST = os.path.join(ROOT, "public", "intro", "vo")

# the picks: line id -> take file (chosen by cross-seed consistency and delivery; see the intro notes)
PICKS = {
    "a": "a_s13_v88.wav",  # I wonder what to make for dinner...
    "b": "b_s4.wav",  # Damn it! I can't figure out what to make.
    "c": "c_s15_v80.wav",  # Wait...
    "d": "d_s6.wav",  # That's it! I know what to do!
    "e": "e_s8.wav",  # I'm protesting!
    "f1": "f_s2.wav",  # Down with Hunger!
    "f2": "f_s9.wav",  # Down with Hunger! (second chant, a touch higher)
    "sigh": "nv/sigh1_s3.wav",  # [sigh]: a short voiced catch, then a long breathy exhale (earshot: 'a man sighing' z +6.4)
}
# non-verbal sounds sit under the lines: dB relative to TARGET_DB
GAIN = {"sigh": -7.0}
# Every take opens with a breathy lead-in before the first word; the cut starts each line
# just before its first word (seconds into the auto-trimmed take, None = keep).
CUT = {
    "a": (0.545, None),
    "c": (0.575, None),
    "e": (0.245, None),
    "f1": (0.47, None),
    "f2": (0.38, None),
}
TARGET_DB = -18.0  # RMS of the voiced part, dBFS
PRE = 0.03
POST = 0.12


def main():
    os.makedirs(DST, exist_ok=True)
    picks = dict(PICKS)
    for arg in sys.argv[1:]:
        k, v = arg.split("=")
        picks[k] = v
    meta = {}
    for line, take in picks.items():
        x, sr = sf.read(os.path.join(SRC, take))
        if x.ndim > 1:
            x = x.mean(1)
        win = int(0.02 * sr)
        env = np.sqrt(np.convolve(x**2, np.ones(win) / win, "same"))
        db = 20 * np.log10(env + 1e-9)
        on = np.where(db > db.max() - 42)[0]
        a = max(0, on[0] - int(PRE * sr))
        b = min(len(x), on[-1] + int(POST * sr))
        y = x[a:b].copy()
        voiced = db[a:b] > db.max() - 20
        rms = np.sqrt(np.mean(y[voiced] ** 2))
        y *= 10 ** ((TARGET_DB + GAIN.get(line, 0.0)) / 20) / rms
        y = resample_poly(y, 2, 1) if sr == 24000 else y
        sr2 = 48000 if sr == 24000 else sr
        if line in CUT:
            c0, c1 = CUT[line]
            y = y[int(c0 * sr2) : (int(c1 * sr2) if c1 else len(y))].copy()
        f = int(0.012 * sr2)
        y[:f] *= np.linspace(0, 1, f)
        y[-f * 4 :] *= np.linspace(1, 0, f * 4)
        peak = np.abs(y).max()
        if peak > 0.89:
            y *= 0.89 / peak
        sf.write(os.path.join(DST, f"{line}.wav"), y.astype(np.float32), sr2, subtype="PCM_16")
        meta[line] = {"take": take, "dur": round(len(y) / sr2, 3), "offset": round(a / sr, 3)}
        print(line, take, meta[line])
    with open(os.path.join(DST, "vo.json"), "w") as fh:
        json.dump(meta, fh, indent=1)


if __name__ == "__main__":
    main()

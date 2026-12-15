"""
Voice takes for the intro film, in the Omid profile from the local Voice Studio app.

Every line is generated with several seeds so the best read can be chosen by ear;
takes land in video/out/intro/vo-takes/<line>_s<seed>.wav (24 kHz, as the engine
returns them). Voice Studio must be running (backend on 127.0.0.1:3900).

    python video/tools/intro-voice.py              every line, seeds 1-6
    python video/tools/intro-voice.py a d --seeds 7 8 9
"""
import argparse
import json
import os
import urllib.request

API = os.environ.get("OMNIVOICE_URL", "http://127.0.0.1:3900")
PROFILE = os.environ.get("VS_PROFILE", "Omid")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "out", "intro", "vo-takes")

LINES = {
    "a": "I wonder what to make for dinner...",
    "b": "Damn it! I can't figure out what to make.",
    "c": "Wait...",
    "d": "That's it! I know what to do!",
    "cd": "Wait... that's it! I know what to do!",
    "e": "I'm protesting!",
    "f": "Down with Hunger!",
    "g": "Down with Hunger! Down with Hunger!",
}


def speak(text: str, seed: int, speed: float, duration: float | None = None) -> bytes:
    extra = {"duration": duration} if duration else {}
    body = json.dumps(
        {
            **extra,
            "model": "omnivoice",
            "input": text,
            "voice": PROFILE,
            "response_format": "wav",
            "language": "en",
            "seed": seed,
            "speed": speed,
            "num_step": 32,
        }
    ).encode()
    req = urllib.request.Request(
        f"{API}/v1/audio/speech", data=body, headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=600) as res:
        return res.read()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("lines", nargs="*")
    ap.add_argument("--seeds", nargs="*", type=int, default=[1, 2, 3, 4, 5, 6])
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--tag", default="")
    ap.add_argument("--duration", type=float, default=None, help="target length in seconds")
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    for lid in args.lines or list(LINES):
        for seed in args.seeds:
            wav = speak(LINES[lid], seed, args.speed, args.duration)
            name = f"{lid}_s{seed}{args.tag}.wav"
            with open(os.path.join(OUT, name), "wb") as f:
                f.write(wav)
            print(name, len(wav), flush=True)


if __name__ == "__main__":
    main()

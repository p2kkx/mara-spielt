#!/usr/bin/env python3
"""Cut the hiss that some voice clips keep after the last word.

  python3 scripts/trim_tail.py level.stacking.3 sortbox.big     trim these clips in public/audio/de (keys, no extension)
  python3 scripts/trim_tail.py --scan                           list clips whose end is much longer than the speech in them

The clip is cut shortly after the last loud part (a speech burst above 4 percent) and faded out. The manifest is not touched on purpose: a later
re-render of the clip overwrites the fix (see docs/voice-style.md).
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

DIR = Path(__file__).resolve().parent.parent / "public" / "audio" / "de"
SR = 24000
WIN = 0.02
LOUD = 0.04  # rms of a speech burst
KEEP = 0.07  # seconds kept after the last loud window
FADE = 0.05


def decode(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def speech_end(a: np.ndarray) -> float:
    w = int(SR * WIN)
    rms = [float(np.sqrt((a[i * w : (i + 1) * w] ** 2).mean())) for i in range(len(a) // w)]
    loud = [i for i, r in enumerate(rms) if r >= LOUD]
    return (loud[-1] + 1) * WIN if loud else len(a) / SR


def tail_seconds(path: Path) -> float:
    a = decode(path)
    return len(a) / SR - speech_end(a)


def trim(path: Path) -> bool:
    a = decode(path)
    cut = speech_end(a) + KEEP
    if cut >= len(a) / SR - 0.08:
        return False
    a = a[: int(cut * SR)]
    n = int(FADE * SR)
    a[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
    tmp = path.with_suffix(".tmp.ogg")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libopus", "-b:a", "32k", str(tmp)], input=a.tobytes(), check=True)
    tmp.replace(path)
    return True


def main() -> int:
    args = sys.argv[1:]
    if args == ["--scan"]:
        for p in sorted(DIR.glob("*.ogg")):
            t = tail_seconds(p)
            if t > 0.25:
                print(f"{p.stem}: {t:.2f} s after the last loud part")
        return 0
    for key in args:
        p = DIR / f"{key}.ogg"
        print(key, "trimmed" if trim(p) else "nothing to trim")
    return 0


if __name__ == "__main__":
    sys.exit(main())

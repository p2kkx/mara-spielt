#!/usr/bin/env python3
"""Redraw the five player pictures (MARA, BABY, MAN, WOMAN, CAT) in the 'Einfach' (old flat) style.

  python3 scripts/generate_easy_avatars.py [CODE ...]    default: all five; resumable (skips raw renders that exist)

The reference is the finished 'Gezeichnet' picture in public/images/icons-new/ (made from private photos, see docs/icon-style.md),
so the likeness carries over and the photos are not sent again. Raw renders: tmp/avatar-easy/ (git-ignored); result: public/images/icons/<CODE>.png."""
import shutil, subprocess, sys
from pathlib import Path
from generate_icons import CODEX, OLD_STYLE, ROOT, optimise

RAW, NEW, OUT = ROOT / "tmp" / "avatar-easy", ROOT / "public/images/icons-new", ROOT / "public/images/icons"
WHO = {"MARA": "a girl", "BABY": "a baby", "MAN": "a man", "WOMAN": "a woman", "CAT": "a cat"}
PROMPT = (
    "Use your built-in image_gen tool (not code). The attached picture is a painted avatar of {who}. Redraw EXACTLY the same character (same hair, face, colours, clothes, pose and "
    "the same round pastel background circle) in a different style: {style}. Head and shoulders, centred, filling the square the same way as the attached picture, no text, no frame. "
    "Copy the result into the current directory as {name} (exact name). Reply with one short line."
)

def main() -> int:
    codes = sys.argv[1:] or list(WHO)
    RAW.mkdir(parents=True, exist_ok=True)
    for code in codes:
        name = f"{code}.png"
        if not (RAW / name).exists():
            shutil.copy(NEW / name, RAW / f"ref-{name}")
            subprocess.run([CODEX, "exec", "-s", "workspace-write", "--skip-git-repo-check", PROMPT.format(who=WHO[code], style=OLD_STYLE, name=name), "-i", f"ref-{name}"],  # -i is variadic: the prompt must come first
                           cwd=RAW, capture_output=True, text=True, timeout=900)
        if (RAW / name).exists():
            optimise(RAW / name, OUT / name)
            print(f"ok {code} ({(OUT / name).stat().st_size // 1024} KB)", flush=True)
        else:
            print(f"FAILED {code}", flush=True)
    return 0

if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Generate the game's icons (home tiles, level icons, player avatars, buttons) with Codex image_gen.

  python3 scripts/generate_icons.py                 generate every missing icon (resumable; waits out the image limit)
  python3 scripts/generate_icons.py --only 1F984    just these codes (comma separated), re-rendering existing ones
  python3 scripts/generate_icons.py --list          show what is missing

The style (prompt) is written down in docs/icon-style.md: keep both in step. Subjects per icon code are in
scripts/icon_subjects.json (the code is the old OpenMoji hex code, kept as the stable key; avatars are stored by it).
Icons listed in scripts/icon_placeholders.json are stand-ins (an old picture or a copy of a similar icon) until the real one is generated; the list shrinks by itself.
Raw renders go to tmp/icons-raw/<code>.png, the optimised result (256 px, palette PNG with alpha) to public/images/icons/<code>.png.
"""
import argparse, json, re, subprocess, sys, time, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "tmp" / "icons-raw", ROOT / "public" / "images" / "icons"
CODEX = "/usr/lib/chatgpt/resources/codex"
SIZE = 256

STYLE = (
    "simple flat vector icon, a mix of a minimal pictogram and a cute cartoon: 4 to 6 big clean solid shapes, bright saturated colours, "
    "a thick uniform dark navy outline, flat colour with at most one small simple white highlight, NO gradients, NO texture, NO tiny details or hatching. "
    "Creatures, vehicles and cheerful objects (clock, planet, sun, moon, star, fruit, balloon, heart) get a simple cute smiling face "
    "(two dot eyes with a tiny white sparkle, rosy cheeks, small open smile). Letters, digits, arrows, buttons, tools, shapes and symbols have NO face. "
    "Extremely clean, cheerful and readable for small children"
)
PROMPT = (
    "Use your built-in image_gen tool (not code) to generate ONE square app icon for a children's learning game tile (children aged 4 to 6). Subject: {subject}. Style: {style}. "
    "One single centered subject that fills about 80 percent of the square, bold readable silhouette that still works at 150 pixels, friendly and cheerful, "
    "no text, no letters except where the subject needs them, no border, no frame, transparent background (or if transparency is impossible a plain pure white background). "
    "Copy the result into the current directory as {name} (exact name). Reply with one short line."
)
PLACEHOLDERS = ROOT / "scripts" / "icon_placeholders.json"
lock = threading.Lock()


def placeholders() -> set[str]:
    return set(json.loads(PLACEHOLDERS.read_text("utf-8"))) if PLACEHOLDERS.exists() else set()


def done_placeholder(code: str) -> None:
    with lock:
        left = placeholders() - {code}
        PLACEHOLDERS.write_text(json.dumps(sorted(left), indent=1) + "\n", "utf-8")
wait_until = 0.0


def solidify(im: Image.Image) -> Image.Image:
    """No see-through patches inside a shape (the image generator leaves smudges of low opacity in solid colours): everything inside the
    outline becomes fully opaque. Soft edges (the last few pixels next to the transparent background) and real holes (large, fully
    transparent areas such as the inside of an A) stay."""
    from scipy import ndimage

    arr = np.array(im)
    alpha = arr[:, :, 3]
    mask = alpha >= 24
    holes, n = ndimage.label(~mask)
    sizes = ndimage.sum(np.ones_like(holes), holes, index=range(1, n + 1))
    border = set(np.unique(np.concatenate([holes[0], holes[-1], holes[:, 0], holes[:, -1]])))
    limit = 0.015 * mask.size
    for i, size in enumerate(sizes, 1):
        if i not in border and size < limit:  # a small enclosed gap is a smudge, not a hole
            mask[holes == i] = True
    inside = ndimage.binary_erosion(mask, iterations=5)
    arr[:, :, 3] = np.where(inside, 255, alpha)
    return Image.fromarray(arr, "RGBA")


def optimise(src: Path, dst: Path) -> None:
    im = Image.open(src).convert("RGBA")
    if im.getpixel((2, 2))[3] == 255:  # opaque background instead of transparency: make the white corner colour transparent
        from PIL import ImageChops
        bg = Image.new("RGBA", im.size, im.getpixel((2, 2)))
        diff = ImageChops.difference(im, bg).convert("L").point(lambda v: 255 if v > 24 else 0)
        im.putalpha(diff)
    im = solidify(im)
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    side = max(im.size)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    canvas = canvas.resize((SIZE, SIZE), Image.LANCZOS)
    canvas.quantize(colors=96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(dst, optimize=True)


def render(code: str, subject: str) -> bool:
    global wait_until
    name = f"{code}.png"
    for _ in range(4):
        with lock:
            pause = wait_until - time.time()
        if pause > 0:
            time.sleep(pause)
        if (RAW / name).exists():
            (RAW / name).unlink()
        r = subprocess.run([CODEX, "exec", "-s", "workspace-write", "--skip-git-repo-check", PROMPT.format(subject=subject, style=STYLE, name=name)],
                           cwd=RAW, capture_output=True, text=True, timeout=900)
        if (RAW / name).exists():
            optimise(RAW / name, OUT / name)
            print(f"ok {code} ({(OUT / name).stat().st_size // 1024} KB)", flush=True)
            done_placeholder(code)
            return True
        text = r.stdout + r.stderr
        if "usage_limit" in text or "usage limit" in text:
            m = re.search(r"resets_at\D+(\d{9,})", text)
            until = int(m.group(1)) + 120 if m else time.time() + 3600
            with lock:
                wait_until = max(wait_until, until)
            print(f"image limit reached, waiting until {time.strftime('%H:%M', time.localtime(until))}", flush=True)
    print(f"FAILED {code}", flush=True)
    return False


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--reoptimise", action="store_true")
    ap.add_argument("--jobs", type=int, default=3)
    a = ap.parse_args()
    if a.reoptimise:
        for raw in sorted(RAW.glob("*.png")):
            optimise(raw, OUT / raw.name)
        print("done")
        return 0
    subjects = json.loads((ROOT / "scripts" / "icon_subjects.json").read_text("utf-8"))
    only = {c for c in a.only.split(",") if c}
    stand_ins = placeholders()
    todo = [(c, s) for c, s in subjects.items() if (c in only if only else (c in stand_ins or not (OUT / f"{c}.png").exists()))]
    print(f"{len(todo)} of {len(subjects)} icons to render")
    if a.list:
        print(" ".join(c for c, _ in todo))
        return 0
    RAW.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(a.jobs) as ex:
        results = list(ex.map(lambda t: render(*t), todo))
    print(f"done: {sum(results)} ok, {len(results) - sum(results)} failed")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())

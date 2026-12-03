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
import argparse, json, re, shutil, subprocess, sys, time, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
# The new style goes to icons-new while the old pictures in icons stay; src/core/img.ts shows them with ?icons=new until the owner approves (then icons-new replaces icons).
RAW, OUT = ROOT / "tmp" / "icons-raw-v2", ROOT / "public" / "images" / "icons-new"
STYLE_REF = ROOT / "scripts" / "icon_style_ref.png"  # the avatar of the child: every icon is drawn in its style
# Player pictures painted from private photos (see docs/icon-style.md): never generated from a subject line.
PHOTO_AVATARS = {"MARA", "BABY", "MAN", "WOMAN", "CAT"}
CODEX = "/usr/lib/chatgpt/resources/codex"
SIZE = 256

STYLE = (
    "EXACTLY the same illustration style as the attached reference picture (an avatar of a child): hand-painted Studio Ghibli inspired look, clearly SIMPLIFIED: "
    "soft colours with gentle watercolour shading, simple rounded shapes, a thin soft dark-brown outline, a warm friendly look, no photo realism, no tiny details. "
    "Creatures, vehicles and cheerful objects (clock, planet, sun, moon, star, fruit, balloon, heart) get the same kind of simple cute face as the reference "
    "(big dark-brown eyes with a small white sparkle, rosy cheeks, a happy open smile). Letters, digits, arrows, buttons, tools, shapes, symbols and buildings have NO face. "
    "Every colour is fully OPAQUE: NO transparency effects inside the picture (no glass, no glow, no see-through parts, no soft shadows, no light rays or halos fading out); "
    "the transparent background is only AROUND the subject, plus real holes where the object really has a hole (for example the middle of a ring)"
)
PROMPT = (
    "Use your built-in image_gen tool (not code) to generate ONE square app icon for a children's learning game tile (children aged 4 to 6). Subject: {subject}. Style: {style}. "
    "One single centered subject that fills about 85 percent of the square, bold readable silhouette that still works at 150 pixels, friendly and cheerful, "
    "no text, no letters except where the subject needs them, no border, no frame, no ground shadow, transparent background (or if transparency is impossible a plain pure white background). "
    "Copy the result into the current directory as {name} (exact name). Reply with one short line."
)
# The old flat style (set "old", folder icons, no reference picture) is kept as a second set the parents can choose: every new icon is made for BOTH sets.
OLD_STYLE = (
    "simple flat vector icon, a mix of a minimal pictogram and a cute cartoon: 4 to 6 big clean solid shapes, bright saturated colours, "
    "a thick uniform dark navy outline, flat colour with at most one small simple white highlight, NO gradients, NO texture, NO tiny details or hatching. "
    "Creatures, vehicles and cheerful objects (clock, planet, sun, moon, star, fruit, balloon, heart) get a simple cute smiling face "
    "(two dot eyes with a tiny white sparkle, rosy cheeks, small open smile). Letters, digits, arrows, buttons, tools, shapes and symbols have NO face. "
    "Extremely clean, cheerful and readable for small children"
)
OLD_PROMPT = PROMPT.replace("85 percent", "80 percent").replace("no border, no frame, no ground shadow", "no border, no frame")
# name -> (raw folder, output folder, style, prompt, reference picture or None)
SETS = {
    "new": (RAW, OUT, STYLE, PROMPT, True),
    "old": (ROOT / "tmp" / "icons-raw", ROOT / "public" / "images" / "icons", OLD_STYLE, OLD_PROMPT, False),
}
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


def render(code: str, subject: str, which: str = "new") -> bool:
    global wait_until
    raw, out, style, prompt, ref = SETS[which]
    name = f"{code}.png"
    for _ in range(4):
        with lock:
            pause = wait_until - time.time()
        if pause > 0:
            time.sleep(pause)
        if (raw / name).exists():
            (raw / name).unlink()
        r = subprocess.run([CODEX, "exec", "-s", "workspace-write", "--skip-git-repo-check", prompt.format(subject=subject, style=style, name=name)] + (["-i", "style-ref.png"] if ref else []),  # -i is variadic: the prompt must come first
                           cwd=raw, capture_output=True, text=True, timeout=900)
        if (raw / name).exists():
            optimise(raw / name, out / name)
            print(f"ok {code} [{which}] ({(out / name).stat().st_size // 1024} KB)", flush=True)
            done_placeholder(code)
            return True
        text = r.stdout + r.stderr
        if "usage_limit" in text or "usage limit" in text:
            m = re.search(r"resets_at\D+(\d{9,})", text)
            until = int(m.group(1)) + 120 if m else time.time() + 3600
            with lock:
                wait_until = max(wait_until, until)
            print(f"image limit reached, waiting until {time.strftime('%H:%M', time.localtime(until))}", flush=True)
    print(f"FAILED {code} [{which}]", flush=True)
    return False


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--reoptimise", action="store_true")
    ap.add_argument("--set", choices=["new", "old", "both"], default="both", help="which icon set to make (default: both)")
    ap.add_argument("--jobs", type=int, default=3)
    a = ap.parse_args()
    if a.reoptimise:
        OUT.mkdir(parents=True, exist_ok=True)
        for raw in sorted(RAW.glob("*.png")):
            if raw.name == "style-ref.png":
                continue
            optimise(raw, OUT / raw.name)
        print("done")
        return 0
    subjects = json.loads((ROOT / "scripts" / "icon_subjects.json").read_text("utf-8"))
    only = {c for c in a.only.split(",") if c}
    jobs = []
    for which in (["new", "old"] if a.set == "both" else [a.set]):
        raw, out = SETS[which][:2]
        # done = a render exists: in the new set the raw render in tmp/icons-raw-v2 (the pictures in public/ may still be an older style), in the old set the picture itself
        done = (lambda c: (raw / f"{c}.png").exists()) if which == "new" else (lambda c: (out / f"{c}.png").exists())
        jobs += [(c, s_, which) for c, s_ in subjects.items() if c not in PHOTO_AVATARS and (c in only if only else not done(c))]
    print(f"{len(jobs)} icons to render ({len(subjects)} subjects)")
    if a.list:
        print(" ".join(f"{c}[{w}]" for c, _, w in jobs))
        return 0
    for which in ("new", "old"):
        SETS[which][0].mkdir(parents=True, exist_ok=True)
        SETS[which][1].mkdir(parents=True, exist_ok=True)
    shutil.copy(STYLE_REF, RAW / "style-ref.png")
    # the photo avatars are not generated here: scripts/generate_easy_avatars.py makes the old-set ones from the new-set ones
    with ThreadPoolExecutor(a.jobs) as ex:
        results = list(ex.map(lambda t: render(*t), jobs))
    print(f"done: {sum(results)} ok, {len(results) - sum(results)} failed")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Make the child's avatar (player icon) and the favicon from a photo with Codex image_gen.

  python3 scripts/generate_avatar.py            render the variants into tmp/avatar/ (the photo tmp/avatar/source.png is private: never committed)
  python3 scripts/generate_avatar.py pick avatar 2     optimise variant 2 into public/images/icons/MARA.png
  python3 scripts/generate_avatar.py pick favicon 1    optimise variant 1 into public/favicon.png (+ 32 px and apple touch icon)

How it must look is in docs/icon-style.md (section "Avatar and favicon").
"""
import subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "tmp" / "avatar"
CODEX = "/usr/lib/chatgpt/resources/codex"
LOOK = (
    "a young girl, about 4 years old: shoulder-length straight honey-brown hair with a fringe (bangs) that falls over her forehead, "
    "big warm dark-brown eyes, rosy cheeks, a big happy smile showing a few small teeth, light skin"
)
STYLE = (
    "Studio Ghibli inspired hand-painted look, but clearly SIMPLIFIED: soft flat colours with gentle watercolour shading, simple shapes, "
    "a thin soft brown outline, a warm friendly expression, no photo realism, no tiny details, no text, no frame"
)
AVATAR = (
    "Use your built-in image_gen tool (not code). Look at the attached photo of a child and draw a friendly, simplified illustrated portrait avatar of her ({look}). "
    f"Style: {STYLE}. Head and shoulders, the face centred and filling about 85 percent of the square, a plain simple soft pastel round background circle behind her. "
    "Copy the result into the current directory as {name} (exact name). Reply with one short line."
)
FAVICON = (
    "Use your built-in image_gen tool (not code). Look at the attached photo of a child and draw a very simple, bold favicon-style icon of her face ({look}). "
    f"Style: {STYLE}, but even simpler: only her head, big readable shapes, thick clean outline, 4 to 6 flat colours, must stay recognisable at 32 pixels, "
    "centred on a plain solid pastel pink square with rounded corners. "
    "Copy the result into the current directory as {name} (exact name). Reply with one short line."
)


def render(kind: str, n: int) -> None:
    name = f"{kind}-{n}.png"
    if (DIR / name).exists():
        return
    prompt = (AVATAR if kind == "avatar" else FAVICON).format(look=LOOK, name=name)
    for _ in range(2):
        subprocess.run([CODEX, "exec", "-s", "workspace-write", "--skip-git-repo-check", prompt, "-i", str(DIR / "source.png")],  # -i is variadic: the prompt must come first
                       cwd=DIR, capture_output=True, text=True, timeout=900)
        if (DIR / name).exists():
            print("ok", name, flush=True)
            return
    print("FAILED", name, flush=True)


def square(im: Image.Image) -> Image.Image:
    side = min(im.size)
    return im.crop(((im.width - side) // 2, (im.height - side) // 2, (im.width + side) // 2, (im.height + side) // 2))


def pick(kind: str, n: int) -> None:
    im = square(Image.open(DIR / f"{kind}-{n}.png").convert("RGBA"))
    if kind == "avatar":
        im.resize((256, 256), Image.LANCZOS).quantize(colors=128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(ROOT / "public/images/icons/MARA.png", optimize=True)
        print("public/images/icons/MARA.png written")
    else:
        for size, name in ((192, "favicon.png"), (180, "apple-touch-icon.png")):
            im.resize((size, size), Image.LANCZOS).save(ROOT / "public" / name, optimize=True)
        im.resize((32, 32), Image.LANCZOS).save(ROOT / "public" / "favicon-32.png", optimize=True)
        print("public/favicon.png, favicon-32.png, apple-touch-icon.png written")


def main() -> int:
    if len(sys.argv) == 4 and sys.argv[1] == "pick":
        pick(sys.argv[2], int(sys.argv[3]))
        return 0
    if not (DIR / "source.png").exists():
        print("put the photo at tmp/avatar/source.png first")
        return 1
    for kind, count in (("avatar", 3), ("favicon", 2)):
        for n in range(1, count + 1):
            render(kind, n)
    return 0


if __name__ == "__main__":
    sys.exit(main())

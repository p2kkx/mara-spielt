#!/usr/bin/env python3
"""Generate puzzle pictures with the Codex image_gen tool (20 detailed + 20 simpler motifs, 8 different art styles).
Usage: python3 scripts/generate_puzzle_pictures.py [workers] [--only slug,slug]
Restartable: a picture that already exists in src/content/puzzle is skipped.
Raw renders: tmp/puzzle-batch/<file>.png (not committed); the game files are optimised JPEGs in src/content/puzzle.
The look and rules are in docs/puzzle-style.md; keep both in step."""
import os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "tmp/puzzle-batch"
OUT = ROOT / "src/content/puzzle"
CODEX = "/usr/lib/chatgpt/resources/codex"

STYLES = {
    "flat": "flat vector illustration with clean shapes, no outlines, bright cheerful colours and soft gradients",
    "paper": "layered paper-cut craft: shapes cut from coloured paper stacked in layers with soft drop shadows and a little paper texture",
    "water": "soft children's-book watercolour with visible paper grain, gentle colour bleeds and fine pen detail",
    "crayon": "child-like wax crayon and coloured-pencil drawing with visible strokes and a hand-made, playful feel",
    "gouache": "cosy picture-book gouache painting with rich warm colours and soft brush texture",
    "pixel": "charming 16-bit pixel art with a limited bright palette, crisp square pixels, dithered shading",
    "felt": "stitched felt and fabric collage: soft felt shapes with visible stitches, buttons and a woven texture",
    "poster": "retro 1960s children's-book poster style: bold shapes, grainy print texture, a limited warm palette of 6 to 7 colours",
}

# slug: (style, subject and scene). Motifs follow the colouring-page categories.
PICTURES = {
    "fire-truck": ("flat", "a red fire truck with a ladder driving through a busy colourful town with houses, trees, a bakery, a park and people waving"),
    "tractor": ("paper", "a green tractor on a hilly farm with striped fields, a red barn, windmill, fruit trees, a sun and fluffy clouds"),
    "steam-train": ("water", "a steam locomotive with colourful wagons crossing a stone bridge over a river in a valley with meadows, flowers and mountains"),
    "sailboat": ("crayon", "a sailing boat with a striped sail on blue waves, seagulls, a lighthouse on an island, rainbow and clouds, a sandy beach"),
    "cat": ("gouache", "a cute ginger cat sitting on a sunny windowsill with a patterned curtain, potted plants, a yarn ball, a cup and a view of a garden"),
    "fox": ("gouache", "a friendly fox in an autumn forest with colourful leaves, mushrooms, ferns, a stream, little birds and a squirrel"),
    "elephant": ("flat", "an elephant with a calf on the savannah with an acacia tree, giraffes far away, a big sun, hills and colourful flowers"),
    "owl": ("paper", "an owl on a branch in a night forest with a big yellow moon, many stars, fireflies, leaves, pine trees and a small fox below"),
    "penguin": ("pixel", "a penguin family on an ice floe with icebergs, a polar light in the sky, snowflakes, fish jumping and a small igloo"),
    "tyrannosaurus": ("flat", "a friendly green Tyrannosaurus in a lush prehistoric jungle with ferns, palm trees, a volcano, a pterodactyl in the sky and a waterfall"),
    "triceratops": ("felt", "a Triceratops walking in a meadow of felt flowers with felt trees, a rainbow, a sun and clouds with stitched details"),
    "baby-dino": ("water", "a baby dinosaur hatching from a spotted egg in a nest, in a forest clearing with big leaves, flowers, butterflies and a sunrise"),
    "whale": ("water", "a friendly whale swimming underwater with fish schools, a turtle, seaweed, coral, bubbles and sunbeams from the surface"),
    "octopus": ("crayon", "a purple octopus on the sea floor with starfish, shells, seahorses, bubbles, colourful fish and corals"),
    "coral-reef": ("poster", "a coral reef full of tropical fish, a seahorse, a turtle, anemones, shells and bubbles, in a bold graphic style"),
    "rocket": ("poster", "a rocket launching past planets with rings, stars, a crescent moon, a comet and a small friendly alien waving from a moon"),
    "astronaut": ("pixel", "an astronaut floating in space near a space station, with planets, stars, a comet, a rover on a moon and a colourful nebula"),
    "ufo": ("felt", "a friendly green alien in a flying saucer above a felt village with houses, trees, a night sky with stars and a big moon"),
    "cow": ("poster", "a spotted cow in a flowering meadow with a farmhouse, a pond with ducks, a rooster on a fence, hills and a big sun"),
    "hen-chicks": ("gouache", "a hen with fluffy chicks in a farmyard with a hay cart, sunflowers, a wooden fence, a pig, a barn and morning light"),
}

# The simpler set: one clear hero, calm background with a few large elements (still no plain colour).
SIMPLE = {
    "bus": ("flat", "a yellow school bus on a road with a green hill, a few trees, a blue sky with three clouds and a sun"),
    "excavator": ("poster", "a yellow excavator digging on a sandy building site with a pile of earth, a few cones and a blue sky with clouds"),
    "airplane": ("flat", "a small passenger airplane flying in a sky of soft gradient colours with a few big clouds and a rainbow below"),
    "race-car": ("poster", "a red race car on a curvy road with green hills, a checkered flag and a big sun in a warm sky"),
    "dog": ("gouache", "a friendly brown dog sitting on a green lawn with a few daisies, a wooden fence and a blue sky with soft clouds"),
    "rabbit": ("water", "a cute rabbit in a spring meadow with a few flowers and tall grass, a soft blue-green blurred background"),
    "lion": ("paper", "a lion with a big mane on the savannah with one acacia tree, a big orange sun and layered hills"),
    "giraffe": ("flat", "a tall giraffe next to a tree on the savannah, a pink-orange sky with a big sun and simple hills"),
    "bear": ("felt", "a brown felt bear sitting in a forest clearing with a few pine trees, mushrooms and a honey pot"),
    "dolphin": ("flat", "a jumping dolphin over blue waves with a sunny sky, a few clouds and a sailboat far away"),
    "turtle": ("water", "a sea turtle swimming in clear turquoise water with sunbeams, a few small fish and some coral"),
    "shark": ("paper", "a friendly smiling shark swimming in blue water with a few bubbles, seaweed and two small fish"),
    "stegosaurus": ("crayon", "a Stegosaurus in a green landscape with a few ferns, a volcano in the distance and a big sun"),
    "brachiosaurus": ("flat", "a long-necked Brachiosaurus eating leaves from a tree, with hills, ferns and a pastel sky"),
    "saturn": ("poster", "the planet Saturn with its rings in a dark blue sky with many simple stars, a small moon and a small rocket"),
    "moon": ("paper", "a big crescent moon with a sleeping face over a hill, in a dark blue night sky with stars and soft clouds"),
    "pig": ("gouache", "a pink pig in a muddy puddle on a farm with a red barn, a fence and a blue sky"),
    "sheep": ("felt", "a fluffy white felt sheep on a green hill with a few flowers, a fence and a sky with clouds"),
    "cupcake": ("flat", "a big cupcake with pink frosting and sprinkles and a cherry on a table with a few smaller sweets, on a pastel patterned wall"),
    "ice-cream": ("poster", "three scoops of ice cream in a cone in front of a summery sky with a sun, with a few palm leaves and a beach ball"),
}

RULES = ("A square picture. The WHOLE image is filled edge to edge with a rich, detailed scene: no white or plain-coloured background, "
         "no empty areas, no frame or border, no text or letters. Details (flowers, clouds, trees, patterns, small animals, texture) are "
         "spread over the entire image so that every part of it is recognisable and different from the others, as it will be cut into jigsaw "
         "pieces. The main subject is large and clear, drawn child-friendly, cute and cheerful, with bright harmonious colours. Nothing scary.")

lock_until = 0.0


SIMPLE_RULES = ("A square picture, simple and calm: ONE large clear main subject and only a FEW large background elements (a sky, hills, a sun, a few "
                "clouds, plants). Do NOT fill the picture with small details; keep it uncluttered and easy to read, but the background is never a "
                "plain single colour: use soft gradients, large shapes or a gentle texture, no empty white areas, no frame, no text or letters. "
                "Cute, cheerful, bright harmonious colours. Nothing scary.")
# Said first and last: the model sometimes draws puzzle pieces into the picture (the owl once did).
NO_JIGSAW = "IMPORTANT: this is an ordinary illustration, NOT a picture of a jigsaw puzzle: no puzzle pieces, no jigsaw cut lines, no tile or grid pattern anywhere."


def prompt(file: str, style: str, subject: str, rules: str = RULES) -> str:
    return (f"{NO_JIGSAW} Use your built-in image_gen tool (not code) to generate ONE square picture. Subject: {subject}. Art style: {STYLES[style]}. {rules} {NO_JIGSAW} "
            f"Copy the result into the current directory as {file} (exact name). Reply with one short line.")


def optimise(src: Path, dst: Path) -> None:
    im = Image.open(src).convert("RGB")
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((1000, 1000), Image.LANCZOS)
    im.save(dst, "JPEG", quality=82, optimize=True, progressive=True)


def render(prefix: str, n: int, slug: str) -> bool:
    global lock_until
    style, subject = (SIMPLE if prefix == "simple" else PICTURES)[slug]
    name = f"{prefix}-{n:02d}-{slug}"
    if (OUT / f"{name}.jpg").exists():
        return True
    for _ in range(4):
        time.sleep(max(0, lock_until - time.time()))
        (RAW / f"{name}.png").unlink(missing_ok=True)
        try:
            r = subprocess.run([CODEX, "exec", "-s", "workspace-write", "--skip-git-repo-check", prompt(f"{name}.png", style, subject, SIMPLE_RULES if prefix == "simple" else RULES)],
                               cwd=RAW, capture_output=True, text=True, timeout=900)
            text = r.stdout + r.stderr
        except subprocess.TimeoutExpired:
            text = ""
        if (RAW / f"{name}.png").exists():
            optimise(RAW / f"{name}.png", OUT / f"{name}.jpg")
            print(f"ok {name} [{style}] ({(OUT / f'{name}.jpg').stat().st_size // 1024} KB)", flush=True)
            return True
        if "usage limit" in text or "usage_limit" in text:
            m = re.search(r"resets_at\D+(\d{9,})", text)
            lock_until = max(lock_until, (int(m.group(1)) if m else time.time() + 3600) + 120)
            print(f"image limit reached, waiting until {time.strftime('%H:%M', time.localtime(lock_until))}", flush=True)
    print(f"FAILED {name}", flush=True)
    return False


if __name__ == "__main__":
    args = sys.argv[1:]
    only = set(args[args.index("--only") + 1].split(",")) if "--only" in args else None
    workers = next((int(a) for a in args if a.isdigit()), 2)  # the PC has little memory: 2 at a time
    RAW.mkdir(parents=True, exist_ok=True)
    jobs = [(p, n, s) for p, d in (("art", PICTURES), ("simple", SIMPLE)) for n, s in enumerate(d, 1) if not only or s in only]
    with ThreadPoolExecutor(workers) as ex:
        ok = list(ex.map(lambda j: render(*j), jobs))
    print(f"{sum(ok)}/{len(ok)} done")

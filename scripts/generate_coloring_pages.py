#!/usr/bin/env python3
"""Generate colouring pages with the Codex image_gen tool: 7 categories x 4 levels x 10 motifs
(the fairytale unicorns were made separately). Usage: python3 scripts/generate_coloring_pages.py [workers]
       python3 scripts/generate_coloring_pages.py optimise <src.png> <dst.png>   (always do this before a page goes into the game)
Restartable: a page that already exists is skipped. Output: tmp/coloring-batch/<level>/<category>/<file>.png
The style and rules are described in docs/coloring-style.md; keep both in step."""
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f"{ROOT}/tmp/coloring-batch"  # staging folder, not committed; review, then optimise into src/content/coloring-pages
LOG = f"{OUT}/progress.log"
CODEX = "/usr/lib/chatgpt/resources/codex"
WORKERS = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 4

MOTIFS = {
    "vehicles": ("vehicle", [
        ("fire-truck", "a fire truck with a ladder"), ("tractor", "a farm tractor"), ("school-bus", "a school bus"),
        ("steam-train", "a steam locomotive with wagons"), ("police-car", "a police car"), ("excavator", "an excavator digging"),
        ("airplane", "a passenger airplane"), ("sailboat", "a sailing boat"), ("race-car", "a race car"), ("garbage-truck", "a garbage truck")]),
    "animals": ("animal", [
        ("cat", "a cute cat"), ("dog", "a friendly dog"), ("lion", "a lion"), ("elephant", "an elephant"), ("giraffe", "a giraffe"),
        ("bear", "a bear"), ("fox", "a fox"), ("rabbit", "a rabbit"), ("owl", "an owl on a branch"), ("penguin", "a penguin")]),
    "dinos": ("dino", [
        ("tyrannosaurus", "a Tyrannosaurus rex"), ("triceratops", "a Triceratops"), ("brachiosaurus", "a long-necked Brachiosaurus"),
        ("stegosaurus", "a Stegosaurus"), ("pterodactyl", "a flying Pterodactyl"), ("baby-dino", "a baby dinosaur hatching from an egg"),
        ("ankylosaurus", "an Ankylosaurus"), ("velociraptor", "a Velociraptor"), ("dino-family", "a dinosaur mother with her babies"), ("volcano-dino", "a dinosaur next to a volcano")]),
    "sea": ("sea", [
        ("whale", "a whale"), ("tropical-fish", "a tropical fish"), ("dolphin", "a jumping dolphin"), ("octopus", "an octopus"), ("crab", "a crab"),
        ("seahorse", "a seahorse"), ("turtle", "a sea turtle"), ("shark", "a friendly shark"), ("jellyfish", "a jellyfish"), ("coral-reef", "a coral reef with several fish")]),
    "space": ("space", [
        ("rocket", "a rocket"), ("astronaut", "an astronaut floating"), ("moon-stars", "a crescent moon with stars"), ("saturn", "the planet Saturn with its rings"),
        ("alien-ufo", "a friendly alien in a flying saucer"), ("satellite", "a satellite"), ("space-station", "a space station"), ("comet", "a comet"),
        ("solar-system", "the planets of the solar system"), ("mars-rover", "a rover on Mars")]),
    "farm": ("farm", [
        ("cow", "a cow"), ("hen-chicks", "a hen with her chicks"), ("pig", "a pig"), ("sheep", "a sheep"), ("horse", "a horse"),
        ("ducks", "a duck with ducklings"), ("goat", "a goat"), ("rooster", "a rooster"), ("barn", "a red barn with animals"), ("scarecrow", "a scarecrow in a field")]),
    "food": ("food", [
        ("apple", "an apple"), ("cupcake", "a cupcake"), ("ice-cream", "an ice cream cone"), ("pizza", "a pizza"), ("strawberry", "a strawberry"),
        ("banana", "a bunch of bananas"), ("burger", "a hamburger"), ("vegetables", "a basket of vegetables"), ("cake", "a birthday cake"), ("fruit-basket", "a fruit basket")]),
}

LEVELS = {
    "1-easy": ("very easy for children of 3 to 4: ONE cute subject drawn with big simple shapes and very thick, uniform black lines; only 5 to 12 large areas; at most one or two simple extras (a sun or a cloud); lots of white space; bold cartoon / kawaii style",
               "bold cartoon style"),
    "2-medium": ("medium: the subject in a small scene with a few extra elements (clouds, stars, plants, ground); about 20 to 40 areas; medium line width; medium-sized areas; cute bold cartoon style",
                 "cute cartoon / storybook style"),
    "3-hard": ("hard: a detailed scene around the subject; about 40 to 70 clearly separated areas; thin-to-medium even lines; some white space; no fine texture",
               "clean realistic contour line-art or storybook style with rounded shapes"),
    "4-very_hard": ("very hard for an experienced colorer: art nouveau with smooth flowing curves and a decorative border frame of leaves and flowers around the whole page; the subject in a full scene with a winding path, river or ground made of many small closed shapes (cobblestones, scales, pebbles, waves), flowers and leaves as filler; about 180 to 280 clearly separated areas, gotten from many medium-small closed shapes (leaves, stones, roof tiles, petals, cloud puffs, waves), NOT from fine lines",
                    "art nouveau with smooth flowing curves"),
}

RULES = ("NO fur or hair strokes, no hatching, no stippling, no text, no mandala or zentangle patterns, no tiny specks. "
         "Every line is a clean, crisp, solid black line of the same uniform weight (no grey, no sketchy or double lines, no fuzzy edges); "
         "every area is completely enclosed by closed lines with no gaps and no open line ends, and no area is smaller than a fingertip (about 6 mm on an A4 page), "
         "so each can be filled with a paint bucket. Pure black outlines on a pure white background, no fills, no shading, no color.")


def tasks():
    for level, (diff, style) in LEVELS.items():
        for cat, (prefix, motifs) in MOTIFS.items():
            for n, (slug, desc) in enumerate(motifs, 1):
                d = f"{OUT}/{level}/{cat}"
                f = f"{prefix}-{n:02d}-{slug}.png"
                prompt = (f"Use your built-in image_gen tool (not code) to generate ONE portrait coloring page for children. Subject: {desc}. "
                          f"Drawing style: {style}. Difficulty: {diff}. {RULES} "
                          f"Copy the result into the current directory as {f} (exact name). Reply with one short line.")
                yield level, cat, d, f, prompt


def optimise(src: str, dst: str, longest: int = 1500, lo: int = 70, hi: int = 200, levels: int = 8) -> int:
    """Turn a generated page into a small game asset: scale so the longer side is `longest` px, clean the paper noise
    (below `lo` black, above `hi` white) and keep a few grey levels (an 8 colour palette PNG) so that the edges of the
    lines stay smooth. Pure black and white (1 bit) was smaller (5 to 20 KB) but looked pixelated when the game scaled
    it; this gives about 40 to 90 KB. Returns the size of the written file in bytes."""
    from PIL import Image
    im = Image.open(src).convert("L")
    w, h = im.size
    k = longest / max(w, h)
    if k != 1:
        im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    im = im.point(lambda v: 0 if v <= lo else 255 if v >= hi else int((v - lo) * 255 / (hi - lo)))
    im = im.quantize(colors=levels, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    im.save(dst, optimize=True)
    return os.path.getsize(dst)


def log(msg):
    with open(LOG, "a") as fh:
        fh.write(f"{time.strftime('%H:%M:%S')} {msg}\n")


def run(t):
    level, cat, d, f, prompt = t
    os.makedirs(d, exist_ok=True)
    if os.path.exists(f"{d}/{f}"):
        return
    for attempt in (1, 2):
        try:
            subprocess.run([CODEX, "exec", "-s", "workspace-write", "--skip-git-repo-check", prompt], cwd=d,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=900)
        except subprocess.TimeoutExpired:
            pass
        if os.path.exists(f"{d}/{f}"):
            break
    log(f"{level}/{cat}/{f} {'ok' if os.path.exists(f'{d}/{f}') else 'FAILED'}")


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "optimise":  # optimise <src.png> <dst.png>
        print(optimise(sys.argv[2], sys.argv[3]), "bytes")
        sys.exit(0)
    os.makedirs(OUT, exist_ok=True)
    all_tasks = list(tasks())
    log(f"start: {len(all_tasks)} tasks, {WORKERS} workers")
    with ThreadPoolExecutor(WORKERS) as ex:
        list(ex.map(run, all_tasks))
    log("done")

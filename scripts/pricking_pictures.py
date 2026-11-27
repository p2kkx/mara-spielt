#!/usr/bin/env python3
"""Pricking pictures (Prickeln): outline-only pictures of the same motifs as the colouring pages.

  python3 scripts/pricking_pictures.py generate [workers]   make the outline images with Codex image_gen
                                                              -> tmp/pricking-batch/<category>/<prefix>-NN-<motif>.png (restartable)
  python3 scripts/pricking_pictures.py build [dir]          trace the outlines of every image in the folder
                                                              -> src/content/pricking-pictures.json (what the game reads)
  python3 scripts/pricking_pictures.py preview <image>      trace one image and write a preview PNG next to it

The game places the prick dots itself along the traced strokes (same code as for the built-in shapes), so the
dots need no markers in the image. Style rules: docs/pricking-style.md."""
import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STAGE = f"{ROOT}/tmp/pricking-batch"
OUT_JSON = f"{ROOT}/src/content/pricking-pictures.json"
CODEX = "/usr/lib/chatgpt/resources/codex"

# --------------------------------------------------------------------------------------------- motifs
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_coloring_pages import MOTIFS as _COLORING_MOTIFS  # the same ten motifs per category

MOTIFS = dict(_COLORING_MOTIFS)
MOTIFS["fairytale"] = ("unicorn", [
    ("baby-unicorn", "a cute baby unicorn standing, side view"), ("rearing", "a unicorn rearing up on its hind legs"),
    ("head", "the head of a unicorn with a long mane"), ("walking", "a unicorn walking, side view, long tail"),
    ("sleeping", "a unicorn lying down and sleeping"), ("with-rainbow", "a unicorn jumping over a small rainbow"),
    ("pegasus-wings", "a unicorn with small wings"), ("mother-foal", "a unicorn mother and her foal"),
    ("castle", "a fairytale castle with towers"), ("magic-wand", "a unicorn horn with stars, like a magic wand")])

PROMPT = ("Use your built-in image_gen tool (not code) to generate ONE square pricking picture: a simple outline of {desc}. "
          "Draw ONE big, smooth, closed contour of the whole shape in a single even black line (medium-thick), centred, filling about 80 percent of the picture. "
          "Rounded, clearly readable shape; no thin spikes, no tiny details, no hair or fur strokes. Inside the contour at most 3 to 5 very simple lines or small closed shapes (for example an eye, a window, a wheel) and only if needed to recognise the subject. "
          "No fill, no shading, no color, no text, no ground line, no background objects. Pure black line on a pure white background. The contour must be completely closed with no gaps. "
          "Copy the result into the current directory as {file} (exact name). Reply with one short line.")


def tasks():
    for cat, (prefix, motifs) in MOTIFS.items():
        for n, (slug, desc) in enumerate(motifs, 1):
            yield cat, f"{STAGE}/{cat}", f"{prefix}-{n:02d}-{slug}.png", PROMPT


def log(msg):
    os.makedirs(STAGE, exist_ok=True)
    with open(f"{STAGE}/progress.log", "a") as fh:
        fh.write(f"{time.strftime('%H:%M:%S')} {msg}\n")


def run(t):
    cat, d, f, prompt = t
    os.makedirs(d, exist_ok=True)
    if os.path.exists(f"{d}/{f}"):
        return
    desc = next(dd for c, (p, ms) in MOTIFS.items() for (s, dd) in ms if f"{p}-" in f and f.endswith(f"-{s}.png") and c == cat)
    for _ in (1, 2):
        try:
            subprocess.run([CODEX, "exec", "-s", "workspace-write", "--skip-git-repo-check", prompt.format(desc=desc, file=f)],
                           cwd=d, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=900)
        except subprocess.TimeoutExpired:
            pass
        if os.path.exists(f"{d}/{f}"):
            break
    log(f"{cat}/{f} {'ok' if os.path.exists(f'{d}/{f}') else 'FAILED'}")


# --------------------------------------------------------------------------------------------- tracing
DIRS = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]  # clockwise on the screen (x right, y down)


def trace_boundary(mask):
    """Boundary pixels of one blob (Moore neighbour tracing, 8-connected), in order."""
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return []
    h, w = mask.shape
    sy = ys.min(); sx = xs[ys == sy].min()
    get = lambda x, y: 0 <= x < w and 0 <= y < h and mask[y, x]
    pts = [(sx, sy)]
    b = (sx, sy)
    c = (sx - 1, sy)  # the background pixel we "came from"
    limit = int(mask.sum()) * 4 + 100
    for _ in range(limit):
        start = DIRS.index((c[0] - b[0], c[1] - b[1]))
        prev = c
        for k in range(1, 9):
            d = (start + k) % 8
            n = (b[0] + DIRS[d][0], b[1] + DIRS[d][1])
            if get(*n):
                c, b = prev, n
                break
            prev = n
        else:
            break  # a single pixel
        if b == (sx, sy):
            break
        pts.append(b)
    return pts


def simplify(pts, eps):
    """Douglas-Peucker on a closed polygon."""
    P = np.array(pts, float)
    if len(P) < 4:
        return P
    i0 = 0
    i1 = int(np.argmax(np.hypot(*(P - P[0]).T)))
    def dp(a, b):
        A, B = P[a], P[b]
        seg = B - A
        n = np.hypot(*seg) or 1e-9
        idx = np.arange(a + 1, b)
        if len(idx) == 0:
            return [a]
        d = np.abs(seg[0] * (P[idx, 1] - A[1]) - seg[1] * (P[idx, 0] - A[0])) / n
        k = int(np.argmax(d))
        if d[k] > eps:
            m = idx[k]
            return dp(a, m) + dp(m, b)
        return [a]
    keep = dp(i0, i1) + dp(i1, len(P) - 1) + [len(P) - 1]
    out = P[sorted(set(keep))]
    return out


def strokes_of(path, min_inner=0.004, max_inner_frac=0.45, max_inner=5):
    """Outer silhouette plus the few simple inner regions of an outline picture, as closed strokes in pixel units."""
    from PIL import Image
    im = np.array(Image.open(path).convert("L"))
    line = im < 128
    line = ndimage.binary_dilation(line, iterations=2)  # close tiny gaps in the line
    filled = ndimage.binary_fill_holes(line)
    lab, n = ndimage.label(filled)
    if n == 0:
        return None
    sizes = ndimage.sum(filled, lab, range(1, n + 1))
    sil = lab == (1 + int(np.argmax(sizes)))
    if sil.mean() > 0.9:
        return None  # the line touches the frame: no usable silhouette
    strokes = [trace_boundary(sil)]
    # inner regions: white pieces inside the silhouette, between the lines; the biggest one is the body, skip it
    inner = sil & ~line
    ilab, m = ndimage.label(inner)
    if m > 1:
        isz = ndimage.sum(inner, ilab, range(1, m + 1))
        order = np.argsort(isz)[::-1]
        dist = ndimage.distance_transform_edt(sil)  # distance of every pixel to the outside
        far = 0.03 * max(sil.shape)
        for r in order[1:]:
            region = ilab == (r + 1)
            frac = isz[r] / sil.sum()
            # only separate features (an eye, a window), not a ring that hugs the outline
            if min_inner <= frac <= max_inner_frac and dist[region].min() > far:
                strokes.append(trace_boundary(region))
                if len(strokes) > max_inner:
                    break
    h, w = im.shape
    eps = 0.007 * max(w, h)
    return [simplify(s, eps) for s in strokes if len(s) > 8]


def normalise(strokes):
    allp = np.vstack(strokes)
    x0, y0 = allp.min(0); x1, y1 = allp.max(0)
    k = 84 / max(x1 - x0, y1 - y0)
    ox = 50 - (x0 + x1) / 2 * k; oy = 50 - (y0 + y1) / 2 * k
    return [[[round(float(x * k + ox), 1), round(float(y * k + oy), 1)] for x, y in s] for s in strokes]


def picture_name(path):
    return "pic-" + os.path.basename(path)[:-4]


def build(folder=STAGE):
    out = {}
    skipped = []
    for root, _, files in sorted(os.walk(folder)):
        for f in sorted(files):
            if not f.endswith(".png"):
                continue
            p = os.path.join(root, f)
            s = strokes_of(p)
            if not s or len(s[0]) < 8:
                skipped.append(f)
                continue
            out[picture_name(p)] = {"strokes": [{"closed": True, "pts": st} for st in normalise(s)]}
    out = dict(sorted(out.items()))
    return out, skipped


def preview(path):
    from PIL import Image, ImageDraw
    s = strokes_of(path)
    n = normalise(s)
    im = Image.new("RGB", (500, 500), "white")
    d = ImageDraw.Draw(im)
    for i, st in enumerate(n):
        pts = [(x * 5, y * 5) for x, y in st]
        d.line(pts + [pts[0]], fill=(200, 30, 30) if i == 0 else (30, 30, 200), width=3)
        for p in pts:
            d.ellipse((p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3), fill=(0, 0, 0))
    dst = path[:-4] + ".trace.png"
    im.save(dst)
    return dst, [len(x) for x in n]


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "build"
    if cmd == "generate":
        w = int(sys.argv[2]) if len(sys.argv) > 2 else 4
        ts = list(tasks())
        log(f"start: {len(ts)} tasks, {w} workers")
        with ThreadPoolExecutor(w) as ex:
            list(ex.map(run, ts))
        log("done")
    elif cmd == "build":
        folder = sys.argv[2] if len(sys.argv) > 2 else STAGE
        data, skipped = build(folder)
        with open(OUT_JSON, "w") as fh:
            json.dump(data, fh, separators=(",", ":"))
        print(len(data), "pictures,", os.path.getsize(OUT_JSON) // 1000, "KB; skipped:", skipped)
    elif cmd == "preview":
        print(preview(sys.argv[2]))

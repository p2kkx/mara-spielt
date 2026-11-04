"""Download OpenMoji SVGs needed by a locale plus the shared UI icons.

Usage: python3 -I scripts/fetch_images.py --locale de
Skips files that already exist. Writes public/images/ATTRIBUTION.md.
"""
import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "images" / "openmoji"
CDN = "https://cdn.jsdelivr.net/npm/openmoji@15.1.0/color/svg/{}.svg"

# Shared across locales: profile avatars and UI icons (hex -> description).
SHARED = {
    "1F984": "unicorn", "1F431": "cat face", "1F436": "dog face", "1F98A": "fox",
    "1F981": "lion", "1F989": "owl", "1F69C": "tractor", "1F478": "princess",
    "2B05": "left arrow", "2B50": "star", "1F512": "lock", "2699": "gear",
    "1F524": "input latin letters", "1F50D": "magnifying glass", "1F4A1": "light bulb",
    "1F3AF": "bullseye", "1F501": "repeat button", "1F0CF": "joker", "1F4FF": "prayer beads", "1F5D1": "wastebasket", "1F4CC": "pushpin", "1F534": "red circle", "1F535": "blue circle", "2764": "red heart", "1F3C1": "chequered flag", "2B06": "up arrow", "2B07": "down arrow", "1FAA8": "rock", "1F465": "busts in silhouette", "2753": "red question mark", "1F50A": "speaker high volume", "1F522": "input numbers", "1F3A8": "artist palette", "1F4A7": "droplet", "1F58C": "paintbrush", "27A1": "right arrow", "1F9E9": "puzzle piece", "1F331": "seedling", "1F337": "tulip", "1F33B": "sunflower", "1F333": "deciduous tree", "1F423": "hatching chick", "1F425": "front-facing baby chick", "1F414": "chicken", "2328": "keyboard", "1F388": "balloon", "1F520": "input latin uppercase", "2705": "check mark", "1F7E3": "purple circle", "1F7E1": "yellow circle", "1F984": "unicorn", "1F48E": "gem stone", "1F451": "crown", "1F680": "rocket", "1F431": "cat face", "2601": "cloud", "1F319": "crescent moon", "2600": "sun", "23F3": "hourglass not done", "2194": "left-right arrow", "1F504": "counterclockwise arrows", "1F550": "clock 1 o'clock", "1F551": "clock 2 o'clock", "1F552": "clock 3 o'clock", "1F553": "clock 4 o'clock", "1F554": "clock 5 o'clock", "1F555": "clock 6 o'clock", "1F556": "clock 7 o'clock", "1F557": "clock 8 o'clock", "1F558": "clock 9 o'clock", "1F559": "clock 10 o'clock", "1F55A": "clock 11 o'clock", "1F55B": "clock 12 o'clock", "1F55C": "clock 1:30", "1F55D": "clock 2:30", "1F55E": "clock 3:30", "1F55F": "clock 4:30", "1F560": "clock 5:30", "1F561": "clock 6:30", "1F562": "clock 7:30", "1F563": "clock 8:30", "1F564": "clock 9:30", "1F565": "clock 10:30", "1F566": "clock 11:30", "1F567": "clock 12:30", "0030-FE0F-20E3": "keycap 0", "0031-FE0F-20E3": "keycap 1", "0032-FE0F-20E3": "keycap 2", "0033-FE0F-20E3": "keycap 3", "0034-FE0F-20E3": "keycap 4", "0035-FE0F-20E3": "keycap 5", "0036-FE0F-20E3": "keycap 6", "0037-FE0F-20E3": "keycap 7", "0038-FE0F-20E3": "keycap 8", "0039-FE0F-20E3": "keycap 9", "1F5B1": "computer mouse", "1F4C5": "calendar", "1F4C6": "tear-off calendar", "1F448": "backhand index pointing left", "1F449": "backhand index pointing right", "1F9ED": "compass", "1F3AF": "bullseye", "1F40D": "snake", "1F40C": "snail", "1F986": "duck", "1F30A": "water wave", "1F4A6": "sweat droplets", "1F440": "eyes", "1F4AB": "dizzy", "1F415": "dog", "1F420": "tropical fish", "1F4A8": "dashing away",
}


def fetch(code: str) -> bytes:
    """Try the plain hex name, then the variation-selector name."""
    for name in (code, f"{code}-FE0F"):
        try:
            with urllib.request.urlopen(CDN.format(name), timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    raise FileNotFoundError(code)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--locale", required=True)
    args = ap.parse_args()

    locale_images = json.loads((ROOT / "src" / "locales" / args.locale / "images.json").read_text("utf-8"))
    # Colouring pictures use the outline layer of these OpenMoji files (not locale specific).
    coloring = json.loads((ROOT / "src" / "content" / "coloring.json").read_text("utf-8"))
    coloring_codes = {code: "colouring picture" for cat in coloring for code in cat["pictures"]}
    coloring_codes.update({cat["icon"]: "colouring category" for cat in coloring})
    things = json.loads((ROOT / "src" / "content" / "things.json").read_text("utf-8"))
    thing_codes = {t["image"]: t["word"] for t in things}
    codes = {**thing_codes, **coloring_codes, **SHARED, **locale_images}
    OUT.mkdir(parents=True, exist_ok=True)

    missing = []
    for code in sorted(codes):
        target = OUT / f"{code}.svg"
        if target.exists():
            continue
        try:
            target.write_bytes(fetch(code))
        except FileNotFoundError:
            missing.append(code)
    if missing:
        print(f"ERROR: no OpenMoji for: {', '.join(missing)}", file=sys.stderr)
        return 1

    lines = [
        "# Image attribution",
        "",
        "Pictures are from [OpenMoji](https://openmoji.org/) – the open-source emoji and icon project.",
        "License: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)",
        "",
        "Files in `openmoji/` (named by Unicode hex code):",
        "",
    ]
    lines += [f"- `{c}.svg` – {codes[c]}" for c in sorted(codes)]
    (OUT.parent / "ATTRIBUTION.md").write_text("\n".join(lines) + "\n", "utf-8")
    print(f"ok: {len(codes)} images")
    return 0


if __name__ == "__main__":
    sys.exit(main())

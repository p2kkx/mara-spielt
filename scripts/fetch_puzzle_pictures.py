"""Download the puzzle photos listed in scripts/puzzle_pictures.json from Wikimedia Commons.

Usage: python3 -I scripts/fetch_puzzle_pictures.py [--out src/content/puzzle]
Each photo is centre-cropped to a square, resized to 1000 px and saved as JPEG. Skips files that
already exist. Writes <out>/ATTRIBUTION.md (author, licence and source link for every photo).
Needs Pillow. Licences are checked: only public domain, CC0, CC BY and CC BY-SA are accepted.
"""
import argparse, html, io, json, re, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
API = "https://commons.wikimedia.org/w/api.php"
UA = {"User-Agent": "mara-spielt/0.1 (kids game; https://gitlab.com/longman3/mara-spielt)"}
OK = re.compile(r"^(Public domain|CC0|CC BY(-SA)? [0-9.]+)$")
SIZE = 1000


def get(url: str) -> bytes:
    for attempt in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(20 * (attempt + 1))
    raise RuntimeError(url)


def info(title: str) -> dict:
    q = urllib.parse.urlencode({
        "action": "query", "titles": title, "prop": "imageinfo", "format": "json",
        "iiprop": "url|extmetadata", "iiurlwidth": 1400,
        "iiextmetadatafilter": "LicenseShortName|Artist|LicenseUrl",
    })
    page = next(iter(json.loads(get(f"{API}?{q}"))["query"]["pages"].values()))
    ii = page["imageinfo"][0]
    meta = ii["extmetadata"]
    return {
        "thumb": ii["thumburl"], "page": ii["descriptionurl"],
        "license": meta["LicenseShortName"]["value"],
        "licenseUrl": meta.get("LicenseUrl", {}).get("value", ""),
        "author": html.unescape(re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "unknown"))).strip(),
    }


def slug(title: str) -> str:
    stem = re.sub(r"\.[A-Za-z]+$", "", title.removeprefix("File:"))
    return re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")[:48]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "src" / "content" / "puzzle"))
    out = Path(ap.parse_args().out)
    out.mkdir(parents=True, exist_ok=True)
    pictures = json.loads((ROOT / "scripts" / "puzzle_pictures.json").read_text())
    lines = ["# Puzzle pictures", "", "Photos from [Wikimedia Commons](https://commons.wikimedia.org/), cropped to squares.", ""]
    used: set[str] = set()
    for p in pictures:
        name = base = slug(p["title"])
        n = 1
        while name in used:  # two long titles can share their first 48 characters
            n += 1
            name = f"{base}-{n}"
        used.add(name)
        meta = info(p["title"])
        if not OK.match(meta["license"]):
            print("skip (licence)", p["title"], meta["license"])
            continue
        target = out / f"{name}.jpg"
        if not target.exists():
            im = Image.open(io.BytesIO(get(meta["thumb"]))).convert("RGB")
            s = min(im.size)
            left, top = (im.width - s) // 2, (im.height - s) // 2
            im.crop((left, top, left + s, top + s)).resize((SIZE, SIZE), Image.LANCZOS).save(target, quality=82, optimize=True)
            print("saved", target.name)
            time.sleep(1)
        lic = f"[{meta['license']}]({meta['licenseUrl']})" if meta["licenseUrl"] else meta["license"]
        lines.append(f"- `{name}.jpg` – {meta['author']}, {lic}, [source]({meta['page']})")
    (out / "ATTRIBUTION.md").write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()

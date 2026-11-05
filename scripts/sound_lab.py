"""Sound lab: render several spellings of isolated letter sounds ("Mmmh", "Ssss", ...) with
two Piper voices, so the right spelling can be picked by ear.

Usage: python3 scripts/sound_lab.py
Output: public/audio-sounds/<id>.ogg + manifest.json (not committed).
Listen/rate: http://localhost:5173/mara-spielt/#/check-sounds?set=sounds
"""
import json
import subprocess
import tempfile
from pathlib import Path

import voice_lab as vl

OUT = vl.ROOT / "public" / "audio-sounds"
VOICE_IDS = ["thorsten-medium", "thorsten-high"]

VARIANTS = {
    "M": ["Mmmh", "Mmmmmh", "Mhmm", "Hmmmm", "Mmmm!"],
    "N": ["Nnnh", "Nnnnn"],
    "S": ["Ssss", "Sssssss", "Ssst"],
    "F": ["Ffff", "Fffffff", "Ffffh"],
    "L": ["Llll", "Lllla"],
    "R": ["Rrrr", "Rrrrrr"],
    "H": ["Hhhh", "Hhha"],
    "W": ["Wwww", "Wwwuh"],
    "A": ["Aaah", "Ah", "Aaaa"],
    "E": ["Eeeh", "Eh"],
    "I": ["Iiih", "Ih"],
    "O": ["Ooooh", "Oh"],
    "U": ["Uuuh", "Uh"],
}


def main() -> int:
    manifest = []
    OUT.mkdir(parents=True, exist_ok=True)
    for vid in VOICE_IDS:
        model = vl.fetch(vl.VOICES[vid])
        short = vid.split("-")[1]
        for letter, spellings in VARIANTS.items():
            for text in spellings:
                clip_id = f"{letter}-{text}-{short}"
                with tempfile.TemporaryDirectory() as tmp:
                    wav = Path(tmp) / "x.wav"
                    vl.render(model, text, wav)
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "libopus", "-b:a", "64k", str(OUT / f"{clip_id}.ogg")], check=True)
                manifest.append({"id": clip_id, "url": f"audio-sounds/{clip_id}.ogg", "text": f"{letter}: „{text}“ ({short})"})
        print(f"done {vid}", flush=True)
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), "utf-8")
    print(f"manifest: {len(manifest)} clips")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

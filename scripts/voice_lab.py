"""Voice lab: render the same test phrases with several German Piper voices for A/B listening.

Usage: python3 scripts/voice_lab.py
Output: public/audio-lab/<voice>/<phrase>.ogg (+ manifest.json). Not committed.
Listen via http://localhost:5173/mara-spielt/#/check-sounds?set=lab
"""
import json
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICES_DIR = ROOT / "scripts" / "voices"
OUT = ROOT / "public" / "audio-lab"
BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/de/de_DE"

VOICES = {
    "thorsten-medium": "thorsten/medium/de_DE-thorsten-medium",
    "thorsten-high": "thorsten/high/de_DE-thorsten-high",
    "thorsten_emotional": "thorsten_emotional/medium/de_DE-thorsten_emotional-medium",
    "ramona-low": "ramona/low/de_DE-ramona-low",
    "kerstin-low": "kerstin/low/de_DE-kerstin-low",
    "karlsson-low": "karlsson/low/de_DE-karlsson-low",
    "pavoque-low": "pavoque/low/de_DE-pavoque-low",
    "mls-medium": "mls/medium/de_DE-mls-medium",
}
PHRASES = {
    "satz": "Das ist das Em. Mmm wie Maus.",
    "lob": "Toll gemacht!",
    "hinweis": "Das war das Be. Finde das A. Hier ist es. Schau, es leuchtet!",
    "name": "Em",
    "laut": "Mmm",
    "wort": "Apfel",
}


def fetch(rel: str) -> Path:
    VOICES_DIR.mkdir(parents=True, exist_ok=True)
    name = rel.rsplit("/", 1)[1]
    for ext in (".onnx", ".onnx.json"):
        target = VOICES_DIR / (name + ext)
        if not target.exists():
            print(f"downloading {name}{ext}", flush=True)
            urllib.request.urlretrieve(f"{BASE}/{rel}{ext}", target)
    return VOICES_DIR / (name + ".onnx")


def render(model: Path, text: str, wav: Path) -> None:
    subprocess.run([sys.executable, "-m", "piper", "-m", str(model), "-f", str(wav)],
                   input=text.encode(), check=True, capture_output=True)


def main() -> int:
    manifest = []
    for voice, rel in VOICES.items():
        try:
            model = fetch(rel)
        except Exception as e:  # voice missing upstream: skip, keep going
            print(f"SKIP {voice}: {e}", flush=True)
            continue
        (OUT / voice).mkdir(parents=True, exist_ok=True)
        for pid, text in PHRASES.items():
            with tempfile.TemporaryDirectory() as tmp:
                wav = Path(tmp) / "x.wav"
                render(model, text, wav)
                ogg = OUT / voice / f"{pid}.ogg"
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "libopus", "-b:a", "64k", str(ogg)], check=True)
                if voice == "thorsten-medium":  # rule out encoding: also keep the raw wav
                    raw = OUT / voice / f"{pid}-roh.wav"
                    raw.write_bytes(wav.read_bytes())
                    manifest.append({"id": f"{voice}/{pid}-roh", "url": f"audio-lab/{voice}/{pid}-roh.wav", "text": f"{text} (unkomprimiert)"})
            manifest.append({"id": f"{voice}/{pid}", "url": f"audio-lab/{voice}/{pid}.ogg", "text": text})
        print(f"done {voice}", flush=True)
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), "utf-8")
    print(f"manifest: {len(manifest)} clips")
    return 0


if __name__ == "__main__":
    sys.exit(main())

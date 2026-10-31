"""Generate speech clips (Piper TTS -> Opus/Ogg) for a locale.

Usage: python3 scripts/generate_speech.py --locale de [--only PREFIX] [--force]

Sources: src/locales/<locale>/speech.json (UI phrases), sentences.json (templates) and
words.json (letter names, example words). Output: public/audio/<locale>/<key>.ogg
plus manifest.json (key -> sha1(voice + text)) so only changed clips are rebuilt.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICES = {"de": "de_DE-thorsten-medium"}
TRIM = (
    "silenceremove=start_periods=1:start_threshold=-50dB:"
    "stop_periods=1:stop_threshold=-50dB:stop_duration=0.1"
)


def collect_phrases(speech: dict, words: dict, sentences: dict) -> dict:
    """Hand-written UI phrases plus whole sentences per letter and example word.

    Every spoken output is one complete sentence rendered in a single piece (no joined fragments).
    """
    t = sentences["templates"]
    praise = sentences["praise"]
    out = dict(speech)
    n = 0
    for letter, entry in words.items():
        name = entry["name"]
        for family in ("ask", "ask_small", "hint", "balloon"):
            out[f"{family}.{letter}"] = t[family].format(name=name)
        for ex in entry["examples"]:
            word = ex["word"]
            out[f"intro.{word}"] = t["intro"].format(name=name, word=word)
            out[f"win.{word}"] = t["win"].format(name=name, word=word, praise=praise[n % len(praise)])
            n += 1
    return out


def digest(voice: str, text: str) -> str:
    return hashlib.sha1((voice + text).encode("utf-8")).hexdigest()


def plan_jobs(phrases: dict, manifest: dict, voice: str) -> list:
    """Keys that are new or whose text/voice changed since the manifest was written."""
    return [k for k, text in phrases.items() if manifest.get(k) != digest(voice, text)]


def synthesize(text: str, model: Path, out_ogg: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "clip.wav"
        subprocess.run(
            [sys.executable, "-m", "piper", "-m", str(model), "-f", str(wav)],
            input=text.encode("utf-8"), check=True, capture_output=True,
        )
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af", TRIM,
             "-c:a", "libopus", "-b:a", "32k", str(out_ogg)],
            check=True,
        )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--locale", required=True)
    ap.add_argument("--only", default="", help="only keys starting with this prefix")
    ap.add_argument("--force", action="store_true", help="regenerate even if unchanged")
    args = ap.parse_args()

    voice = VOICES[args.locale]
    model = Path(os.environ.get("PIPER_VOICE_DIR", "/opt/voices")) / f"{voice}.onnx"
    locale_dir = ROOT / "src" / "locales" / args.locale
    out_dir = ROOT / "public" / "audio" / args.locale
    out_dir.mkdir(parents=True, exist_ok=True)

    phrases = collect_phrases(
        json.loads((locale_dir / "speech.json").read_text("utf-8")),
        json.loads((locale_dir / "words.json").read_text("utf-8")),
        json.loads((locale_dir / "sentences.json").read_text("utf-8")),
    )
    # Texts of every clip, for the review page and for debugging.
    (out_dir / "texts.json").write_text(json.dumps(phrases, ensure_ascii=False, indent=1, sort_keys=True), "utf-8")
    manifest_path = out_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text("utf-8")) if manifest_path.exists() else {}

    jobs = [k for k in (phrases if args.force else plan_jobs(phrases, manifest, voice)) if k.startswith(args.only)]
    for i, key in enumerate(jobs, 1):
        print(f"[{i}/{len(jobs)}] {key}: {phrases[key]}", flush=True)
        synthesize(phrases[key], model, out_dir / f"{key}.ogg")
        manifest[key] = digest(voice, phrases[key])
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True), "utf-8")

    # Drop clips whose key no longer exists.
    for stale in set(manifest) - set(phrases):
        (out_dir / f"{stale}.ogg").unlink(missing_ok=True)
        del manifest[stale]
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True), "utf-8")
    print(f"done: {len(jobs)} generated, {len(phrases)} total")
    return 0


if __name__ == "__main__":
    sys.exit(main())

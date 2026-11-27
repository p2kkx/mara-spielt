"""Texts for the speech clips (texts.json, spoken.json, moods listing); renders with Piper only with --piper.
The game's audio is made with ElevenLabs: scripts/generate_speech_eleven.py, see docs/voice-style.md.

Originally: Generate speech clips (Piper TTS -> Opus/Ogg) for a locale.

Usage: python3 scripts/generate_speech.py --locale de [--only PREFIX] [--force]

Sources: src/locales/<locale>/speech.json (UI phrases), sentences.json (templates) and
words.json (letter names, example words). Output: public/audio/<locale>/<key>.ogg
plus manifest.json (key -> sha1(voice + text)) so only changed clips are rebuilt.
"""
import argparse
import fnmatch
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICES = {"de": "de_DE-thorsten-medium"}
# Trim silence at the START and the END only. Reversing the audio lets the same "leading
# silence" filter trim the end; pauses between sentences inside the clip stay untouched.
# (silenceremove's stop_periods would cut the clip at the first inner pause.)
_LEAD = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03"
TRIM = f"{_LEAD},areverse,{_LEAD},areverse"


def collect_phrases(speech: dict, words: dict, sentences: dict, display: bool = False, things: list | None = None, planets: list | None = None) -> dict:
    """Hand-written UI phrases plus whole sentences per letter and example word.

    Every spoken output is one complete sentence rendered in a single piece. The praise lines
    are separate clips (praise.1 ...), played before a sentence, never inside one.

    `display=False` gives the text for the voice (letter names, phonetic respellings such as "Emm");
    `display=True` gives the text to show on screen, where a letter is written as the letter itself
    ("Finde das M.", not "Finde das Em."): children learn the symbol, not its spoken name.
    """
    t = sentences["templates"]
    out = dict(speech)
    for i, line in enumerate(sentences["praise"], 1):
        out[f"praise.{i}"] = line
    for letter, entry in words.items():
        name = letter if display else entry["name"]
        for family in [f for f in ("ask", "ask_small", "seek", "anlaut", "thingletter") if f in t]:
            out[f"{family}.{letter}"] = t[family].format(name=name)
            if family == "thingletter":  # "A!" after finishing a letter picture
                out[f"thing.letter.{letter}"] = out.pop(f"thingletter.{letter}")
        for ex in entry["examples"]:
            out[f"intro.{ex['word']}"] = t["intro"].format(name=name, word=ex["word"])
            for family in [f for f in ("pair", "say") if f in t]:  # memory "Maus! Das passt!", hover "Maus."
                out[f"{family}.{ex['word']}"] = t[family].format(name=name, word=ex["word"])
    for thing in things or []:  # guessing game: every thing is spoken alone
        if "say" in t:
            out[f"say.{thing['word']}"] = t["say"].format(name="", word=thing["word"])
    for pl in planets or []:  # solar system: name, find task, hover and two facts per planet
        art, name = pl["article"], pl["name"]
        out[f"planets.name.{pl['id']}"] = f"Das ist {art} {name}."
        out[f"planets.find.{pl['id']}"] = f"Wo ist {art} {name}?"
        out[f"planets.say.{pl['id']}"] = f"{art.capitalize()} {name}."
        for i, fact in enumerate(pl["facts"]):
            out[f"planets.fact.{pl['id']}.{i}"] = fact
    for digit, spoken in sentences.get("numbers", {}).items():
        name = digit if display else spoken
        for family in ("numask", "numintro", "numseek", "numwin"):
            if family in t:
                out[f"{family}.{digit}"] = t[family].format(name=name)
    # numbers 0..10 in a sentence: "Das sind 5." on screen, "Das sind fünf." for the voice
    for digit, spoken in sentences.get("numbers", {}).items():
        for family, template in sentences.get("numtemplates", {}).items():
            out[f"{family}.{digit}"] = template.format(name=digit if display else spoken.lower())
    # generic families: lists[family] = {template, items: {key: "name" | ["shown", "spoken"]}} -> key "<family>.<key>"
    for family, spec in sentences.get("lists", {}).items():
        for key, names in spec["items"].items():
            shown, said = (names, names) if isinstance(names, str) else names
            out[f"{family}.{key}"] = spec["template"].format(name=shown if display else said)
    # named results of pricking and beads: "3 Uhr 30!" on screen, "Drei Uhr dreißig!" for the voice
    for key, (shown, spoken) in sentences.get("times", {}).items():
        out[f"thing.time.{key}"] = shown if display else spoken
    # calendar: the caption shows "10.", the voice says the ordinal ("zehnten")
    for day, spoken in sentences.get("calnumbers", {}).items():
        for family in ("calask", "calafter", "calbefore", "calwd", "calweek", "calweekbefore"):
            if family in t:
                out[f"{family}.{day}"] = t[family].format(name=f"{day}." if display else spoken)
    # two days in one sentence: "zwischen dem 9. und dem 11.", "vom 5. bis zum 7."
    cal = sentences.get("calnumbers", {})
    for day in cal:
        other = str(int(day) + 2)
        if other not in cal:
            continue
        for family in ("calbetween", "calrange"):
            if family in t:
                text = t[family].format(
                    name=f"{day}." if display else cal[day], name2=f"{other}." if display else cal[other])
                # shown as "30." (an ordinal) the template's full stop would double: "dem 30.."
                out[f"{family}.{day}"] = text.replace("..", ".")
    return out


def audible_phrases(phrases: dict, deferred_prefixes: list) -> dict:
    """Phrases that get audio. Keys under a deferred prefix (new games) have texts only."""
    return {k: v for k, v in phrases.items() if not any(k.startswith(p) for p in deferred_prefixes)}


def mood_for(key: str, text: str, moods: dict) -> str:
    """Speaking style for a clip (see src/<locale>/moods.json): exact key, first matching glob rule, end of the text, default."""
    if key in moods.get("keys", {}):
        return moods["keys"][key]
    for pattern, mood in moods.get("rules", []):
        if fnmatch.fnmatchcase(key, pattern):
            return mood
    t = text.rstrip()
    if t.endswith("?") and moods.get("questionMood"):
        return moods["questionMood"]
    if t.endswith("!") and moods.get("exclaimMood"):
        return moods["exclaimMood"]
    return moods.get("default", "friendly")


def mood_prompt(key: str, text: str, moods: dict) -> str:
    """The style description to hand a TTS model with style control (Piper has none)."""
    return moods["moods"][mood_for(key, text, moods)]


def digest(voice: str, text: str) -> str:
    return hashlib.sha1((voice + text).encode("utf-8")).hexdigest()


def plan_jobs(phrases: dict, manifest: dict, voice: str) -> list:
    """Keys that are new or whose text/voice changed since the manifest was written."""
    return [k for k, text in phrases.items() if manifest.get(k) != digest(voice, text)]


def encode(wav: Path, out_ogg: Path) -> None:
    """WAV -> Opus/Ogg, trimmed."""
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af", TRIM,
         "-c:a", "libopus", "-b:a", "32k", str(out_ogg)],
        check=True,
    )


def synthesize(text: str, model: Path, out_ogg: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "clip.wav"
        subprocess.run(
            [sys.executable, "-m", "piper", "-m", str(model), "-f", str(wav)],
            input=text.encode("utf-8"), check=True, capture_output=True,
        )
        encode(wav, out_ogg)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--locale", required=True)
    ap.add_argument("--only", default="", help="only keys starting with this prefix")
    ap.add_argument("--force", action="store_true", help="regenerate even if unchanged")
    ap.add_argument("--texts-only", action="store_true", help="write texts.json/spoken.json but render no audio")
    ap.add_argument("--piper", action="store_true", help="render with Piper. The game's clips are made with ElevenLabs now (scripts/generate_speech_eleven.py, docs/voice-style.md): without this flag the script only writes the texts and never renders")
    ap.add_argument("--moods", action="store_true", help="print the mood of every clip (from moods.json) and render nothing")
    args = ap.parse_args()

    voice = VOICES[args.locale]
    model = Path(os.environ.get("PIPER_VOICE_DIR", "/opt/voices")) / f"{voice}.onnx"
    locale_dir = ROOT / "src" / "locales" / args.locale
    out_dir = ROOT / "public" / "audio" / args.locale
    out_dir.mkdir(parents=True, exist_ok=True)

    things_path = ROOT / "src" / "content" / "things.json"
    things = json.loads(things_path.read_text("utf-8")) if things_path.exists() else []
    planets_path = ROOT / "src" / "content" / "planets.json"
    planets = json.loads(planets_path.read_text("utf-8")) if planets_path.exists() else []
    phrases = collect_phrases(
        json.loads((locale_dir / "speech.json").read_text("utf-8")),
        json.loads((locale_dir / "words.json").read_text("utf-8")),
        json.loads((locale_dir / "sentences.json").read_text("utf-8")),
        things=things, planets=planets,
    )
    # texts.json: what to SHOW on screen (proper spelling). spoken.json: what the voice was given.
    words_data = json.loads((locale_dir / "words.json").read_text("utf-8"))
    sentences_data = json.loads((locale_dir / "sentences.json").read_text("utf-8"))
    speech_data = json.loads((locale_dir / "speech.json").read_text("utf-8"))
    shown = collect_phrases(speech_data, words_data, sentences_data, display=True, things=things, planets=planets)
    shown_json = json.dumps(shown, ensure_ascii=False, indent=1, sort_keys=True)
    (out_dir / "texts.json").write_text(shown_json, "utf-8")
    (locale_dir / "texts.json").write_text(shown_json, "utf-8")  # bundled into the app: captions never depend on a fetch
    (out_dir / "spoken.json").write_text(json.dumps(phrases, ensure_ascii=False, indent=1, sort_keys=True), "utf-8")
    if args.moods:
        moods = json.loads((locale_dir / "moods.json").read_text("utf-8"))
        counts: dict = {}
        for key in sorted(shown):
            mood = mood_for(key, shown[key], moods)
            counts[mood] = counts.get(mood, 0) + 1
            print(f"{mood:<11} {key}: {shown[key]}")
        print(", ".join(f"{m} {n}" for m, n in sorted(counts.items(), key=lambda x: -x[1])))
        return 0
    if args.texts_only:
        print(f"texts only: {len(shown)} texts written, no audio generated")
        return 0
    if not args.piper:
        print("texts written; no audio rendered (the clips come from scripts/generate_speech_eleven.py; use --piper only to render with Piper on purpose)")
        return 0
    voice_tag = f"{voice}|{TRIM}"  # re-render everything when the voice or the trimming changes
    deferred = json.loads((locale_dir / "deferred.json").read_text("utf-8")) if (locale_dir / "deferred.json").exists() else []
    manifest_path = out_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text("utf-8")) if manifest_path.exists() else {}

    audible = audible_phrases(phrases, deferred)
    jobs = [k for k in (audible if args.force else plan_jobs(audible, manifest, voice_tag)) if k.startswith(args.only)]
    for i, key in enumerate(jobs, 1):
        print(f"[{i}/{len(jobs)}] {key}: {audible[key]}", flush=True)
        synthesize(audible[key], model, out_dir / f"{key}.ogg")
        manifest[key] = digest(voice_tag, audible[key])
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True), "utf-8")

    # Drop clips whose key no longer exists.
    for stale in set(manifest) - set(audible):
        (out_dir / f"{stale}.ogg").unlink(missing_ok=True)
        del manifest[stale]
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True), "utf-8")
    print(f"done: {len(jobs)} generated, {len(audible)} with audio, {len(phrases) - len(audible)} text-only")
    return 0


if __name__ == "__main__":
    sys.exit(main())

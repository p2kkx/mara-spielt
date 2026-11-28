#!/usr/bin/env python3
"""Render the game's speech clips with ElevenLabs (the owner's cloned voice) instead of Piper.

  python3 scripts/generate_speech_eleven.py --locale de --dry-run                 count clips and characters, call nothing
  python3 scripts/generate_speech_eleven.py --locale de --mood cheerful --limit 3 render a few clips of one mood
  python3 scripts/generate_speech_eleven.py --locale de --only praise.,level.     render by key prefixes

How the clips must sound is written down in docs/voice-style.md (voice, model, tags per mood, stability). Keep both in step.
Clips are written to public/audio/<locale>/<key>.ogg as before; manifest.json stores a hash of voice settings and text, so only
new or changed clips are rendered again. The credits are limited (see the guide): the script refuses to start a render that
would use more than the remaining credits minus a reserve, and writes the manifest after every clip, so it can be stopped and restarted.
"""
import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate_speech as gs  # mood_for, digest, encode, collect_phrases, audible_phrases, TRIM

ROOT = gs.ROOT
VOICE_ID = "gRGFMbdTZtCuUASfB5Mv"  # "ihre hq", the owner's cloned voice (see docs/voice-style.md)
# A bare letter on its own ("A!" after a balloon pops) would be read with its English name; these clips are given the German letter name ("Be!", "Zeh!") instead of the shown text.
# Digits followed by a full stop are read as ordinals ("Finde die 4." -> "die vierte"), so these clips get the number written out.
# Clips that are meant to sound English (a beat style named in English): key -> language code.
ENGLISH_KEYS = {"acid.beat.minimal": "en"}
SPOKEN_KEYS = ("thing.letter.", "numask.", "numintro.", "numseek.", "numwin.", "counthint.", "gaphint.", "answerhint.")
# The vowels have no respelling in words.json (the letter itself), so they are spelled out the way they are named in German.
VOWEL_NAMES = {"A": "Ah", "E": "Eh", "I": "Ih", "O": "Oh", "U": "Uh", "Ö": "Öh", "Ü": "Üh"}
MODEL = "eleven_v3"
SPEED = 1.0
RESERVE = 500  # characters that stay unused, for the odd re-render
# mood -> (leading audio tag, stability). Every other mood is plain text at stability 0.5. Keep in step with docs/voice-style.md.
TAGS = {
    "cheerful": ("[excited, with a big smile] ", 0.0),
    "playful": ("[playfully] ", 0.5),
}
PLAIN = ("", 0.5)


def render_text(mood: str, text: str) -> tuple[str, float]:
    """The text as handed to the voice, and the stability. Cheerful lines get their exclamation marks doubled ("Super!!")."""
    tag, stability = TAGS.get(mood, PLAIN)
    if mood == "cheerful":
        text = re.sub(r"!+", "!!", text)
    return tag + text, stability


def settings_tag(stability: float) -> str:
    """Goes into the manifest hash: a change of voice, model, speed, stability or trimming renders the clip again."""
    return f"eleven:{VOICE_ID}:{MODEL}:speed{SPEED}:stab{stability}|{gs.TRIM}"


def credits() -> tuple[int, int]:
    out = subprocess.run(["elevenlabs", "user", "get", "--format", "json", "--query", "subscription.{used:character_count,limit:character_limit}"],
                         capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    return int(d["used"]), int(d["limit"])


def synthesize(text: str, stability: float, out_ogg: Path, language: str) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        mp3 = Path(tmp) / "clip.mp3"
        last = ""
        for _ in range(3):
            r = subprocess.run(
                ["elevenlabs", "text-to-speech", "convert", "--voice-id", VOICE_ID, "--model-id", MODEL, "--language-code", language,
                 "--voice-settings.stability", str(stability), "--voice-settings.speed", str(SPEED), "--text", text, "-o", str(mp3)],
                capture_output=True, text=True)
            if r.returncode == 0 and mp3.exists():
                gs.encode(mp3, out_ogg)
                return
            last = (r.stdout + r.stderr)[-300:]
        raise RuntimeError(f"ElevenLabs failed: {last}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--locale", default="de")
    ap.add_argument("--only", default="", help="comma separated key prefixes")
    ap.add_argument("--mood", default="", help="comma separated moods, e.g. cheerful,playful")
    ap.add_argument("--limit", type=int, default=0, help="render at most this many clips")
    ap.add_argument("--force", action="store_true", help="render again even if unchanged")
    ap.add_argument("--dry-run", action="store_true", help="count the characters, call nothing")
    args = ap.parse_args()

    locale_dir = ROOT / "src" / "locales" / args.locale
    out_dir = ROOT / "public" / "audio" / args.locale
    load = lambda n: json.loads((locale_dir / n).read_text("utf-8"))
    things_p, planets_p = ROOT / "src/content/things.json", ROOT / "src/content/planets.json"
    things = json.loads(things_p.read_text("utf-8")) if things_p.exists() else []
    planets = json.loads(planets_p.read_text("utf-8")) if planets_p.exists() else []
    # the text shown on screen (proper spelling, "Finde das M."), not the respelling made for Piper
    shown = gs.collect_phrases(load("speech.json"), load("words.json"), load("sentences.json"), display=True, things=things, planets=planets)
    spoken = gs.collect_phrases(load("speech.json"), load("words.json"), load("sentences.json"), display=False, things=things, planets=planets)
    for k in list(shown):
        if k.startswith(SPOKEN_KEYS) and k in spoken:
            shown[k] = spoken[k]
            letter = k.rsplit(".", 1)[1]
            if k.startswith("thing.letter.") and letter in VOWEL_NAMES:
                shown[k] = spoken[k].replace(letter, VOWEL_NAMES[letter], 1)
    moods = load("moods.json")
    deferred = load("deferred.json") if (locale_dir / "deferred.json").exists() else []
    audible = gs.audible_phrases(shown, deferred)

    manifest_p = out_dir / "manifest.json"
    manifest = json.loads(manifest_p.read_text("utf-8")) if manifest_p.exists() else {}
    prefixes = tuple(p for p in args.only.split(",") if p)
    only_moods = {m for m in args.mood.split(",") if m}

    jobs = []
    for key in sorted(audible):
        mood = gs.mood_for(key, audible[key], moods)
        if prefixes and not key.startswith(prefixes):
            continue
        if only_moods and mood not in only_moods:
            continue
        text, stability = render_text(mood, audible[key])
        lang = ENGLISH_KEYS.get(key, args.locale)
        tag = settings_tag(stability) + (f"|lang:{lang}" if key in ENGLISH_KEYS else "")
        if not args.force and manifest.get(key) == gs.digest(tag, text):
            continue
        jobs.append((key, mood, text, stability, lang, tag))
    if args.limit:
        jobs = jobs[: args.limit]

    chars = sum(len(j[2]) for j in jobs)
    by_mood: dict = {}
    for _, m, t, *_ in jobs:
        n, c = by_mood.get(m, (0, 0))
        by_mood[m] = (n + 1, c + len(t))
    print(f"{len(jobs)} clips, {chars} characters:", ", ".join(f"{m} {n} clips/{c} chars" for m, (n, c) in sorted(by_mood.items())))
    used, limit = credits()
    left = limit - used
    print(f"credits: {used} of {limit} used, {left} left, {left - chars} would remain")
    if args.dry_run or not jobs:
        return 0
    if chars > left - RESERVE:
        print(f"refusing: this needs {chars} characters, but only {left - RESERVE} are free (reserve {RESERVE}). Use --only/--mood/--limit for a smaller batch.")
        return 1

    for i, (key, mood, text, stability, lang, tag) in enumerate(jobs, 1):
        print(f"[{i}/{len(jobs)}] {key} ({mood}): {text}", flush=True)
        synthesize(text, stability, out_dir / f"{key}.ogg", lang)
        manifest[key] = gs.digest(tag, text)
        manifest_p.write_text(json.dumps(manifest, ensure_ascii=False, indent=1, sort_keys=True), "utf-8")
    used, limit = credits()
    print(f"done: {len(jobs)} clips rendered; credits now {used} of {limit}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

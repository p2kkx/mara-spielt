import hashlib

import generate_speech as g


def digest(voice, text):
    return hashlib.sha1((voice + text).encode("utf-8")).hexdigest()


WORDS = {
    "A": {"name": "A", "sound": "Aaa", "examples": [{"word": "Apfel", "image": "1"}, {"word": "Auto", "image": "2"}]},
    "M": {"name": "Emm", "sound": None, "examples": [{"word": "Maus", "image": "3"}]},
}
SENT = {
    "templates": {
        "intro": "{name} wie {word}.",
        "ask": "Finde das {name}.",
        "ask_small": "Finde das kleine {name}.",
        "seek": "Such das {name}.",
        "numask": "Finde die {name}.",
        "numintro": "Das ist die {name}.",
        "numseek": "Such die {name}.",
        "numwin": "{name}!",
        "pair": "{word}! Das passt!",
        "anlaut": "Was fängt mit {name} an?",
        "say": "{word}.",
    },
    "praise": ["Super!", "Toll!"],
    "numbers": {"0": "Null", "2": "Zwei"},
}


def test_collect_phrases_builds_whole_sentences_per_letter_and_word():
    out = g.collect_phrases({"phrase.press_any": "Drück eine Taste!"}, WORDS, SENT)
    assert out["phrase.press_any"] == "Drück eine Taste!"
    assert out["ask.M"] == "Finde das Emm."
    assert out["ask_small.M"] == "Finde das kleine Emm."
    assert out["seek.A"] == "Such das A."
    assert out["intro.Maus"] == "Emm wie Maus."


def test_each_sentence_is_its_own_clip_and_shared_sentences_exist_only_once():
    """Hint = "Nicht ganz." + "Such das X." + "Schau, es leuchtet!": only the middle one depends on the letter."""
    out = g.collect_phrases({}, WORDS, SENT)
    assert out["seek.M"] == "Such das Emm."
    assert not any(k.startswith(("hint.", "balloon.")) for k in out)
    assert not any("Nicht ganz" in v or "Huch" in v or "leuchtet" in v for v in out.values())


def test_display_text_shows_the_letter_itself_not_its_spoken_name():
    spoken = g.collect_phrases({}, WORDS, SENT)
    shown = g.collect_phrases({}, WORDS, SENT, display=True)
    assert spoken["ask.M"] == "Finde das Emm."
    assert shown["ask.M"] == "Finde das M."
    assert shown["seek.M"] == "Such das M."
    assert shown["intro.Maus"] == "M wie Maus."
    assert shown["ask.A"] == "Finde das A."


def test_praise_is_a_separate_clip_per_phrase():
    out = g.collect_phrases({}, WORDS, SENT)
    assert out["praise.1"] == "Super!"
    assert out["praise.2"] == "Toll!"
    assert not any(k.startswith("win.") for k in out)


def test_no_fragment_keys_are_produced():
    out = g.collect_phrases({}, WORDS, SENT)
    assert not any(k.startswith(("letter.", "word.")) for k in out)


def test_plan_jobs_returns_new_and_changed_keys_only():
    phrases = {"a": "eins", "b": "zwei", "c": "drei"}
    manifest = {"a": digest("v", "eins"), "b": digest("v", "ALT")}
    assert sorted(g.plan_jobs(phrases, manifest, "v")) == ["b", "c"]


def test_plan_jobs_reruns_everything_when_the_voice_changes():
    assert g.plan_jobs({"a": "eins"}, {"a": digest("old", "eins")}, "new") == ["a"]


def test_plan_jobs_returns_nothing_when_unchanged():
    assert g.plan_jobs({"a": "eins"}, {"a": digest("v", "eins")}, "v") == []


def _duration(path):
    import subprocess
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def test_trim_removes_edge_silence_but_keeps_pauses_inside_the_clip(tmp_path):
    """Two beeps (0.4-0.7 s and 1.2-1.5 s) in 1.9 s with a pause between: the pause must survive."""
    import subprocess
    wav, ogg = tmp_path / "in.wav", tmp_path / "out.ogg"
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
         "aevalsrc=if(between(t\\,0.4\\,0.7)+between(t\\,1.2\\,1.5)\\,sin(2*PI*440*t)\\,0):d=1.9:s=22050", str(wav)],
        check=True,
    )
    g.encode(wav, ogg)
    d = _duration(ogg)
    assert 0.95 < d < 1.35, d  # ~1.1 s of content; the old filter cut it to ~0.3 s


def test_deferred_prefixes_get_texts_but_no_audio():
    phrases = {"ask.A": "Finde das A.", "pair.Maus": "Maus! Das passt!", "memory.start": "Finde die Paare!", "level.memory.1": "Zwei Paare"}
    audible = g.audible_phrases(phrases, ["pair.", "memory.", "level.memory."])
    assert audible == {"ask.A": "Finde das A."}


def test_nothing_is_deferred_without_a_list():
    phrases = {"ask.A": "Finde das A.", "pair.Maus": "Maus!"}
    assert g.audible_phrases(phrases, []) == phrases


def test_numbers_get_sentences_with_the_spoken_name_and_show_the_digit_on_screen():
    spoken = g.collect_phrases({}, WORDS, SENT)
    shown = g.collect_phrases({}, WORDS, SENT, display=True)
    assert spoken["numask.2"] == "Finde die Zwei."
    assert spoken["numintro.0"] == "Das ist die Null."
    assert spoken["numseek.2"] == "Such die Zwei."
    assert spoken["numwin.2"] == "Zwei!"
    assert shown["numask.2"] == "Finde die 2."
    assert shown["numwin.0"] == "0!"


def test_initial_sound_game_gets_a_question_per_letter_and_each_word_spoken_alone():
    spoken = g.collect_phrases({}, WORDS, SENT)
    shown = g.collect_phrases({}, WORDS, SENT, display=True)
    assert spoken["anlaut.M"] == "Was fängt mit Emm an?"
    assert shown["anlaut.M"] == "Was fängt mit M an?"
    assert spoken["say.Maus"] == "Maus."
    assert shown["say.Apfel"] == "Apfel."


def test_things_for_the_guessing_game_get_a_spoken_word_each():
    things = [{"word": "Gorilla", "image": "1F98D", "kind": "animal"}, {"word": "Maus", "image": "1F42D", "kind": "animal"}]
    out = g.collect_phrases({}, WORDS, SENT, things=things)
    assert out["say.Gorilla"] == "Gorilla."
    assert out["say.Maus"] == "Maus."  # also an example word: still a single key


MOODS = {
    "moods": {"friendly": "f", "label": "l", "curious": "c", "inviting": "i", "gentle": "g"},
    "default": "friendly",
    "questionMood": "curious",
    "exclaimMood": "inviting",
    "keys": {"cards.nopair": "label"},
    "rules": [["ui.*", "label"], ["*.hint.*", "gentle"]],
}


def test_mood_exact_key_wins_over_rules_and_punctuation():
    assert g.mood_for("cards.nopair", "Nein?", MOODS) == "label"


def test_mood_first_matching_rule_then_punctuation_then_default():
    assert g.mood_for("ui.back", "Zurück!", MOODS) == "label"
    assert g.mood_for("clock.hint.hour", "Der kurze Zeiger zeigt die Stunde.", MOODS) == "gentle"
    assert g.mood_for("guess.ask", "Was ist das?", MOODS) == "curious"
    assert g.mood_for("puzzle.start", "Setz das Bild zusammen!", MOODS) == "inviting"
    assert g.mood_for("intro.Affe", "A wie Affe.", MOODS) == "friendly"
    assert g.mood_prompt("ui.back", "Zurück", MOODS) == "l"


def test_real_moods_file_is_consistent_with_the_texts():
    import json

    locale = g.ROOT / "src" / "locales" / "de"
    moods = json.loads((locale / "moods.json").read_text("utf-8"))
    texts = json.loads((locale / "texts.json").read_text("utf-8"))
    known = set(moods["moods"])
    assert {moods["default"], moods["questionMood"], moods["exclaimMood"]} <= known
    assert set(moods["keys"].values()) <= known and set(moods["keys"]) <= set(texts)
    for pattern, mood in moods["rules"]:
        assert mood in known, pattern
        assert any(g.fnmatch.fnmatchcase(k, pattern) for k in texts), f"rule {pattern} matches no text"
    used = {g.mood_for(k, v, moods) for k, v in texts.items()}
    assert known - {moods["default"]} <= used, f"unused moods: {known - used - {moods['default']}}"
    # a few spot checks
    assert g.mood_for("praise.1", texts["praise.1"], moods) == "cheerful"
    assert g.mood_for("hint.not_quite", texts["hint.not_quite"], moods) == "gentle"
    assert g.mood_for("guess.ask", texts["guess.ask"], moods) == "curious"
    assert g.mood_for("ui.back", texts["ui.back"], moods) == "label"

import hashlib

import generate_speech as g


def digest(voice, text):
    return hashlib.sha1((voice + text).encode("utf-8")).hexdigest()


WORDS = {
    "A": {"name": "A", "sound": "Aaa", "examples": [{"word": "Apfel", "image": "1"}, {"word": "Auto", "image": "2"}]},
    "M": {"name": "Em", "sound": None, "examples": [{"word": "Maus", "image": "3"}]},
}
SENT = {
    "templates": {
        "intro": "Das ist das {name}. {name} wie {word}.",
        "win": "{praise} Das ist das {name}. {name} wie {word}.",
        "ask": "Finde das {name}.",
        "ask_small": "Finde das kleine {name}.",
        "hint": "Nicht ganz. Such das {name}.",
        "balloon": "Huch! Finde das {name}.",
    },
    "praise": ["Super!", "Toll!"],
}


def test_collect_phrases_builds_whole_sentences_per_letter_and_word():
    out = g.collect_phrases({"phrase.press_any": "Drück eine Taste!"}, WORDS, SENT)
    assert out["phrase.press_any"] == "Drück eine Taste!"
    assert out["ask.M"] == "Finde das Em."
    assert out["ask_small.M"] == "Finde das kleine Em."
    assert out["hint.A"] == "Nicht ganz. Such das A."
    assert out["balloon.M"] == "Huch! Finde das Em."
    assert out["intro.Maus"] == "Das ist das Em. Em wie Maus."


def test_win_sentences_cycle_through_the_praise_list_in_example_order():
    out = g.collect_phrases({}, WORDS, SENT)
    assert out["win.Apfel"] == "Super! Das ist das A. A wie Apfel."
    assert out["win.Auto"] == "Toll! Das ist das A. A wie Auto."
    assert out["win.Maus"] == "Super! Das ist das Em. Em wie Maus."


def test_no_fragment_keys_are_produced():
    out = g.collect_phrases({}, WORDS, SENT)
    assert not any(k.startswith(("letter.", "word.", "praise.")) for k in out)


def test_plan_jobs_returns_new_and_changed_keys_only():
    phrases = {"a": "eins", "b": "zwei", "c": "drei"}
    manifest = {"a": digest("v", "eins"), "b": digest("v", "ALT")}
    assert sorted(g.plan_jobs(phrases, manifest, "v")) == ["b", "c"]


def test_plan_jobs_reruns_everything_when_the_voice_changes():
    assert g.plan_jobs({"a": "eins"}, {"a": digest("old", "eins")}, "new") == ["a"]


def test_plan_jobs_returns_nothing_when_unchanged():
    assert g.plan_jobs({"a": "eins"}, {"a": digest("v", "eins")}, "v") == []

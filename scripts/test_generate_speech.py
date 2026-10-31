import hashlib

import generate_speech as g


def digest(voice, text):
    return hashlib.sha1((voice + text).encode("utf-8")).hexdigest()


WORDS = {
    "A": {"name": "A", "sound": "Aaa", "examples": [{"word": "Apfel", "image": "1"}, {"word": "Auto", "image": "2"}]},
    "C": {"name": "Ce", "sound": None, "examples": [{"word": "Clown", "image": "3"}]},
}


def test_collect_phrases_merges_letters_words_and_speech():
    out = g.collect_phrases({"phrase.find": "Finde das"}, WORDS)
    assert out["phrase.find"] == "Finde das"
    assert out["letter.A.name"] == "A"
    assert out["letter.A.sound"] == "Aaa"
    assert out["word.Apfel"] == "Apfel"
    assert out["word.Clown"] == "Clown"


def test_collect_phrases_skips_null_sounds():
    out = g.collect_phrases({}, WORDS)
    assert "letter.C.sound" not in out
    assert out["letter.C.name"] == "Ce"


def test_plan_jobs_returns_new_and_changed_keys_only():
    phrases = {"a": "eins", "b": "zwei", "c": "drei"}
    manifest = {"a": digest("v", "eins"), "b": digest("v", "ALT")}
    assert sorted(g.plan_jobs(phrases, manifest, "v")) == ["b", "c"]


def test_plan_jobs_reruns_everything_when_the_voice_changes():
    phrases = {"a": "eins"}
    manifest = {"a": digest("old-voice", "eins")}
    assert g.plan_jobs(phrases, manifest, "new-voice") == ["a"]


def test_plan_jobs_returns_nothing_when_unchanged():
    phrases = {"a": "eins"}
    assert g.plan_jobs(phrases, {"a": digest("v", "eins")}, "v") == []

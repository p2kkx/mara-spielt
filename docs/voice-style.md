# Voice style for generated speech (ElevenLabs)

Read this before generating or regenerating any audio clip for the game. The clips must always sound like the same warm, motivating person, in every game and every language.

## The voice

- Voice: **"Meine Stimme"**, the owner's own cloned voice (category `cloned`, German), voice id `I3HbZ9w5SQCufGLawRba`. Find it again with `elevenlabs voices search --voice-type personal`.
- Second candidate: **"Ihre Stimme"**, a cloned young female German voice made by the owner, voice id `tOpH5gxZUSOJ0F9t7Txd`. Test clips with the settings below are in `tmp/eleven-samples/ihre/`; which of the two voices the game uses is not decided yet.
- Third candidate: **"ihre hq"**, a cloned young female German voice (a higher quality recording by the owner), voice id `gRGFMbdTZtCuUASfB5Mv`. Test clips with the same settings are in `tmp/eleven-samples/ihre-hq/`. The owner wants to continue with this voice for the full conversion; confirm the choice after listening before rendering everything.
- Model: **`eleven_v3`** (understands audio tags in square brackets, which steer the tone).
- Settings, always the same: `--voice-settings.stability 0.5` (the "natural" preset; v3 only knows 0, 0.5 and 1) and `--voice-settings.speed 1.0` (0.95 was used in the first test). Language `--language-code de`.
- Do not pass `--seed`: v3 rejects it (`invalid_parameters`). Clips of the same text and settings still come out very alike. If a clip is off, simply render it again.
- Log in once with `elevenlabs auth login` (OAuth in the browser); check with `elevenlabs auth status`.

## The tone

The game is for children around 4 to 6 and must feel motivating: a kind adult who is happy to play along.

- Warm, smiling, unhurried. Never loud, shrill, bossy or sarcastic.
- Praise is joyful and genuine ("Super!", "Prima!"), short and lively, never exaggerated.
- A mistake is never a failure: gentle, patient, reassuring, never disappointed ("Nicht ganz." with a smile in the voice).
- Questions are real questions with a light rise at the end and room to think.
- Tasks ("Finde das M.") are clear and calm, with a light stress on the word that matters (letter, number, colour).
- Names of things and level names are short, clear and neutral, like labels. No question or exclamation in the voice.
- Every clip is one complete piece, with no long pause at the start or end (trim as `scripts/generate_speech.py` does).

## From mood to tag (final, chosen by the owner by ear)

`src/locales/de/moods.json` gives every text key a mood (`python3 scripts/generate_speech.py --locale de --moods` lists them). Voice **"ihre hq"**, model `eleven_v3`, speed 1.0, language `de`.

| mood | tag and text | stability | used for |
|---|---|---|---|
| cheerful | `[excited, with a big smile]` + text, every final `!` doubled (`Super!!`) | 0.0 | praise, wins ("Du hast keine Karten mehr. Gewonnen!!"), "Super! Willst du es noch schwerer probieren?" |
| playful | `[playfully]` | 0.5 | small surprises ("Hier kommt ein neuer!") |
| friendly, label, curious, inviting, gentle, task, explaining, sorry, calm | **no tag**, plain text | 0.5 | everything else: sentences, questions, tasks, hints, names, levels, facts, small setbacks |

The owner compared both with and without a tag for curious, explaining and sorry and preferred **without**; gentle and task were fine without; calm was not compared, so it is plain too. Only cheerful and playful get a tag. A new mood is plain until the owner has listened to a tagged version.

Tags are not spoken. Keep them to one per clip and to these words, so the clips stay alike. A new mood needs a new row here first.

## The text

- Use the text **as shown on screen** (`public/audio/de/texts.json`), not the phonetic respelling made for Piper in `spoken.json` ("Finde das Emm." is for Piper; ElevenLabs reads "Finde das M." correctly).
- Write numbers and abbreviations the way a child would hear them if the model gets one wrong, and check it with the transcription below.

## How every clip is made from now on (the routine)

All 1 610 clips of the German game were re-recorded this way in November 2026 (voice "ihre hq", 90 000 characters of credit after the owner topped up). Do the same for every new or changed text, in every game, so that all clips sound alike:

1. **Texts.** Add or change the text in `src/locales/de/speech.json`, `sentences.json`, `words.json` and so on, and give new key families a mood in `moods.json` (`rules`). Then `python3 scripts/generate_speech.py --locale de --texts-only` rewrites `texts.json` and `spoken.json` (without `--piper` this script never renders).
2. **Look before spending.** `python3 scripts/generate_speech_eleven.py --locale de --dry-run` lists how many clips and characters would be rendered (only new or changed ones, by the hash in `manifest.json`) and the credits left. Use `--mood`, `--only <prefixes>` or `--limit` to render a group.
3. **Render.** The same command without `--dry-run`. Tags, stability and exclamation marks follow the table above automatically (cheerful = `[excited, with a big smile]`, stability 0.0, `!!`; playful = `[playfully]`; everything else plain). It refuses to run if the credits would run out and it can be started again after an interruption. Run long jobs detached (`nohup setsid ... > tmp/<name>.log &`), about 2 clips per second.
4. **Check.** Take a handful of clips (a cheerful one, a plain one, a new family), convert (`ffmpeg -i x.ogg x.mp3`) and transcribe them with `elevenlabs speech-to-text convert --file x.mp3 --model-id scribe_v1 --language-code de --query text`: the text must match and no tag may be spoken. The transcription writes "10 Uhr" for "zehn Uhr", that is fine. Judge the sound with the owner for a new kind of clip: render one sample first, ask, then the rest.
5. **Test and commit.** `npx vitest run src/content/speechCoverage.test.ts`, then commit `public/audio/<locale>` including `manifest.json`.
6. **Never** run `generate_speech.py --piper` for the game: it would overwrite the owner's voice with Piper. A new mood or a changed voice setting must first be added to the table above and to `TAGS` in `scripts/generate_speech_eleven.py`; changing the voice id, model, speed or stability renders everything again, so check the credits first.

Credits: `elevenlabs user get --query subscription` (the tier was raised from 40 000 to 90 000 characters per month on 2026-11-27; the monthly reset is on the 27th). The whole German game is about 43 000 characters with the tags.

## Render and check

```sh
elevenlabs text-to-speech convert --voice-id I3HbZ9w5SQCufGLawRba --model-id eleven_v3 \
  --language-code de --voice-settings.stability 0.5 --voice-settings.speed 1.0 \
  --text "[happy] Super!" -o praise.1.mp3
```

Check a batch by transcribing it, which also shows if a tag was read aloud or a word was mispronounced:

```sh
elevenlabs speech-to-text convert --file praise.1.mp3 --model-id scribe_v1 --language-code de --query text
```

The game plays Opus/Ogg files named `<key>.ogg` in `public/audio/<locale>/`; convert the mp3 with ffmpeg and the same silence trim as `scripts/generate_speech.py`. The manifest there stores a hash of voice and text, so keep it in step when the voice changes.

## Cost and budget

Account (checked 2026-11-27): ElevenLabs tier **Starter**, **40 000 characters per month** (resets on the 27th), 1 246 used by the tests so far. `elevenlabs user get --query subscription` shows the current numbers.

The whole game needs 1 610 clips with **35 737 characters** of shown text, plus the audio tags (about 10 characters each on praise clips). That fits **once**, with only about 2 500 characters of reserve. So: settle voice, tags and tempo with the owner on the small samples first, render everything in one pass, and do not re-render clips casually. Check the remaining credits before and after a batch. Render in groups (praise, level names, tasks, hints ...) and let the owner listen to one clip per group before the rest of the group.


Every character costs ElevenLabs credits, and `public/audio/de` has about 1600 clips. Always render a small sample first, listen to it, and ask the owner before rendering everything. Only changed clips need a new render.

Samples of the first test (8 clips) are in `tmp/eleven-samples/` (not committed).

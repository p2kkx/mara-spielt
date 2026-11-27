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

## From mood to tag

`src/locales/de/moods.json` already gives every text key a mood (`python3 scripts/generate_speech.py --locale de --moods` lists them). The prompt of each mood stays the reference. For ElevenLabs the mood becomes a leading audio tag, followed by a space and the text:

| mood | tag | used for |
|---|---|---|
| friendly (default) | none (was `[warmly]`, too husky) | explanations, sentences |
| label | none | titles, level names, category names, single words |
| curious | `[curious]` | questions |
| inviting | `[encouraging]` | "Male das Bild an!", "Los geht's!" |
| cheerful | `[excited, with a big smile]`, stability 0.0, text with `!!` (chosen by the owner over `[happy]`) | praise ("Super!" chosen by the owner with stability 0.5; "Perfekt!" with stability 0.0), "Super! Willst du es noch schwerer probieren?" |
| gentle | `[gently]` (not yet listened to again) | hints, mistakes |
| playful | `[playfully]` | small surprises |
| explaining | `[calmly]` | facts (planets, months) |
| calm | `[calmly]` | winding down |
| task | none | "Finde das M." (chosen by the owner) |
| sorry | `[lightly]` | small setbacks, with a shrug |

**Listening tests (owner):**

1. The tags `[cheerful]`, `[warmly]` and `[gently]` made the first clips sound too husky and sultry, not like a bright, friendly voice for children. Avoid breathy or intimate tags (`warmly`, `softly`, `whispers`, `sultry`).
2. Second round (speed 1.0): for tasks ("Finde das M.") **no tag** sounds best; for praise **`[happy]`** sounds best ("Super!"). `[bright and clear]` and no tag were worse for praise. "Perfekt!" liked none of the three variants (no tag, `[happy]`, `[bright and clear]`); of the five further variants (`praise.12.D` to `H` in `tmp/eleven-samples/v2/`) the owner chose **H: `[happy] Perfekt!` with stability 0.0** (the "creative" preset: livelier, more varied). So praise can come out better with stability 0.0 than with 0.5; check this for the other praise clips before assuming it holds for all of them.
3. Third round (voice "ihre hq", speed 1.0): the owner likes the recordings, and **the "fun" versions are better than the plain ones**: praise as `[excited, with a big smile]` with **stability 0.0** and **two exclamation marks** ("Super!!", "Perfekt!!"). Use this for all praise clips and other cheerful ones ("Super! Willst du es noch schwerer probieren?" also as fun, to be checked); tasks and labels stay without a tag at stability 0.5.
4. So the table below is provisional for everything except those two: tasks and labels use no tag, praise uses `[happy]`. The other moods have not been listened to yet. Use speed 1.0 for new renders (the first test used 0.95).

Tags are not spoken. Keep them to one per clip and to these words, so the clips stay alike. A new mood needs a new row here first.

## The text

- Use the text **as shown on screen** (`public/audio/de/texts.json`), not the phonetic respelling made for Piper in `spoken.json` ("Finde das Emm." is for Piper; ElevenLabs reads "Finde das M." correctly).
- Write numbers and abbreviations the way a child would hear them if the model gets one wrong, and check it with the transcription below.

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

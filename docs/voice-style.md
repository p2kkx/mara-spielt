# Voice style for generated speech (ElevenLabs)

Read this before generating or regenerating any audio clip for the game. The clips must always sound like the same warm, motivating person, in every game and every language.

## The voice

- Voice: **"Meine Stimme"**, the owner's own cloned voice (category `cloned`, German), voice id `I3HbZ9w5SQCufGLawRba`. Find it again with `elevenlabs voices search --voice-type personal`.
- Model: **`eleven_v3`** (understands audio tags in square brackets, which steer the tone).
- Settings, always the same: `--voice-settings.stability 0.5` (the "natural" preset; v3 only knows 0, 0.5 and 1) and `--voice-settings.speed 0.95` (a touch slower for children of 4 to 6). Language `--language-code de`.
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
| friendly (default) | `[warmly]` | explanations, sentences |
| label | none | titles, level names, category names, single words |
| curious | `[curious]` | questions |
| inviting | `[encouraging]` | "Male das Bild an!", "Los geht's!" |
| cheerful | `[cheerful]` | praise, "Super! Willst du es noch schwerer probieren?" |
| gentle | `[gently]` | hints, mistakes |
| playful | `[playfully]` | small surprises |
| explaining | `[calmly]` | facts (planets, months) |
| calm | `[calmly]` | winding down |
| task | `[warmly]` | "Finde das M." |
| sorry | `[lightly]` | small setbacks, with a shrug |

**First listening test (owner):** the tags `[cheerful]`, `[warmly]` and `[gently]` made the first clips sound too husky and sultry, not like a bright, friendly voice for children. Variants without a tag, with `[happy]` and with `[bright and clear]` (speed 1.0) are in `tmp/eleven-samples/v2/`; the table above is provisional until the owner has chosen. Avoid breathy or intimate tags (`warmly`, `softly`, `whispers`, `sultry`).

Tags are not spoken. Keep them to one per clip and to these words, so the clips stay alike. A new mood needs a new row here first.

## The text

- Use the text **as shown on screen** (`public/audio/de/texts.json`), not the phonetic respelling made for Piper in `spoken.json` ("Finde das Emm." is for Piper; ElevenLabs reads "Finde das M." correctly).
- Write numbers and abbreviations the way a child would hear them if the model gets one wrong, and check it with the transcription below.

## Render and check

```sh
elevenlabs text-to-speech convert --voice-id I3HbZ9w5SQCufGLawRba --model-id eleven_v3 \
  --language-code de --voice-settings.stability 0.5 --voice-settings.speed 0.95 \
  --text "[cheerful] Super!" -o praise.1.mp3
```

Check a batch by transcribing it, which also shows if a tag was read aloud or a word was mispronounced:

```sh
elevenlabs speech-to-text convert --file praise.1.mp3 --model-id scribe_v1 --language-code de --query text
```

The game plays Opus/Ogg files named `<key>.ogg` in `public/audio/<locale>/`; convert the mp3 with ffmpeg and the same silence trim as `scripts/generate_speech.py`. The manifest there stores a hash of voice and text, so keep it in step when the voice changes.

## Cost

Every character costs ElevenLabs credits, and `public/audio/de` has about 1600 clips. Always render a small sample first, listen to it, and ask the owner before rendering everything. Only changed clips need a new render.

Samples of the first test (8 clips) are in `tmp/eleven-samples/` (not committed).

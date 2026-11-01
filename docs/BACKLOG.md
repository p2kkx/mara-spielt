# Backlog

Ideas and open work that is not scheduled yet. Newest first within a section.

## Ideas

- **Dark mode.** A dark colour scheme next to the pink and Elsa-blue themes (parent setting, maybe follow the system setting). Keep high contrast for the big letters, tiles and captions.

## Open decisions (waiting for the owner)

- Audio: the current Piper clips are accepted for now. At the end, all clips are re-rendered with another model (`scripts/generate_speech.py`). Then also decide on the isolated vowel sounds ("Aaah", "Iiih", M as "Hmmmm" worked; consonants did not).
- Whether to render audio for the new games (Memory, Puzzle, Ausmalen). Their texts exist and show as captions; `src/locales/de/deferred.json` keeps them silent.

## Planned games (see the design spec, section 6)

- Ausmalen: done (fill with gap closing, brush level, 8 categories). Missing: a Bagger picture (OpenMoji has none), a gallery of finished pictures.
- Zahlen-Jagd: done (4 levels, texts only). Ballon-Platzen, Anlaut-Spiel: open
- Bügelperlen, Prickeln, Bagger-Weg, Schatten-Spiel
- **Dinge raten.** A picture is shown, e.g. a proboscis monkey (Nasenaffe). Below it are three fields. Hovering over a field reads its word aloud ("Auto", "Nasenaffe", "Gorilla"); the child clicks the field they think is right. Needs many pictures with names, including rarer animals and objects, and distractors of similar and different kinds across the difficulty levels.

## Planned features

- Sticker album and gallery of finished pictures.
- On-screen keyboard layout as a parent setting, defaulting to the most common layout per language (data is already in `content/keyboard-layouts/`).
- More languages (texts, words and clips per locale).

## Before publishing

- Impressum and Datenschutzerklärung page (a public German site needs them).
- Plan 1, task 12: whole-branch review, push to GitHub, enable GitHub Pages, playtest.
- Review the OpenMoji licence (CC BY-SA 4.0) for the credits screen and derived colouring pages.

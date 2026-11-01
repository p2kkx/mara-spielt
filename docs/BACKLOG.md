# Backlog

Ideas and open work that is not scheduled yet. Newest first within a section.

## Ideas

- **Dark mode.** A dark colour scheme next to the pink and Elsa-blue themes (parent setting, maybe follow the system setting). Keep high contrast for the big letters, tiles and captions.

## Open decisions (waiting for the owner)

- Audio: the current Piper clips are accepted for now. At the end, all clips are re-rendered with another model (`scripts/generate_speech.py`). Then also decide on the isolated vowel sounds ("Aaah", "Iiih", M as "Hmmmm" worked; consonants did not).
- Whether to render audio for the new games (Memory, Puzzle, Ausmalen). Their texts exist and show as captions; `src/locales/de/deferred.json` keeps them silent.

## Planned games (see the design spec, section 6)

- Ausmalen: done (fill with gap closing, brush level, 8 categories). Missing: a Bagger picture (OpenMoji has none), a gallery of finished pictures.
- Zahlen-Jagd, Ballon-Platzen and Anlaut-Spiel: done (texts only)
- Schatten-Spiel and Traktor-Weg (arrow keys): done (texts only). A Bagger picture would need artwork beyond OpenMoji. Prickeln: done (6 motifs, 2 levels, texts only). Bügelperlen: done (3 levels, ironing animation, texts only)
- Dinge raten: done (3 levels, 113 things with kinds in `src/content/things.json`; texts only). More rare animals would need pictures beyond OpenMoji (no Nasenaffe there; Gorilla and Orang-Utan exist).

## Planned features

- Sticker album and gallery of finished pictures.
- On-screen keyboard layout as a parent setting, defaulting to the most common layout per language (data is already in `content/keyboard-layouts/`).
- More languages (texts, words and clips per locale).

## Before publishing

- Impressum and Datenschutzerklärung page (a public German site needs them).
- Plan 1, task 12: whole-branch review, push to GitHub, enable GitHub Pages, playtest.
- Review the OpenMoji licence (CC BY-SA 4.0) for the credits screen and derived colouring pages.

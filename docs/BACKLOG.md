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

## Review findings, deferred (minor, from the whole-branch review)

Fixed already: no Web Audio no longer blocks the start button or hangs speech; mashing the colouring check button; Tab+Enter leaving a game.

- Pricking level 2: dots are 48 logical px (spec asks for >= 64 px click targets). Either the owner confirms the exception, or add a transparent 64 px hit area.
- Tests: the "no scrollbars" e2e cannot fail (the stage viewport is fixed and hidden). Add one e2e that walks every game and level and checks target sizes (>= 64 logical px) and that everything lies inside the stage.
- Saves that fail validation are replaced by an empty save on the next update. Keep the raw string under a backup key first.
- Import validation is shallow (`games` entries, `state`); the colouring `png` should only accept `data:image/png`; the beads board is only checked by row count.
- Importing while saving is declined says "Daten importiert." although nothing will be kept: add a hint.
- Captions load `texts.json` at runtime; if that fetch fails once, the session has no captions (matters for games without audio). Bundle the texts at build time.
- A failed clip load is cached as missing for the whole session: cache only successes.
- Colouring allocates about 8 MB per fill and runs `toDataURL` on every save: use a bounding box, reuse buffers, `willReadFrequently`.
- Drag games (puzzle, shadow): a second pointer takes over the drag. Ignore `pointerdown` while a drag is running.
- Small code issues: dead `slice` branch in `Balloons.svelte` (inside a `< MAX` check), a hint-glow timer can cancel a newer glow, a wrong comment in `letter-hunt/logic.ts` (Ctrl+letter counts), beads free mode gives a star every 3.2 s for the same board.
- Not judged by the reviewer: two-line captions over game content (needs screenshots), Ogg/Opus decoding in Safari/Firefox, SVG-to-canvas tainting outside Chromium, whether a 3 s hold is a strong enough parent gate.

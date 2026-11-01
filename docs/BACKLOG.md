# Backlog

Ideas and open work that is not scheduled yet. Newest first within a section.

## Ideas

- **Multiplayer** (taking turns, maybe two profiles on one screen).
- **Seasons game** (Jahreszeiten): sort pictures into spring, summer, autumn, winter.
- **Weekdays game** (Wochentage): order the days, "what comes after Tuesday?".
- **Compass directions game** (Himmelsrichtungen): north, east, south, west.
- **Score scale and badges.** Visualise the star count as a scale and award badges for milestones.
- **Mobile friendly.** Touch-first layout, small screens, no keyboard (letter hunt needs the on-screen keyboard to be the main input).
- **Feedback form** for parents (needs a place to send it to; the site has no backend).

- **Dark mode.** A dark colour scheme next to the pink and Elsa-blue themes (parent setting, maybe follow the system setting). Keep high contrast for the big letters, tiles and captions.

## Open decisions (waiting for the owner)

- Audio: the current Piper clips are accepted for now. At the end, all clips are re-rendered with another model (`scripts/generate_speech.py`). Then also decide on the isolated vowel sounds ("Aaah", "Iiih", M as "Hmmmm" worked; consonants did not).
- Whether to render audio for the new games (Memory, Puzzle, Ausmalen). Their texts exist and show as captions; `src/locales/de/deferred.json` keeps them silent.

## Planned games (see the design spec, section 6)

- Links/Rechts, Maus (Tasten und Rad), Uhr, Kalender: done (audio rendered with the current Piper voice). Umlauts are missing from the bead and pricking letters.
- Ausmalen: done (fill with gap closing, brush level, 8 categories). Missing: a Bagger picture (OpenMoji has none), a gallery of finished pictures.
- Zahlen-Jagd, Ballon-Platzen and Anlaut-Spiel: done (texts only)
- Schatten-Spiel and Traktor-Weg (arrow keys): done (texts only). A Bagger picture would need artwork beyond OpenMoji. Prickeln: done (6 motifs, 2 levels, texts only). Bügelperlen: done (3 levels, ironing animation, texts only)
- Dinge raten: done (3 levels, 113 things with kinds in `src/content/things.json`; texts only). More rare animals would need pictures beyond OpenMoji (no Nasenaffe there; Gorilla and Orang-Utan exist).

## Planned features

- Simple maths and number games: Zählen (counting, more or less, number line, ordering): done. Rechnen (adding and subtracting with pictures, number bonds to 10, groups): done.

- Simple card games (to be decided which): for example Schwarzer Peter, Mau-Mau light, Snap (matching cards), Memory variants with number or letter cards. Own card artwork only.

- Sorting game (Sortieren): done.
- Stacking and lining-up game: stack blocks into a tower, line things up in a row or in order (small to big, patterns).
- Classic games, child-friendly remakes: for example Hexagon (the falling-and-fitting hexagon puzzle) and Kyodai-style Mahjong (match free tiles). Own implementations and own artwork only, no copied assets or names.

- Sound game (melody maker): draw a melody on a grid or as a line, it plays back and loops; pick an instrument, change the speed. Synthesised in Web Audio, no clips needed.
- Note reading game: the notes on the stave (treble clef first), name or find the note, then play a short tune by tapping the notes in order.

- Months game (the 12 months of the year): learn the names and the order, e.g. put the months in order, find the month before/after, which month has my birthday, seasons as a bonus link to the seasons game.
- Geography games (Länder-Spiele): German federal states (Bundesländer), cities in Germany, Europe (countries, capitals), the world (continents, countries), a turnable globe, seas and oceans, big cities of the world. Ideas: find it on the map, drag it into place, puzzle a map from its pieces, simple facts spoken per place. Needs open-licensed map outlines (e.g. Natural Earth, public domain) drawn as own SVG.
- Solar system game ("unser Sonnensystem"): the sun and the planets in order, name the planet, sort by size or distance, simple facts spoken per planet. Needs artwork beyond OpenMoji for the planets (OpenMoji has only the Earth globes, ringed planet and sun).

- Sticker album and gallery of finished pictures.
- On-screen keyboard layout as a parent setting, defaulting to the most common layout per language (data is already in `content/keyboard-layouts/`).
- More languages (texts, words and clips per locale).

- Older clips that bake "Schau, es leuchtet!" into a longer sentence (if any remain) should be split into the sentence plus `hint.glow` at the next audio re-render.

## Backlog games progress

- Phase 1 done: shared drag helper and number pad, Zählen, Rechnen, Sortieren; puzzle and shadow use the drag helper (second pointer ignored). Bauen und Reihen: see its entry below once done.

## Before publishing

- Impressum and Datenschutzerklärung page (a public German site needs them).
- Plan 1, task 12: whole-branch review, push to GitHub, enable GitHub Pages, playtest.
- Review the OpenMoji licence (CC BY-SA 4.0) for the credits screen and derived colouring pages.

## Review findings, deferred (minor, from the whole-branch review)

Fixed already (also: pricking level 2 dots are now 64 px, a sweep e2e checks all games and levels for >= 64 px targets, and the stage test can really fail): no Web Audio no longer blocks the start button or hangs speech; mashing the colouring check button; Tab+Enter leaving a game; saves with reactive proxies; backup of an unreadable save; stricter import validation (progress entries, colouring PNG); a warning when importing while saving is off; failed clips are retried; caption texts are bundled into the app instead of fetched.
Still open from the review: the beads board shape is only checked by row count on load; Safari support for Ogg/Opus (needs a second audio format) was not tested.

- Colouring allocates about 8 MB per fill and runs `toDataURL` on every save: use a bounding box, reuse buffers, `willReadFrequently`.
- Small code issues: dead `slice` branch in `Balloons.svelte` (inside a `< MAX` check), a hint-glow timer can cancel a newer glow, a wrong comment in `letter-hunt/logic.ts` (Ctrl+letter counts), beads free mode gives a star every 3.2 s for the same board.
- Not judged by the reviewer: two-line captions over game content (needs screenshots), Ogg/Opus decoding in Safari/Firefox, SVG-to-canvas tainting outside Chromium, whether a 3 s hold is a strong enough parent gate.

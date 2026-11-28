# mara-spielt

Simple games and learning activities for children around 4 years old. German UI and speech; static site, no accounts, no tracking. Everything that is read aloud is also shown on screen.

## Games

| Game | What it trains |
|---|---|
| Buchstaben-Jagd (5 levels) | letters, keyboard |
| Zahlen (7 levels: discover, find, count to 5 and to 9 on the keyboard; then 6 or 9 by tapping: two cards, find all of one kind, tilted balls; a wrong tap lights the circle and a rhyme says where it belongs) | numbers 0 to 9, counting, telling 6 and 9 apart |
| Anfangslaut (3 levels) | first sound of a word |
| Dinge raten (3 levels) | words, hover to hear them |
| Ballons (3 levels) | mouse, letters and digits |
| Ausmalen (4 levels: easy, medium, hard, very hard; a paint bucket and three brush sizes) | mouse; fill and brush, 8 categories |
| Memory (6 levels: pictures, letter and picture, big and small letter) | memory, letters |
| Puzzle (7 levels: 4 to 12 rectangular pieces, 24/48/96 with puzzle shapes; the picture hides behind a ?) | dragging; identical pieces are interchangeable |
| Schatten (3 levels) | shapes, dragging |
| Traktor-Weg (2 levels: a small and a big maze) | arrow keys |
| Schlange (2 levels: one step per key press, or creeping by itself and getting faster very slowly; it never ends by itself, a star every five apples, the creeping one ends only when it bites itself) | arrow keys |
| Prickeln (4 levels; shapes, letters, digits and clock times) | precise clicking |
| Bügelperlen (6 levels, boards 8x8 to 20x20; pictures, letters, digits, clocks; patterns from `src/content/beads/*.irb` (format: `docs/irb-format.md`) join Große Vorlage and Großes Brett, with a board as big as the pattern and the pattern's own colours) | precise clicking, copying a pattern |
| Links und Rechts (3 levels) | left and right, arrow keys |
| Maus-Spiel (4 levels) | left and right mouse button, mouse wheel (long track, two notches per step) |
| Uhr (4 levels, last one 1..24 h with a "Das ist 7 Uhr abends" tip; dial shows 13..24 inside) | reading the clock; drag the hands or turn them with the arrow keys |
| Kalender (3 levels, one merged game: day numbers, today/yesterday/tomorrow, "2. Dienstag im Monat", before/after, weekday of a date; hover reads the weekday) | numbers, today, weekdays |
| Zählen (5 levels: count to 5 and 10, more or less, number line with scattered answer tiles, order number cards by dragging) | counting, numbers, dragging |
| Rechnen (5 levels: add and take away with animated pictures up to 5 and 10, number bonds to 10 on a ten-frame, groups as multiplication; the sum is shown as digits and spoken) | maths, numbers |
| Sortieren (5 levels: colours, big and small, kinds, number of dots, two rules; drag into labelled boxes) | sorting, dragging |
| Bauen und Reihen (4 levels: tower, stacking rings, line up by size, continue colour patterns) | stacking, dragging |
| Monate (5 levels: discover the year wheel, find a month, before and after, put months in the wheel, sort months into seasons; the current month is marked, `?today=` fixes the date) | months, seasons |
| Sonnensystem (4 levels: discover the eight planets with facts from `src/content/planets.json`, find a planet, put planets on their orbits, biggest/smallest and order by size; planets are own SVG, not to scale) | planets, order, size |
| Melodie-Maler (3 levels: tap a 16 x 8 note grid, draw a line of notes, replay a public-domain tune; three synthesised instruments, speed, hold-to-clear; the last melody is kept) | music, free play |
| Noten (5 levels: discover notes on a treble clef stave with a coloured 8-key piano, find a coloured note, find a black note, play a tune note by note, and a silent race: hit the shown note as fast as you can, a stopwatch and a record per tune; the keys C D E F G A H play too) | music, letters, keyboard |
| Karten (2 levels against a friendly fox: Schnapp with a bell (space bar works), colour and number cards (the playable cards glow only from the third mistake); the fox is slow and plays plainly) | cards, reaction, turn taking |
| Steine-Paare (3 levels: one layer, two layers, a pyramid; tap two free tiles with the same picture; layouts are always solvable, a hint button shows a pair, stuck boards shuffle themselves) | matching, looking closely |
| Waben-Regen (3 levels: very slow with 3 colours, slow with 4, a bit faster with 5; arrow keys, buttons or a tap move and turn a falling column of 3 hexes, 3 equal colours in any hex line pop, a star per 10 hexes; no game over, a full field sinks away) | colours, arrow keys, free play |

Home screen: at most 5×3 game tiles per page, arrows turn the page. Win screens use twelve different animations (some silly: a hopping frog, a tumbling dog, a duck parade, dancing animals, a googly-eyed jelly star, leaping fish) and 18 praise lines.

## Requirements

Docker and git. Nothing else is installed on the host; all tooling runs in a container via `./dev`.

## Commands

```sh
./dev npm ci                  # install dependencies (once)
./dev serve                   # dev server → http://localhost:5173/mara-spielt/
./dev npm test                # unit tests
./dev npm run check           # type check
./dev npm run e2e             # end-to-end tests (Playwright, Chromium)
./dev npm run build           # static build into dist/
./dev python3 -m pytest scripts   # tests of the content scripts
./dev python3 scripts/generate_speech.py --locale de --moods   # speaking style per clip (src/locales/de/moods.json)
```

Handy URLs while developing (add after `#`): `#/check-sounds` reviews all speech clips with J/N keys and prints a report; `#/check-sounds?only=ask.,hint.` reviews only some. Games accept `?seed=1` (repeatable randomness) in the query string, before the `#`. More: `?motif=letter-S` (pricking), `?today=2026-11-01` (calendar), `?hintMs=1500` (puzzle tip delay), `?celebration=jelly` (force one win animation: burst, rain, balloons, rings, pop, rocket, hop, tumble, ducks, dance, jelly, splash), and for the play timer `?timerSec=`, `warnSec=`, `graceSec=`, `freeGraceSec=`, `settleSec=`.

## Content gallery (local only)

`./dev serve`, then open http://localhost:5173/mara-spielt/gallery.html. It shows all pictures of Ausmalen, Puzzle, Bügelperlen and Prickeln, each game on its own tab. Per picture you can switch it on or off (off pictures are not offered in the game; if everything is off, the game uses all of them), delete added ones, and add new ones (file picker or drag and drop). Letters, digits and clocks stay always on and are not shown.

- On/off state: `src/content/gallery.json` (lists of switched-off ids, committed).
- Built-in colouring pages are PNG (or SVG) files in `src/content/coloring-pages/<level>/<category>/` (levels `1-easy`, `2-medium`, `3-hard`, `4-very_hard`; categories as in `src/content/coloring.json`; black lines on white, at most ~1500 px). A category without a page in a level is not shown; the folders of the empty categories hold a `.gitkeep`.
- Added pictures are plain files in committed folders: `src/content/coloring-own/` (SVG or PNG, black lines on white or transparent; shown as the category "Meine Bilder"), `src/content/puzzle/` (jpg, png, webp; `?picture=own/<file>` opens one), `src/content/beads/` (`.irb`, checked before saving).
- Adding new Prickeln shapes is not supported yet; shapes can only be switched on or off.
- The page and its write API (`/__gallery/...`) exist only on the dev server (`apply: 'serve'` in `vite.config.ts`, code in `src/dev/`); `vite build` contains neither. Writes are accepted only from this machine (loopback; inside the container also the Docker bridge) and only for `localhost` host names.

## Colours

The parent area sets the colour (pink or blue) and dark colours: Hell, Dunkel, or Wie das Gerät (follows the device's dark setting). In the dark look only the background turns dark; cards, tiles and captions stay light. Use `var(--card)` (not `#fff`) for new card surfaces and `var(--on-bg)` for text drawn straight on the stage.

## Usage numbers and feedback

Both are off unless the site is built with an address for them (nothing is sent and the parent area shows nothing):

```sh
VITE_STATS_URL=https://<code>.goatcounter.com/count \
VITE_FEEDBACK_URL=https://formspree.io/f/<id> \
./dev npm run build
```

- `VITE_STATS_URL`: a cookieless counter (GoatCounter's `count` API). Each opened game level is counted as a page view `/game/<id>/<level>`, each finished round as an event `done/<id>/<level>`. Nothing else is sent (no profile name, no stars, no cookie, no stored id); the counter estimates distinct visitors per day on its side. Parents can switch it off, and a browser's Do Not Track switches it off. Mention it in the Datenschutzerklärung.
- `VITE_FEEDBACK_URL`: a form service that takes a JSON POST (`{ message, locale, version }`). With only `VITE_FEEDBACK_EMAIL` set, the feedback opens as an e-mail instead.
- `tests/e2e/extras.spec.ts` checks both; run it once with the two variables set (see the file).

## Play timer

Parents set a play time in the parent area (off by default). The child is warned 3 minutes before the end (hourglass and a spoken hint). Then the running game may be finished: it ends after the next completed round, at most 3 minutes later; free play without rounds (`isFree` in the `GameModule`, e.g. free bead designs) ends after 1 minute. Then a pause screen appears that only a parent can end by holding the lock for 3 seconds; that starts the whole time again. The remaining time is shown small in the bottom-left corner. When the time is up the lock stays, also after a reload and for every player, until a parent unlocks it (or the set pause is over).

## Parent area

On the home screen, hold the lock for 3 seconds. In the player menu, hold a player for 3 seconds: this opens the same parent area, where players can be renamed and deleted.

## Debug mode

Create a player named `Debug` (any capitalisation) to switch on debug mode. That player also sees the games that are not tested or not finished: mark such a game with `unfinished: true` in its `GameModule` (`src/games/types.ts`). Everyone else only sees the finished games, on the home screen and in random play.

## Adding a game

1. Create `src/games/<id>/` with `logic.ts` (pure, unit-tested), the Svelte component and `index.ts` exporting a `GameModule` (see `src/games/types.ts`).
2. Add it to `src/games/registry.ts`. The home screen builds itself from that list.
3. Speak only through `api.speak([...keys])`; the text is shown as a caption automatically. Add the texts to `src/locales/de/speech.json` or `sentences.json`.
4. Write the e2e test first (`tests/e2e/<id>.spec.ts`), including a check that everything lies inside the 1600×1000 stage at two window sizes.

## Speech and audio

- Every spoken output is one pre-rendered clip per **sentence** (never joined fragments). The clips are recorded offline with ElevenLabs in the owner's own cloned voice: `python3 scripts/generate_speech_eleven.py --locale de` (dry run first: `--dry-run`). How the clips must sound and the whole routine are in `docs/voice-style.md`. `scripts/generate_speech.py` only writes the texts (`texts.json`, `spoken.json`); it renders with Piper only with `--piper`, which the game does not use any more.
- Sentence templates live in `src/locales/de/sentences.json`; `deferred.json` lists key prefixes that have texts (shown as captions) but no audio yet (currently empty: every text has a clip). `generate_speech.py --texts-only` refreshes the texts.
- Only one voice sounds at a time (one speaker for the whole page). There is no browser speech fallback.
- Pictures: `./dev python3 -I scripts/fetch_images.py --locale de` downloads the OpenMoji files that the content needs.

## Docs

- Design: `docs/superpowers/specs/2026-10-31-mara-spielt-design.md`
- Plans: `docs/superpowers/plans/`
- Open ideas and decisions: `docs/BACKLOG.md`

## Licence

- **Code:** [GNU Affero General Public License v3.0 or later](LICENSE). You may use, change, fork and share it, also commercially, but a changed version has to stay open under the same licence (the AGPL adds that this also holds when a changed version is offered as a service over a network).
- **Media** (icons, colouring pages, voice clips and the like that were made for the game): [CC BY-NC 4.0](LICENSE-MEDIA.md): sharing and adapting is welcome with credit, commercial use is not allowed.
- The parts below keep their own licences.

A wish, not a licence term: the game is made for small children, so please do not put advertising or tracking into a version of it. (A copyleft licence cannot forbid that, and a promise to keep to it would be a further restriction that the licence does not allow.)

## Content and licences

- Pictures and icons: OpenMoji (CC BY-SA 4.0), see `public/images/ATTRIBUTION.md`. The colouring pages in `src/content/coloring-pages` (and the Prickeln outline pictures) are not OpenMoji: they were generated with an AI image tool (see `docs/coloring-style.md`); check the terms of that tool for the licence.
- Speech: the owner's own voice, cloned and rendered with ElevenLabs (the owner's account and terms apply). The first version of the game used Piper TTS with the `de_DE-thorsten-medium` voice; those clips are replaced.
- Font: Fredoka (SIL OFL). The treble clef is an outline from the font Noto Music (SIL OFL 1.1).
- The icons in `public/images/icons`, the colouring pages and the other pictures that were generated for the game are the owner's work (made with an AI image tool) and are under CC BY-NC 4.0, see [LICENSE-MEDIA.md](LICENSE-MEDIA.md). The OpenMoji pictures that are still in use keep CC BY-SA 4.0, which applies to them and to what is made from them (the bead templates).

- Bead templates for the 12, 16 and 20 boards are pixelated OpenMoji pictures (`scripts/bead_templates.mjs`, output `src/games/beads/templates.generated.json`), same licence (CC BY-SA 4.0).

# Backlog games — Design

Status: approved for implementation (Claude's call, owner delegated decisions) · Date: 2026-11-01

Covers the "Planned features" games added to `docs/BACKLOG.md` on 2026-11-01: maths, card games, sorting, stacking and lining up, classic remakes, melody maker, note reading, months and solar system. Seasons, weekdays and compass (in "Ideas") are **not** part of this spec.

Everything in the main spec (`2026-10-31-mara-spielt-design.md`) still applies. Read sections 1, 2, 5a, 6 and 8 before starting.

## 1. Rules for every new game

- **Module shape:** `src/games/<id>/` with `index.ts` (GameModule), `logic.ts` (pure, no DOM, unit-tested with Vitest), `<Name>.svelte`, `logic.test.ts`. Register in `src/games/registry.ts`. Use `src/games/calendar/` as the model: it shows `api.success()`, `Celebration`, `NextLevelOffer`, the `alive` guard, the `busy` flag, `hintSpeech`/`winSpeech` and `praiseKey`.
- **Stage:** 1600×1000, top band y < 130 is reserved for caption and back button. Click targets ≥ 64 px (the sweep e2e checks this for every level, so new levels must pass it).
- **No reading needed:** every task is spoken; every tile/button that names something speaks on hover via `use:speakOn`. Level picker icons are OpenMoji hex codes (fetch new ones with `./dev python3 -I scripts/fetch_images.py --locale de`).
- **Mistakes:** `api.jingle('gentle')`, a spoken hint that names the right answer, and a glow on the right target. Never deduct, never "game over", never a countdown.
- **Success:** `api.success()` once per finished round, `Celebration`, `praiseKey(rng)`, then the next round or the `NextLevelOffer`.
- **Randomness:** only `api.rng` (so `?seed=N` makes rounds reproducible in tests). Avoid repeating the previous round.
- **Speech:** add every new line to `src/locales/de/speech.json` (fixed lines) or as a template in `sentences.json` (generated families, e.g. per number or per month), extend `collect_phrases` in `scripts/generate_speech.py` if a new template family is needed, then render clips with `./dev python3 scripts/generate_speech.py --locale de` (Piper, ~7 min per 120 clips; run it once per game, at the end of the game's work). `src/content/speechCoverage.test.ts` must stay green. The caption shows proper spelling; a phonetic respelling for the voice is allowed.
- **Letters shown as letters**, numbers as digits, never their spoken names in captions.
- **Free-play levels** (no rounds) set `isFree` in the module so the parent play timer can stop them.
- **Drag games:** use one shared drag helper (section 2.1), never ad-hoc pointer code.
- **Artwork:** OpenMoji where it exists; otherwise own SVG drawn in code (simple shapes, gradients). No copied assets, no trademarked names (no "Tetris", "Mahjong", "Kyodai", "Hexagon", "Uno", "Schwarzer Peter").
- **Tests per game:** `logic.test.ts` (rules, every level × seeds 1..50 never throws, no impossible rounds), and `tests/e2e/<id>.spec.ts` (start caption shows, a correct answer gives a star, a wrong answer gives no star and shows the glow, leaving mid-round causes no console error, everything inside the stage at 1280×720 and 1920×1080).
- **Done per game:** `./dev sh -c "npm test && npm run check && npm run e2e"` green, audio rendered, README table row added, BACKLOG entry moved to "done", one commit `feat(<id>): …`. Never push.

## 2. Shared pieces (build once, first time they are needed)

### 2.1 `src/games/shared/drag.ts`
A Svelte action `use:draggable={{ id, onDrop }}` plus `dropZone` registration. Pointer capture on `pointerdown`; **ignores a second pointer while a drag runs** (fixes the open review finding for puzzle and shadow, so switch those two over at the end of phase 1); converts client coordinates to stage coordinates via the stage scale; on drop reports the zone under the piece centre or `null` (piece flies back with a short animation). Unit-test the pure geometry (`zoneAt(point, zones)`), e2e covers the rest.

### 2.2 `src/games/shared/NumberPad.svelte`
Big tiles 0–10 (or a given subset) that speak their number on hover; digit keys 0–9 also answer (10 only by tile). Used by Zählen and Rechnen.

### 2.3 `src/games/shared/music.ts`
Web Audio note player on the shared context (`core/audio/context.ts`): `playNote(midi, { instrument, at, dur })`, instruments `bell` (sine + fast decay), `flute` (triangle + soft attack), `xylophone` (square through low-pass, very short). `NOTE_COLORS`: one fixed colour per pitch class (C red, D orange, E yellow, F green, G turquoise, A blue, H purple), shared by the melody maker and note reading so the colours mean the same thing in both. German note names: C D E F G A **H**.

## 3. The games

Order below is also the build order (value first, risk last).

### 3.1 Zählen (`counting`) — numbers 0–10
Icon `1F9EE` (abacus). Answer with `NumberPad` or digit keys.

| Level | Task |
|---|---|
| 1 Zählen bis 5 | 1–5 objects (one OpenMoji thing, scattered, not overlapping): "Wie viele Äpfel sind das?" Tapping an object counts it aloud ("eins", "zwei" …) and marks it, as a counting aid. |
| 2 Zählen bis 10 | Same with 1–10, objects in a loose ten-frame layout at first, random later. |
| 3 Mehr oder weniger | Two groups side by side: "Wo sind mehr?" / "Wo sind weniger?". Tap a group. Equal groups never happen. Hint: pair the objects up with lines and show the leftovers. |
| 4 Zahlenstrahl | Number line 0–10 with one gap: "Welche Zahl fehlt?" Later two gaps (asked one after the other). |
| 5 Ordnen | 3–5 number cards in random order; drag them into a row from small to big (uses `drag.ts`). A wrong slot sends the card back and glows the right slot. |

### 3.2 Rechnen (`maths`) — small sums with pictures
Icon `2795`. Always with pictures; the digits are shown under the pictures as the sum ("2 + 1 = ?").

| Level | Task |
|---|---|
| 1 Dazu bis 5 | 2 apples in the basket, 1 more rolls in: "Wie viele sind es jetzt?" Sums ≤ 5. |
| 2 Weg bis 5 | 4 birds, 1 flies away (animated): "Wie viele sind noch da?" Results ≥ 0. |
| 3 Plus und minus bis 10 | Mixed, ≤ 10, pictures still shown. |
| 4 Zehner-Freunde | Ten-frame with n dots filled: "Wie viele fehlen bis zehn?" (number bonds to 10). Tapping empty cells fills them as an aid. |
| 5 Gruppen | 2–3 plates with 2–3 cookies each: "Wie viele Kekse sind es zusammen?" (multiplication as groups, product ≤ 9). Caption shows "3 × 2". |

Logic: `makeTask(level, rng, previous)` returns `{ kind, a, b, op, answer, picture }`; tests assert all answers are 0..10 and pictures never exceed 10 per group.

### 3.3 Sortieren (`sorting`)
Icon `1F4E6`. Drag things into 2–3 labelled boxes (the box label is a picture, spoken on hover). A round has 6–9 things; a star when all are sorted.

| Level | Rule |
|---|---|
| 1 Farben | Coloured balls (own SVG circles), 2 boxes (red, blue), then 3. |
| 2 Groß und klein | The same OpenMoji picture at two sizes; boxes "groß" and "klein". |
| 3 Arten | `things.json` kinds: animal, food, vehicle (box icons: a cat, an apple, a car). Only things whose kind is unambiguous. |
| 4 Anzahl | Cards with 1–3 dots into boxes labelled 1, 2, 3. |
| 5 Zwei Regeln | Coloured shapes (circle, square, triangle in red/blue): one box "rote Kreise", the rest into "alles andere". Rule spoken and shown as a picture on the box. |

Wrong box: the thing flies back, the right box glows, the hint names the rule ("Der Ball ist blau. Er gehört in die blaue Kiste.").

### 3.4 Bauen und Reihen (`stacking`)
Icon `1F9F1`.

| Level | Task |
|---|---|
| 1 Turm | Drag 3–5 blocks onto a base; any order, the tower grows; a star when all are stacked. Pure motor practice. |
| 2 Ringe | Stacking rings: biggest at the bottom. A ring that does not fit (bigger than the one below) slides back gently. 3, then 5 rings. |
| 3 Klein nach groß | Line up 3–5 things (same picture, different sizes) from small to big in slots. |
| 4 Muster weiter | A row of coloured blocks with a pattern (AB, then AAB, ABC); continue the next 2 blocks from a choice of colours. |

### 3.5 Monate (`months`)
Icon `1F4C6`. A year wheel: 12 segments, each coloured by season with a small season picture (snowflake, blossom, sun, leaf). Hover speaks the month.

| Level | Task |
|---|---|
| 1 Entdecken | Tap a month → "Der Mai. Im Mai ist Frühling." The current month (device clock, `?today=` for tests, reuse `parseToday` from calendar) is marked: "Jetzt ist November." Free play (`isFree`). |
| 2 Finden | "Tippe auf den Juli." |
| 3 Davor und danach | "Welcher Monat kommt nach dem Mai?" / "… vor dem März?" (December → January wraps, say "nach dem Dezember kommt wieder der Januar" as a hint). |
| 4 Ordnen | The wheel with 3, later 6, empty segments; drag the month cards into place. |
| 5 Jahreszeiten | Drag months into four season boxes (meteorological seasons: Dec–Feb winter …). |

Birthday month: **not now** (profiles have no birthday; adding one needs a parent setting). Noted in the backlog.

### 3.6 Sonnensystem (`planets`)
Icon `1FA90` (ringed planet). Planets are own SVG (radial gradients, Jupiter bands, Saturn ring, Earth with simple continents), drawn not to scale but with the right size order. The sun is the OpenMoji sun. Eight planets, no Pluto.

| Level | Task |
|---|---|
| 1 Entdecken | Tap a planet → name + one short fact (two facts per planet, alternating; e.g. "Der Mars ist rot. Er ist voller Staub und Steine." / "Auf dem Jupiter gibt es einen riesigen Sturm."). Facts must be correct and simple; keep them in `src/content/planets.json`. Free play. |
| 2 Finden | "Wo ist der Saturn?" (3 choices, then all 8). |
| 3 Reihenfolge | Drag the planets onto their orbits from the sun outwards (first 4 inner, then all 8). |
| 4 Groß und klein | "Tippe auf den größten Planeten" / order 4 planets by size. |

Credits: no third-party artwork beyond the OpenMoji sun.

### 3.7 Melodie-Maler (`melody`) — free play
Icon `1F3B5`. A grid of 16 steps × 8 rows (C major from C4 to C5; row colours from `NOTE_COLORS`). Tap a cell to set/clear a note (one note per column, so it is always a melody). A big play button starts a loop with a moving playhead; buttons: instrument (3 pictures: bell `1F514`, flute `1FA88`, xylophone — own icon or `1F3B9`), speed (snail `1F40C` / rabbit `1F407`), clear (with a 1 s hold so it is not hit by accident).

| Level | Mode |
|---|---|
| 1 Tippen | Tap cells. |
| 2 Malen | Drag across the grid to draw a line; the line becomes notes. |
| 3 Nachspielen | A short known tune (public domain: "Alle meine Entchen", "Hänschen klein", "Kuckuck") appears as faint cells; fill them in, then it plays. This level has rounds and gives stars; levels 1–2 are free (`isFree`), and give one star per first loop of a melody with ≥ 4 notes, at most once per minute. |

The last melody is kept with `api.saveState`.

### 3.8 Noten (`notes`)
Icon `1F3BC`. Treble clef stave (own SVG), notes C4–C5, then up to G5 in level 4. An 8-key on-screen piano under the stave in `NOTE_COLORS`; the computer keys C D E F G A H also play the notes (keyboard practice).

| Level | Task |
|---|---|
| 1 Entdecken | Tap a note or a piano key → the note sounds, the name shows, the other one lights up. Free play. |
| 2 Finden mit Farben | Notes are coloured. "Spiel das G." (a note appears on the stave; press its key). |
| 3 Finden | Black notes. |
| 4 Lied spielen | A tune (same public-domain list as 3.7) as a row of notes; the next note glows; play it note by note. Wrong key: soft hint, the right key glows. A star per finished tune. |

### 3.9 Karten (`cards`) — card games against a friendly animal
Icon `1F0CF`. Own card faces (OpenMoji pictures, digits and coloured backs), opponent is an animal (fox `1F98A`) with speech lines ("Du bist dran!"). The opponent plays plainly (no cheating, no taunting); a short pause before its moves. Turns are always shown by a glowing hand.

| Level | Game |
|---|---|
| 1 Schnapp | Cards are turned one by one onto two piles; when the two top cards show the same picture, tap the bell (or press space) before the fox does (the fox waits 2.5 s, so the child usually wins). A missed pair is fine. Round ends after 20 cards. |
| 2 Paare ziehen | Pairs game with one odd card (the "Pechvogel"): draw a card from the fox's fanned hand, pairs are laid down automatically with a spoken match. Whoever keeps the Pechvogel just laughs, no loss sound; both players get a star at the end (the child's star is the real one). |
| 3 Farben und Zahlen | Mau-Mau light: cards 1–5 in 4 colours, play a card that matches colour or number, otherwise draw. No special cards. Playable cards of the child glow on level start (hint), first player with no cards wins; if the fox wins it says "Nochmal?" and the child still gets the round star. |

Logic: pure state machines per game (`snap.ts`, `pairs.ts`, `colors.ts` under `src/games/cards/`) with exhaustive tests (deck sizes, a full simulated game always ends, the fox only makes legal moves).

### 3.10 Steine-Paare (`tiles`) — tile matching of free tiles
Icon: an own tile icon or `1F3B4` (flower playing card). Tiles with OpenMoji pictures stacked in small layers. A tile is **free** if nothing lies on it and its left or right side is open. Tap two free tiles with the same picture to remove them.

| Level | Layout |
|---|---|
| 1 | 12 tiles, one layer. |
| 2 | 24 tiles, two layers. |
| 3 | 36 tiles, three layers (pyramid). |

Child-friendly: free tiles are slightly raised; a hint button glows one free pair. **No dead ends:** layouts are generated solvable (build by placing pairs in reverse removal order), and if no free pair exists anyway, the remaining tiles shuffle themselves with an animation. Tests: every generated layout for seeds 1..200 is solvable by a greedy solver.

### 3.11 Waben-Regen (`hexfall`) — falling hexagon pieces
Icon `2B22` (black hexagon) or own. A field of hexagon cells; a piece of 3 coloured hexes in a column falls slowly. Arrow left/right move it, arrow up (or space) rotates the colours, arrow down drops faster. 3 or more same-coloured hexes in a line (any of the three hex directions) disappear with a pop, pieces above fall. Also playable with the mouse: tap left/right half to move, tap the piece to rotate.

| Level | Speed and colours |
|---|---|
| 1 | Very slow, 3 colours, 7 columns. |
| 2 | Slow, 4 colours. |
| 3 | A bit faster, 5 colours. |

**No game over:** when a column reaches the top, the field gently sinks away (the bottom half clears with an animation) and play continues. A star per 10 cleared hexes. `isFree`. The logic is a pure grid simulation (`step`, `move`, `rotate`, `clearMatches`) with tests for line detection in all three directions and chain reactions.

## 4. Phases and handoff

1. **Phase 1:** shared `drag.ts` and `NumberPad`, Zählen, Rechnen, Sortieren, Bauen und Reihen; switch puzzle and shadow to `drag.ts`.
2. **Phase 2:** Monate, Sonnensystem.
3. **Phase 3:** `music.ts`, Melodie-Maler, Noten.
4. **Phase 4:** Karten, Steine-Paare, Waben-Regen.

Each game is its own commit; each phase ends with a full test run and a short note in `docs/BACKLOG.md`. Decisions the implementer makes alone are logged as `Ruling:` lines at the end of this spec (section 5).

## 5. Rulings log

- Seasons, weekdays and compass stay in "Ideas"; Monate level 5 covers seasons partly.
- Birthday month is deferred (needs a profile field).
- Ruling: owner rule (2026-11-01): clips may be split at sentence boundaries, never inside a sentence. "Schau, es leuchtet!" is always the separate clip `hint.glow`, chained as a second key; new hint templates are one sentence each. Main spec 5a updated.
- Ruling: Step 0 calendar e2e failure: the glow target pulses (scale animation), so Playwright never saw it as stable; the code is right, the test now clicks with `force`.
- Ruling: `npm run check` was red before this work (Snake.svelte used `snake`/`dir` before their declaration; `node` types missing for speechCoverage.test.ts). Fixed both.
- Ruling: generic speech families added to `generate_speech.py`: `sentences.json` `numtemplates` (a template expanded for numbers 0..10, key `<family>.<n>`, voice gets the lower-case number word) and `lists` (`{template, items}` giving keys `<family>.<key>`). "10": "Zehn" added to `numbers`.
- Ruling: tests check speech keys with `src/games/shared/testKeys.ts` (`hasText`) against the generated `texts.json`.
- Ruling: Zählen level 1 pad shows 1..5, other levels 0..10. Counting aloud reuses `numwin.N` ("Eins!").
- Ruling (owner): Zählen level 4 answer tiles are scattered in 2D below the number line (random positions from `api.rng`, slight rotation, >= 120 px tiles, no overlap), as the right number plus 3 distractors (plus one more per extra gap). Digit keys still answer. Other `NumberPad` uses give nothing away by position: counting levels 1-2 (objects scattered), Rechnen levels (pictures; ten-frame cells show the count to be worked out, not a position), so they keep the ordered pad.
- Ruling: `npm run e2e` is load-sensitive on this 4-core box (calendar, coloring and stage checks time out occasionally when run with 2 workers while Docker is busy); each passes alone and the full run was green when nothing else ran.
- Ruling: Rechnen speaks the picture sentence (`maths.add` ...) and then the sum as its own clip `sumask.<a>.<plus|minus|mal>.<b>` (number words for the voice, digits in the caption). Number bonds (level 4) have no sum clip.
- Ruling: Rechnen sub levels allow results 0 (everything flew away); level 1 pad is 1..5, level 2 pad 0..5.
- Ruling (owner): a round change fades the whole old scene out and fades the new one in (`{#key}` wrapper with fade, 250 ms out, 300 ms delayed in); nothing is carried over between rounds. Applied to Zählen, Rechnen and Sortieren. Within a round the story animation (rolling in, flying away) stays.
- Ruling: Bauen und Reihen level 2 accepts only the largest remaining ring (a smaller ring placed first would make the round impossible); any other ring slides back with a hint and the right ring glows.
- Ruling: Bauen und Reihen level 4 offers all four colours as choices (colour hover reuses `sortbox.<colour>`).
- Ruling: `drag.ts` `onDrop` also reports the drag delta, so free-position drag games (puzzle) can keep the piece where it was dropped.
- Ruling: Monate segments show a small season picture, the month number and the name (name for adults); month cards in levels 4 and 5 are white so the colour does not give the answer away, and level 5 hides the wheel. Level 4 and 5 use meteorological seasons. Level 1 is free (`isFree`) and never gives a star. The season sort uses 6 random months per round (at least two seasons).
- Ruling: Sonnensystem planet texts (`planets.name|find|say|fact.<id>`) are generated from `src/content/planets.json` by `generate_speech.py` (new `planets` argument of `collect_phrases`); the sun's lines live in `speech.json`. Planet sizes in px (Jupiter 180 down to Mercury 64) keep the true size order and every planet >= 64 px. Saturn's ring makes its button wider. Level 3 starts with the 4 inner planets (first 2 rounds), then all 8; level 2 shows 3 planets for 3 rounds, then all 8. Placed planets in level 3 are drawn at 75 % so neighbouring orbits do not overlap.
- Ruling: facts used: Mercury smallest and nearest the sun; Venus very hot and cloud-covered; Earth blue because of its water; Mars red with dust and stones and two small moons; Jupiter largest with a giant storm; Saturn with rings of ice and stones; Uranus blue-green, cold, lying on its side; Neptune blue, far away, strong storms.
- Ruling: Melodie-Maler uses its own pointer handling on the grid (draw/tap on a single grid element), not `drag.ts`: it is not a drop game, but it too ignores a second pointer while one is down.
- Ruling: the tune "Kuckuck" is replaced by "Freude, schöner Götterfunken" (Beethoven, public domain, pitches known for certain). Tunes: Alle meine Entchen (first two lines, 11 notes), Hänschen klein (13 notes), Freude (15 notes), all in C major within C4..C5.
- Ruling: `music.ts` respects the mute setting through `musicState.muted`, which `state.svelte.ts` keeps in sync. Test parameters: `?stepMs=` (base step length, default 320 ms) and `?starMs=` (minimum gap between free-play stars, default 60000).
- Ruling: Melodie-Maler speed buttons toggle: snail 1.7x slower, rabbit 0.6x faster, pressing the active one returns to normal. Level 3 shows no play/speed/clear buttons (the tune plays by itself when completed).
- Ruling: Noten answers by note name: the piano has two C keys and the typed keyboard one, so either C key (or the letter C) answers a C; a typed letter plays in the octave of the asked note. The treble clef is an own SVG path.
- Ruling: Noten level 4 tunes stay within C4..C5 (the three public-domain tunes need nothing higher), so the stave never needs the G5 range the spec mentions; the notes are coloured in levels 2 and 4 and black in level 3. Level 1 is free (`isFree`).
- Ruling: Karten state machines live in `snap.ts`, `pairs.ts`, `colors.ts` (pure, tested with 100-200 simulated games each); the UI is `Snap.svelte`, `Pairs.svelte`, `Colors.svelte` behind `Cards.svelte`. Test parameters: `?snapMs=` (pause between Snap cards, default 2200), `?foxMs=` (the fox's wait: 2500 ms in Snap, thinking pause 1300 ms in the other two).
- Ruling: in Snap the two piles alternate, so the two tops are always consecutive cards; a deck has 3 to 8 equal neighbours and never three equal cards in a row. A bell press without a pair is harmless (a friendly word, no penalty, nothing counted). The fox always snaps after 2.5 s if the child did not; a missed pair costs nothing. The round star comes after the 20th card regardless of the score.
- Ruling: Pechvogel is a bird picture (OpenMoji 1F426) with a plain card back, not a named character. A deal that leaves a player without cards or fewer than four cards in play is dealt again. The odd card never pairs, so a game always ends with all five pairs laid and one card left; both players get a star on screen, the child's is the real one.
- Ruling: colour and number cards: after drawing, the turn passes (a drawn card is not played at once); the child may draw only when no card fits (otherwise the playable cards glow); when the stock is empty the discard pile below the top is shuffled back; a game is stopped after 150 turns in favour of the player with fewer cards (never reached in 200 simulated games). Playable cards glow at the start of the game and after every mistaken tap. The fox wins sometimes, says "Nochmal?" and the child still gets the star.
- Ruling: Waben-Regen field is 7 columns x 8 rows of flat-topped hexes (92 px tall), odd columns half a cell lower; it starts at y = 200 so a two-line caption never covers the top row. Lines are checked vertically and along both diagonals. A piece is never three equal colours. When a piece locks above the top or a hex sits in the top row, the lower half of the field clears and the rest settles ("Hui, das Feld rutscht nach unten!"). Each colour carries a white mark (circle, triangle, square, diamond, star) so colours can be told apart without colour vision. Mouse: a tap left or right of the piece's column moves it one column, a tap on its column turns the colours; four big buttons do the same. The NextLevelOffer pauses the fall. Test parameters: `?fallMs=` (row step; levels 1400/1100/800 ms), `?colors=`, `?goal=` (hexes per star, default 10).

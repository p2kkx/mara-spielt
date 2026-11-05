# Plan 2: Memory, Puzzle, Ausmalen — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user chose inline execution). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Add the games Memory, Puzzle and Ausmalen to mara-spielt, each with levels, stars and captions, without rendering any new audio.

**Architecture:** Each game is a self-registering `GameModule` under `src/games/<id>/` with a pure `logic.ts` (unit-tested) and Svelte UI. Shared UI (next-level offer) lives in `src/games/shared/`. Speech keys for new games get **texts only** (`speech.json` / `sentences.json`, then `generate_speech.py --texts-only`); clips are rendered in one pass after the user approves the existing audio.

**Tech Stack:** as Plan 1 (Svelte 5, TypeScript, Vitest, Playwright, Docker via `./dev`).

**Spec:** `docs/superpowers/specs/2026-10-31-mara-spielt-design.md` (sections 6 to 8)

## Global Constraints

- Everything from Plan 1 applies: German UI and speech, English code, no punishment for mistakes, one voice at a time, all speech through `api.speak` (captions are automatic), proper spelling on screen.
- **No new audio files.** New spoken lines exist as texts only until the user approves the audio. A missing clip is silent and the caption still shows (`console.warn` is expected in the browser console).
- Games fill the 1600×1000 stage; the top band (y < 130) is reserved for the caption and the back button. Click targets are at least 64 px.
- Level counts: Memory 5, Puzzle 4, Ausmalen 2. A star per finished round (Memory, Puzzle) or per finished picture (Ausmalen).

## Review Focus

1. **Fast double clicks on cards:** a third card flipped while two non-matching cards are still face up. Expected: ignored. → Task 2 logic test.
2. **Clicking an already open or matched card:** must not count as a second flip. → Task 2 logic test.
3. **Leaving a game mid-round:** pending timers must not run after the game is destroyed. → Task 3 (`alive` guard), covered by e2e navigating back right after a mismatch.
4. **Too few example words:** letters with a single example word (C, Q, X, Y, Ä, Ö, Ü). Expected: deck building never picks the same picture twice and never throws. → Task 2 logic test.
5. **Tiny or huge windows:** cards must stay inside the stage. → Task 3 e2e at 1280×720 and 1920×1080 (all cards inside the stage bounds).

---

### Task 1: Texts for Memory (no audio)

**Files:** Modify `src/locales/de/speech.json`, `src/locales/de/sentences.json`, `scripts/generate_speech.py` (`collect_phrases`), `scripts/test_generate_speech.py`; regenerate `public/audio/de/texts.json` and `spoken.json` with `--texts-only`.

**Produces:** keys `game.memory.title` ("Memory"), `level.memory.1` … `level.memory.5`, `memory.start` ("Finde die Paare!"), `pair.<Word>` per example word ("{word}! Das passt!").

- [ ] **Step 1:** Add a test: `collect_phrases` returns `pair.Maus == "Maus! Das passt!"` for the sample data (template `pair` in `SENT`).
- [ ] **Step 2:** Run `./dev sh -c "cd scripts && python3 -m pytest -q"`. Expected: FAIL (KeyError `pair`).
- [ ] **Step 3:** Add the `pair` template to `sentences.json`, produce `pair.<word>` in `collect_phrases`, add the phrase texts to `speech.json`.
- [ ] **Step 4:** Run pytest (PASS), then `./dev python3 scripts/generate_speech.py --locale de --texts-only`. Expected: "texts only" and **no** new `.ogg`.
- [ ] **Step 5:** Commit `feat(memory): texts for memory (no audio yet)`.

### Task 2: Memory logic

**Files:** Create `src/games/memory/logic.ts`, `logic.test.ts`.

**Produces:**
```ts
type Mode = 'picture' | 'letter'
interface LevelSpec { cols: number; rows: number; mode: Mode }
interface Card { id: number; pairId: number; kind: 'picture' | 'letter'; image?: string; letter?: string; word: string }
interface GameState { deck: Card[]; up: number[]; matched: number[]; locked: boolean }
const LEVELS: LevelSpec[]        // 2x2, 2x3, 4x4, 4x6 pictures; 4x3 letter-picture
buildDeck(level: number, rng: () => number): Card[]
newGame(deck: Card[]): GameState
flip(s: GameState, index: number): { state: GameState; result: 'ignored' | 'first' | 'match' | 'mismatch'; pairId?: number }
hideMismatch(s: GameState): GameState
isComplete(s: GameState): boolean
```

- [ ] **Step 1:** Write tests: deck has `cols*rows` cards; every `pairId` appears exactly twice; letter mode has one letter card and one picture card per pair with distinct letters; picture mode never uses the same image for two pairs; building a deck for every level with seeds 1..50 never throws. Flip rules: flipping the same card twice is `ignored`; a matched card is `ignored`; a third flip while a mismatch is pending is `ignored`; matching two flips returns `match` with the pairId and marks both matched; `hideMismatch` clears `up` and unlocks; `isComplete` is true only when all cards are matched.
- [ ] **Step 2:** Run `./dev npm test -- memory`. Expected: FAIL.
- [ ] **Step 3:** Implement in `logic.ts` (pick example words from `getLetter`, shuffle with the given rng, one example per letter so pictures differ).
- [ ] **Step 4:** Run tests (PASS). Commit `feat(memory): deck building and flip rules`.

### Task 3: Memory UI + shared offer

**Files:** Create `src/games/memory/Memory.svelte`, `index.ts`; create `src/games/shared/NextLevelOffer.svelte`; modify `src/games/registry.ts`, `src/games/letter-hunt/LetterHunt.svelte` (use the shared offer), `scripts/fetch_images.py` (icons `1F0CF`, `1F423`, `1F425`, `1F414`), `tests/e2e/memory.spec.ts`.

**Consumes:** Task 2 API, `GameApi` (`speak`, `success`, `jingle`, `rng`, `goLevel`).

- Cards are buttons in a CSS grid sized to fit under the caption band; flip with a CSS rotate. Match: `jingle('pop')`, speak `pair.<Word>` (picture mode) or `intro.<Word>` (letter mode; this clip already exists). Mismatch: `jingle('gentle')`, flip back after 1200 ms. Complete: `api.success()`, speak `praise.N`, then a new board (or the next-level offer).
- Card attributes for tests: `data-testid="card-<i>"`, `data-pair`, `data-state="down|up|matched"`.

- [ ] **Step 1:** Write `memory.spec.ts`: level 1 (`?seed=1`) has 4 cards; clicking a card and its partner marks both `matched`; clicking two non-partners flips both back to `down` within 2 s with no stars; finishing a board adds one star; a caption containing "Paare" shows at the start; leaving right after a mismatch causes no console error; all cards lie inside the stage bounds at 1280×720 and 1920×1080.
- [ ] **Step 2:** Run `./dev npm run e2e -- memory`. Expected: FAIL.
- [ ] **Step 3:** Implement the components, register `memory` in `registry.ts`, add icons with `./dev python3 -I scripts/fetch_images.py --locale de`.
- [ ] **Step 4:** Run `./dev sh -c "npm test && npm run check && npm run e2e"`. Expected: all green.
- [ ] **Step 5:** Commit `feat(memory): memory game with five levels`.

### Task 4: Puzzle (outline, details when starting)

Levels 4, 6, 9, 12 pieces; drag and drop with snapping; level 1 shows a ghost image. Logic in `src/games/puzzle/logic.ts` (grid, snapping distance, completion) with unit tests first; UI uses pointer events (drag), pictures from the example-word images (large SVGs). Texts only: `game.puzzle.title`, `level.puzzle.N`, `puzzle.start`.

### Task 5: Ausmalen (outline, details when starting)

Level 1: click fills an area (flood fill on a canvas); level 2: free brush. Categories from the spec; line art needs open-licensed SVG outlines (hand-made simple outlines first). State is saved per profile via `api.saveState`. Texts only: `game.coloring.title`, `level.coloring.N`, `coloring.start`.

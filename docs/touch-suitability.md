# Touch suitability review

Read-only analysis of which games and screens work with a finger only (tablet or phone: no keyboard,
no wheel, no right click, no hover). Everything below was checked in the code unless marked **(guess)**.
Nothing was run on a real device; all sizes are computed from the code.

## How the app models input

- `GameModule.input(level)` returns `'keyboard' | 'pointer' | 'both'` (`src/games/types.ts:44-48`). It is only used for
  a spoken hint: `GameHost.svelte:73-77` + `wrongInput.ts:10-13` say "use the keyboard" when a keyless tap hits a
  `keyboard` game, and "use the mouse" when a letter/arrow key is pressed in a `pointer` game. It does **not** hide or
  block anything. `'pointer'` really means "mouse or touch" for most games; the mouse game is the exception.
- Stage is a fixed 1600x1000 box scaled to fit the window (`core/scaling/fit.ts`, `Stage.svelte`). Scale examples:
  iPad 1024x768 landscape = 0.64; iPad Pro 12.9" = 0.85; phone 844x390 = 0.39. 48 CSS px is therefore about
  **75 stage px at 0.64** and **123 stage px at 0.39**. Phone portrait (scale about 0.2) is unusable for every game.

## Summary

| Game | Verdict | Main problem |
|---|---|---|
| mouse | unsuitable | Levels 2-4 need right click, both buttons, wheel (`Mouse.svelte:46,29,115`) |
| letter-hunt | unsuitable | Keyboard only; the on-screen keyboard is decoration (`OnScreenKeyboard.svelte:11`) |
| numbers (levels 1-4) | unsuitable | Digit keys only; `NumberRow` keys are `aria-hidden` divs. Levels 5-7 work |
| beads | works with fixes | Pegs 40-50 stage px on levels 4-6; hover-driven preview |
| puzzle | works with fixes | Levels 5-7 pieces 75x50 down to 50x50 stage px |
| pricking | works with fixes | Levels 2-4 dots 64 px wide, touching-close; sticky `:hover` |
| coloring | works with fixes | Second finger corrupts a stroke; brush/category buttons 64-88 px |
| anlaut, guess | works with fixes | Hover-to-hear options has no touch equivalent |
| clock | works | Hand grab 92 px; keys are optional |
| counting | works | Levels 1,2,4 `both` have an on-screen pad |
| notes (all levels) | works | Keys optional; small `.hit` targets in level 1 |
| snake, dig, hexfall | works | On-screen pads exist (120-140 px); keys are optional |
| cards (snap, colours) | works | Space is optional; bell and cards are large |
| leftright, memory, tiles, calendar, balloons, melody, maths, months, planets, shadow, sorting, stacking | works | Only minor items below |

Not game-specific, but affects all: no `touch-action`/`overscroll`/`user-select` baseline, no orientation or fullscreen
handling on phones, and no touch coverage in e2e (see "Shared and app-level issues").

## Per game

### mouse (`src/games/mouse/`)
- **blocker** Target uses `onmousedown` and `buttonOf(e.button)` (`Mouse.svelte:46,115`). On touch the browser only
  emits compatibility mouse events with `button 0`, so only the left-button level 1 can be solved; level 2 (right),
  3 (both) and 4 (wheel, `window` `wheel` listener at `Mouse.svelte:29,63-67`) are impossible. Context menu is blocked
  (`Mouse.svelte:92,116`), so there is no escape hatch either.
- Fix idea: hide the game (or levels 2-4) on touch devices, or teach the concept with taps on the drawn mouse buttons
  and a swipe for the wheel. It is a game about the physical mouse, so hiding is the honest option.

### letter-hunt (`src/games/letter-hunt/`)
- **blocker** Input is only `keydown` on `window` (`LetterHunt.svelte:103-116`); `index.ts:15` declares `'keyboard'`.
  `OnScreenKeyboard.svelte:11-20` renders keys as `<div aria-hidden>` with no handlers, so they look tappable but are not.
  There is no focused input, so no soft keyboard appears either.
- **minor** Every tap in this game triggers the spoken "use the keyboard" hint (`wrongInput.ts:11`).
- Fix idea: make `OnScreenKeyboard` real buttons that emit the same key events; keys are 96x84 stage px (62x54 CSS at 0.64), fine.

### numbers (`src/games/numbers/`)
- **blocker (levels 1-4)** Only `onKey` digit handling (`Numbers.svelte:87,105`); `NumberRow.svelte:6-15` is a decorative
  `aria-hidden` row of divs. `index.ts:17` marks levels <= 4 `keyboard`. Levels 5-7 (`SixNine.svelte`, 190x230 cards) work.
- Fix idea: reuse `shared/NumberPad.svelte` (real buttons) in place of `NumberRow`. Keys there are 120x110 stage px, ok.

### beads (`src/games/beads/`)
- **major** Peg size is `floor(800 / size)` (`Beads.svelte:21`): levels 4-6 use 16-20 columns, i.e. 50 and 40 stage px,
  about 32 and 26 CSS px at 0.64. Placing precisely is hard with a fingertip, and a finger hides the peg.
- **major** The preview highlight ("here" ring and the red `wrongHere` ring) is driven by `pointerenter/leave`
  (`Beads.svelte:44-54,149-150,170`). On touch the pointer leaves on lift, so the hint disappears before the child can
  look at it (levels 2, 4, 5 with `hint: 'preview'`). The ring works only for mouse or keyboard focus.
- **minor** Level 1 (8x8, 100 px) and 3 (12x12, 66 px) are fine. Swatches up to 72 px (`Beads.svelte:25`), smaller when
  an imported pattern brings more than 24 colours (4 columns): risky with 62 colours.
- **minor** Tapping a peg has no drag-to-paint, so filling a 20x20 board is 400 taps. Not a bug; a usability limit.
- Fix idea: keep the preview ring after the tap for ~1.5 s (or set `hover` on `pointerdown` and clear on a timer); allow
  drag-painting; offer a bigger board area on phones.

### puzzle (`src/games/puzzle/`)
- **major** Board is 600x600 stage px (`logic.ts:18`). Piece sizes: 4-12 pieces fine; level 5 (24) 150x100; level 6 (48)
  100x75; level 7 (96) 75x50 stage px = 48x32 CSS px at 0.64, 29x20 at 0.39. Pieces are also drawn in a crowded tray
  (`TRAY` 840x630, `logic.ts:19`); a finger covers a whole piece.
- Drag is solid: shared `draggable` plus `touch-action: none` (`Puzzle.svelte:207,222`), generous `SNAP = 80` (`logic.ts:23`).
- Fix idea: cap level 7 for small screens or enlarge the board/tray by dropping the preview; grab with a larger hit area.

### pricking (`src/games/pricking/`)
- **major (levels 2-4)** Dot diameter 64 stage px (`logic.ts:23-25`) = 41 CSS px at 0.64; levels 3 and 4 pack dots at
  92 and 74 px spacing, i.e. gaps of 10 to 28 px between neighbours (`logic.ts:24-25`, test `logic.test.ts:66` requires only +4 px).
  Tap hits the nearest-under-finger, but a thumb can cover two dots. The dots are tap-only, so no drag precision is needed.
- **minor** `.dot:hover { transform: scale(1.12) }` (`Pricking.svelte:104`) sticks after a tap on touch (until the next tap elsewhere).
- Fix idea: scale dot radius with the stage scale on small screens; move hover rules into `@media (hover: hover)`.

### coloring (`src/games/coloring/`)
- **major** Multi-touch: `down` has no "one pointer at a time" guard (`Coloring.svelte:170-178`); a second finger/palm during a
  brush stroke overwrites `last` and `drawing`, so strokes jump between the two contacts and the first `up` ends drawing. The
  canvas has `touch-action: none` (`:273`) and capture is set, so scroll/zoom do not interfere.
- **minor** `pointercancel` is mapped to `up` (`:230`), which counts an action and saves; harmless.
- **minor** Brush buttons are 64 px (`:262`), category buttons 88 px (`:257`): 41 and 56 CSS px at 0.64 - borderline.
- Fix idea: ignore pointers other than the first (as `drag.ts:48` does); enlarge brush buttons to 96 px.

### anlaut and guess (`src/games/anlaut/`, `src/games/guess/`)
- **minor** Options speak their word on hover (`Anlaut.svelte:34-40,76`, `Guess.svelte:34,70`) via `hoverSpeech.ts`: the
  speech needs `pointerenter` followed by `pointermove` (`hoverSpeech.ts:20-26`). A touch tap may produce a move **(guess)**,
  so the word might be spoken once as the finger lands, but there is no explicit "listen" interaction. On a real
  miss the child hears the hint, so the game is still playable.
- **minor** `.option:hover`/`.field:hover` scale (`Anlaut.svelte:99`, `Guess.svelte:93`) sticks on touch.
- Fix idea: speak an option on `pointerdown` (or first tap) and pick on second tap, or add a speaker button.

### clock (`src/games/clock/`)
- Works. `touch-action: none; user-select: none` on `main` and `svg` (`Clock.svelte:152-153`), pointer capture (`:54`),
  `pointercancel` handled (`:116`). Grab radius `TIP * 2.2` = 101 stage px (`:16,50`); keys (`:73-81`) are optional.
- **minor** `pointercancel` runs `check()` like a release (`:116`), so an interrupted drag is judged as an answer.

### counting (`src/games/counting/`)
- Works. Keys only add shortcuts (`:120`); `input()` marks levels 3 and 5 pointer-only and others `both`, all with
  buttons (`NumberPad.svelte`, 120-150 px) or drags. Items are 130 px (`logic.ts:67`), compare panels 110 px (`:70`).
- **minor** Drag cards are 150x170 (`Counting.svelte:212`): fine.

### notes (`src/games/notes/`)
- Works. Piano keys are 144x230 buttons (`Piano.svelte`); keyboard handlers (`Notes.svelte:77`, `Race.svelte:77`) are optional.
- **minor** Level 1 note hit targets `.hit` are 90x76 stage px (`Notes.svelte:112`) = 58x49 CSS at 0.64, 35x30 at 0.39; hover colour (`:116`) is cosmetic.
- **minor** Race level: rapid taps on neighbouring keys while the finger slides are fine, but there is no `touch-action`
  on the piano; fast double taps may trigger double-tap zoom on iOS Safari **(guess)**.

### snake, dig, hexfall (`src/games/snake`, `dig`, `hexfall`)
- Work. Each has an on-screen arrow pad (`Snake.svelte:160,192`, `DigMaze.svelte:103,127`, `Hexfall.svelte:229-232,257`) of
  120-140 px buttons, plus keys. `input` is not declared (= both).
- **minor** Snake needs timely taps on a pad that is 330x300 px on the right; two-thumb use is fine. No swipe control.
- **minor** Hexfall repeats on key hold; the on-screen buttons do not repeat (tap per step) **(verified: `onclick` only)**.

### cards (`src/games/cards/`)
- Works. Bell 320x190 (`Snap.svelte:113`), cards 130x190 (`Colors.svelte:142`). Space key is optional (`Snap.svelte:73-78`).
- **minor** `.ycard:hover` lift (`Colors.svelte:143`) sticks after tapping on touch.

### memory, tiles, calendar, balloons, leftright, maths
- Work. Sizes: memory cards at least 189 px (`Memory.svelte:22-26`), tiles 136-166 px wide (`tiles/logic.ts:14-16`), calendar cells 150x92,
  balloons 190x240 with `touch-action: none` and `pointerdown` (`Balloons.svelte:140,157`), leftright panels 650x620.
- **minor** `.card:hover` (`Memory.svelte:125`) scale effect sticks on touch.
- **minor** `maths` uses `NumberPad` (digit keys optional).

### melody (`src/games/melody/`)
- Works. Grid cells 75x77 stage px (`logic.ts:6-7`), `touch-action: none` on `main` and grid (`Melody.svelte:240-241`),
  single pointer with capture (`:98-110`), `pointercancel` handled on the clear button (`:227`).
- **minor** Level 2 draws lines by dragging through cells; 75 px cells are 48 CSS px at 0.64, tight on a phone.
- **minor** The clear button needs a 1 s hold (`:227,175-179`) - with no visible hint other than the fill.

### months, planets, shadow, sorting, stacking
- Work. All use the shared `draggable` (touch-action none, pointer capture, one pointer at a time, `pointercancel` returns the piece).
- **minor** Smallest pieces: planets 64-96 px (`content/planets.json`), stacking rings 64 px high (`Stacking.svelte:241`), months placed
  cards 190x86 (`Months.svelte:69`): all 41-61 CSS px at 0.64, fine on tablet, small on phone.
- **minor** Games that use `cursor: grab` and `user-select: none` per game (`Sorting.svelte:158`, `Stacking.svelte:248`, `Planets.svelte:186`,
  `Months.svelte:208`) have no `-webkit-touch-callout: none`; a long press on an `<img>` can start the iOS callout/drag ghost
  **(guess; `draggable=false` and global `contextmenu` block at `guards.ts:16` already reduce this)**.

## Shared and app-level issues

- **major - no phone/orientation handling.** `index.html:6` is a plain `width=device-width, initial-scale=1` viewport, no
  `viewport-fit=cover`, no manifest (`public/` has none), no orientation hint or lock. Portrait phones show a 1600x1000 stage at about
  0.2 scale. Fullscreen exists only as a parent button (`ParentArea.svelte:89`), and `requestFullscreen` is missing on iPhone Safari **(guess)**.
  The stage letterboxes (`Stage.svelte:11-24`), so safe areas do not clip content, but notches take space from the frame.
- **major - no global touch baseline.** `grep` finds no `overscroll-behavior`, no global `touch-action`, no `user-select: none`,
  no `-webkit-touch-callout`, no `-webkit-tap-highlight-color`. `theme.css:20` only sets `overflow: hidden` on `html, body`.
  Pull-to-refresh and double-tap zoom may trigger in some browsers **(guess)**; `beforeunload` only warns (`guards.ts:7-9`).
  Draggable games are safe because `drag.ts:96` sets `touch-action: none` on each piece.
- **major - `.tile:hover`, `.dot:hover`, `.card:hover`, `.ycard:hover`, `.option:hover`, `.field:hover`, `.start .play:hover`**
  (`theme.css:45`, `Start.svelte:23`, plus above) are not wrapped in `@media (hover: hover)`, so they stick after taps on touch. Cosmetic.
- **major - hover speech.** All button labels in the app speak on hover/focus via `speakOn` (`speakOn.ts`, `hoverSpeech.ts:20-27`). On
  touch, labels are heard only if the browser emits a `pointermove` before the tap **(guess)**, so non-readers lose the "hear before
  you press" behaviour in Home, level picker, notes, melody, hexfall and cards. Click even stops the label (`hoverSpeech.ts:27`).
- **minor - wrong-device hint.** In `keyboard` games every keyless tap says "use the keyboard" (`GameHost.svelte:74-77`); in `pointer`
  games a key press says "use the mouse" even on a touch device (`wrongInput.ts:12`, text key `input.useMouse`). The wording says "mouse".
- **ok - HoldLock** (`HoldLock.svelte`): pointer events, `touch-action: none`, 320 px circle; used for parent gate and pause screen. Touch works
  (global `contextmenu` block `guards.ts:16` prevents the long-press menu). It does not handle `pointercancel` (`:37-39`), but
  `pointerleave` also fires on cancel, so it resets **(guess)**. Keyboard Space/Enter alternative exists.
- **ok - PlayTimer pause screen** (`PlayTimer.svelte:33-34,47`): the only keyboard code is a blocker, no key needed to leave.
- **ok - Home / LevelPicker / ProfilePicker / BackButton / NextLevelOffer / Start**: all real `<button>`s at 96-420 px
  (smallest: Home lock 96 px = 61 CSS px at 0.64, `Home.svelte:111`; page arrows 110 px; back 120 px). No keyboard needed to leave
  a screen (a Back button is always there); there is no Escape handler anywhere.
- **minor - ProfilePicker and ParentArea use text fields** (`ProfilePicker.svelte:28`, `ParentArea.svelte:128,155`). On tablets the soft
  keyboard shrinks `innerHeight`, and `Stage.svelte:11` binds `innerHeight`, so the stage rescales while typing **(guess: Android
  Chrome resizes the layout viewport, iOS Safari does not)**. A child must type a name to create a profile.
- **minor - ParentArea** buttons are about 28 px text with 12/28 px padding (`ParentArea.svelte:171`): about 50x40 CSS px at 1.0 scale,
  smaller at 0.64. Adult-only, so low priority. File import uses a hidden `<input type=file>` (works on touch).
- **dev only - CheckSounds** (`CheckSounds.svelte:14,35`) is outside `Stage` (unscaled) and has an `onKey` handler; not for children.
- **multi-touch:** `drag.ts:42,48` allows one active pointer for all drag games and `sorting.spec.ts:60`, `shadow.spec.ts:84` test it.
  `Melody` also guards (`:103`). `Coloring`, `Clock`, `Balloons`, plain `onclick` games do not guard second fingers (clicks are
  independent and harmless in most; Coloring and Clock are the exceptions).

## Test coverage for touch

- `playwright.config.ts` has a single `chromium` project with `use: { browserName: 'chromium' }`: no `hasTouch`, no `isMobile`, no device
  descriptor, no small viewport. `grep` for `tap(`, `hasTouch`, `touchscreen`, `devices[` in `tests/` finds nothing.
- All interaction uses `locator.click()` or `page.mouse.*` (`gamekit.ts:23-27`, `helpers.ts:27-30`, `mouse.spec.ts:43-46`). The only synthetic
  pointers are the "second finger ignored" tests (`sorting.spec.ts:60`, `shadow.spec.ts:84`). `sixnine.spec.ts:49` reads the viewport size.
- Consequence: nothing would catch a regression in touch behaviour (`touch-action`, mouse-only handlers, hover-only state).

## Cross-cutting fixes

1. Add one global baseline in `theme.css`/`index.html`: `touch-action: manipulation` (or `none` on the stage), `overscroll-behavior: none`,
   `user-select: none` and `-webkit-touch-callout: none` on the stage, `-webkit-tap-highlight-color: transparent`. Solves the iOS
   double-tap/pull-to-refresh/selection risks in one place.
2. Wrap all `:hover` visuals in `@media (hover: hover)`; fixes the sticky-hover items in about 8 files.
3. Turn `OnScreenKeyboard` and `NumberRow` into real buttons (or reuse `NumberPad`): turns letter-hunt and numbers 1-4 from unsuitable into working.
4. Decide a policy for the mouse game and for keyboard-only levels on touch (hide, or explain): one `input()`-based filter in `Home`/`LevelPicker`
   when `matchMedia('(pointer: coarse)')` and `input(level) === 'keyboard'` or the mouse game.
5. Add a second Playwright project with `hasTouch: true, isMobile: true` (iPad 1024x768 and a phone 844x390) and run a smoke test per game using `tap()`.
6. Make small targets scale-aware: expose the stage scale as a CSS variable and enlarge pegs, puzzle pieces, dots on small screens (or limit the high levels).
7. Reword the wrong-device hint ("use the mouse" -> device-neutral) and speak hover labels on first tap.

## Open questions

- Which devices matter: tablet landscape only, or also phones? Portrait?
- Should the mouse game be hidden on touch devices, or reworked into a touch exercise?
- Letter-hunt and numbers 1-4 train the physical keyboard on purpose; is an on-screen keyboard acceptable, or should those games just hide on touch?
- Is drag-to-paint wanted for beads (one finger across many pegs)?
- Should hover-to-hear become tap-to-hear on touch (first tap speaks, second selects), or keep speaking only on selection?
- Is a PWA manifest (fullscreen, landscape lock) in scope, so the stage uses the whole screen on tablets?

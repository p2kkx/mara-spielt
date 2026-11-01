# mara-spielt — Design

Status: draft for approval · Date: 2026-10-31

## 1. Intent

**mara-spielt** is a free, static website with simple games and learning activities for children around **4 years old**. It started for one child (Mara), but it will be published, so it targets 4-year-olds in general. Nothing is personalised to an individual child's existing knowledge.

The three goals carry equal weight:

1. **Learn:** recognise letters and numbers. All letters and numbers are treated equally.
2. **Practise mouse and keyboard:** dragging, precise clicking, typing and arrow keys, with difficulty that grows step by step.
3. **Delight and occupy:** the child should want to come back. It should feel like play, not homework.

### Usage situation
- Desktop or laptop with a real keyboard and mouse. Tablets are not a target (see non-goals).
- An adult sits with the child at first. Afterwards the child plays **alone**, which means the child must be able to **switch games on their own**.
- The child cannot read yet, so **everything must work without reading**: icons and pictures, speech output for every instruction, and hover or click on a tile speaks its name. Text is there for adults only.

## 2. Goals, non-goals, anti-goals

**Goals**
- 11 games (section 6), each with several difficulty levels.
- German UI and speech now. The architecture is ready for more languages.
- Clean, modular architecture: a new game, language or picture set can be added without touching unrelated code.
- Local profiles with save, export and import.
- Each game automatically fills the viewport, with no zooming or scrolling needed.

**Non-goals**
- Accounts, a backend or any server.
- Tablet or touch optimisation. It should not break on touch, but it is not designed for it.
- Analytics, ads or tracking of any kind.
- Personalised learning paths based on what the child already knows.

**Anti-goals** (failure even if it technically works)
- **Punishing mistakes:** no harsh "wrong" sounds, no point deductions, no "game over".
- **Stressful timers:** timed levels must feel gentle, e.g. a balloon slowly floating away, never a red flashing clock.
- **Reading required** to navigate or understand a task.
- **Child gets stuck:** a dead end with no visible way back, or accidentally landing in settings.
- **Speaking the child's name** via TTS. Names may be mispronounced, so the name is display-only.

## 3. Constraints and conventions

- UI and speech: **German**. Code, comments, commits and docs: **English**.
- **Static site only**, deployable to e.g. GitHub Pages.
- **All build tooling runs in Docker**, so the host stays clean and others can build easily (host needs only Docker + git).
- **Images from open sources only** (CC0 / CC-BY / OFL), with attribution tracked in-repo.
- Repo: `git@github.com:p2kkx/mara-spielt.git`, committed regularly.

## 4. Tech stack (Claude's call)

| Concern | Choice | Reason |
|---|---|---|
| Build | Vite | Fast, simple static output |
| Language | TypeScript (strict) | Safe refactoring as games grow |
| UI | Svelte 5 | Small runtime, easy component-level animation |
| Drawing games | Canvas 2D for painting and fill; SVG for outlines and line art | Flood fill needs pixels; outlines scale crisply |
| Audio | Pre-generated speech clips plus Web Audio for jingles. No browser (Web Speech) fallback voice: a missing or blocked clip is silent | Browser voices vary wildly and are often missing on Linux |
| TTS generation | **Piper TTS** (open, offline, German voice e.g. `de_DE-thorsten-medium`), run by a build-time script | Consistent quality, works offline, no API keys |
| Storage | `localStorage` (versioned JSON) | No backend; enough for profiles and progress |
| Tests | Vitest for logic, Playwright smoke tests for each game | |
| Hosting | GitHub Pages via GitHub Actions | Free, static |

## 5. Architecture

```
src/
  app/            shell: router, layout, profile picker, parent area
  core/
    audio/        speak(key), jingle(name), fallback to Web Speech
    i18n/         locale loading, t(key), current locale
    storage/      versioned save schema, migrations, export/import
    rewards/      stars, sticker album, unlocks
    scaling/      viewport-fit helpers (stage that scales to screen)
  games/
    <game-id>/
      index.ts    GameModule definition (registers itself)
      Game.svelte
      levels.ts
  content/
    letters/      per-locale letter→example-word lists
    images/       open-licensed assets + ATTRIBUTION.md
    coloring/     line-art motifs by category
  locales/
    de/           strings.json, words.json, audio/*.ogg
scripts/
  generate-speech.ts   reads locale strings → Piper → audio files
```

### Game module contract

Every game implements one interface and is listed in a registry. The home screen is built from the registry, so adding a game means adding a folder plus one registry line.

```ts
interface GameModule {
  id: string;                        // 'letter-hunt'
  icon: string;                      // picture for the home tile
  titleKey: string;                  // i18n key, also spoken on hover
  levels: LevelDef[];                // ordered easy → hard
  component: Component;              // receives { level, api }
  saveState?: { version: number };   // if the game can be resumed
}
```

The `api` passed to each game provides `speak`, `jingle`, `awardStar`, `saveProgress`, `loadProgress`, `hint` and `exit`. Games never touch storage or audio directly.

### i18n
- Every visible string and spoken phrase is a key. Speech clips are files named by key per locale (`locales/de/audio/<key>.ogg`).
- Example words are content, not code: `words.json` maps each letter to a list of `{ word, image }`, and one is picked at random. Examples: "A wie Apfel", "A wie Auto", "A wie Affe". Every letter and Ä/Ö/Ü gets several entries, each with a picture.
- Adding a language means adding a `locales/<lang>/` folder and running the speech script.

## 5a. Letters, numbers, keyboard (decided)

- **Letters:** A–Z plus Ä, Ö, Ü, without ß. Games start with **uppercase**, since that is what the keys show. Lowercase comes as a later level, e.g. memory pairs "A ↔ a", and as a letter-hunt level where a lowercase letter is shown and the uppercase key is pressed.
- **Numbers:** 0–9, so every number is a single key press. Counting tasks go up to 9.
- **Name and sound:** a letter is presented with both its name and its sound: "Das ist das Em. Mmm wie Maus." Every clip, sounds included, is **generated by Piper TTS. No custom recordings.** Sounds are produced through phonetic phrasing in the text fed to Piper, e.g. "Mmmm", "Sss", "Fff". For plosives (B, D, G, K, P, T) a short syllable like "Be" or "Ke" is acceptable.
  - **Risk:** some sounds may come out poorly. The first implementation step includes a spike that generates all sounds so the user can listen and approve them. A letter whose sound can't be phrased well falls back to its name only.
  - Example words must start with the letter's **plain sound**. Avoid "Ei", "Eule", "Schaf" and "Chamäleon" for E, S and C. For C, Q, X and Y use the best available words such as "Clown", "Qualle", "Xylofon" and "Yak", and accept that these are imperfect.
- **Keyboard:** input is matched by the typed **character** (`KeyboardEvent.key`), not by key position, so it works on any layout. The on-screen keyboard shows the **German QWERTZ** layout.
  - *Future (not in the first build):* with more languages, the on-screen layout becomes a parent setting that defaults to the most common layout for that language (e.g. QWERTY for English, AZERTY for French). The code keeps layouts as data (`content/keyboard-layouts/`) to prepare for this.
- **Whole sentences per clip; separate sentences may be separate clips (rule refined 2026-11-01):** a split is allowed only at a sentence boundary, never inside a sentence. Stitched fragments sounded choppy, so every sentence is one pre-rendered clip; a sentence that repeats across many outputs ("Schau, es leuchtet!" = `hint.glow`) is its own clip and is chained as a second key, e.g. `speak(['answerhint.5', 'hint.glow'])`. Prefer short one-sentence templates chained as several keys over multi-sentence templates. Templates live in `locales/<lang>/sentences.json`; clips exist per letter (`ask`, `ask_small`, `hint`, `balloon`) and per example word (`intro`, `win` with built-in praise). Hints therefore name the target letter, not the wrongly pressed one. Isolated letter sounds ("Mmmh") are not part of the sentences because Piper renders them as letter names; they are evaluated separately in a sound lab. Generated audio files are committed to the repo, so CI does not need Piper.
- **Accidentally leaving (best effort):** auto-save after every action, a `beforeunload` confirm, `preventDefault` on keys that navigate the page (Backspace, F5 where allowed) and an optional fullscreen button. OS shortcuts like Alt+F4 can't be blocked, so this is accepted.

## 6. Games

All games share these behaviours:
- **Success:** a short melody, a small animation (confetti, stars, a jumping figure) and a star.
- **Mistake:** a gentle sound and a spoken hint on how to do it better. Example: "Das war das M. Das A ist hier — schau, es leuchtet!" The target gets highlighted.
- **Levels:** a child can pick any unlocked level. After a few successes the next level is offered (a level-up animation), but the child is never forced to switch.
- **Navigation:** a large back button, always in the same corner.

| # | Game | Levels | Trains |
|---|---|---|---|
| 1 | **Buchstaben-Jagd** (letter hunt) | 1: press any key and the letter appears big, spoken "M wie Maus" with a picture · 2: find the shown letter; an on-screen keyboard highlights it · 3: no highlight (hint appears after a mistake) · 4: timed. The letter rides a balloon that slowly floats up; catch it before it leaves | Letters, keyboard |
| 2 | **Zahlen-Jagd** (number hunt) | 1: press any number key, shown and spoken with that many objects · 2: find the shown number · 3: count objects and press the number (1–5, then 0–9) | Numbers, counting |
| 3 | **Ausmalen** (colouring) | 1: click fills an area (flood fill) · 2: free brush painting. Categories: Bagger & Fahrzeuge, Einhörner, Prinzessinnen, Tiere, Dinos, Meer, Weltraum, Feen, Bauernhof, Essen. Pictures in progress are saved | Mouse |
| 4 | **Memory** | 2×2 → 2×3 → 4×4 → 4×6 cards. Modes: picture–picture, then letter–picture (A ↔ Apfel), then number–quantity | Memory, letters |
| 5 | **Puzzle** | 4 → 6 → 9 → 12 pieces, drag and drop with snapping. Level 1 shows a ghost image on the board | Dragging |
| 6 | **Bügelperlen** (fuse beads) | 1: copy a small template (pegs to fill are marked) · 2: bigger template without marks · 3: free design. The finished design can be "ironed" (animation) and kept in the album | Precise clicking |
| 7 | **Prickeln** (pin-punching) | 1: few large dots along an outline · 2: more, smaller dots. When all are clicked the shape "pops out" and animates | Fine motor control |
| 8 | **Ballon-Platzen** (balloon pop) | 1: pop any balloon · 2: pop only balloons with the spoken letter or number · 3: faster balloons | Mouse, letters |
| 9 | **Bagger-Weg** (digger path) | 1: one direction (→ only) · 2: two directions · 3: simple maze with all arrows. The on-screen arrow keys light up | Arrow keys |
| 10 | **Schatten-Spiel** (shadow match) | Drag an animal or object onto its shadow; 2 → 3 → 5 choices | Shapes, dragging |
| 11 | **Anlaut-Spiel** (initial sound) | "Was fängt mit M an?" Pick from 2 → 3 → 4 pictures | Phonological awareness |

## 7. Rewards

- **Stars:** earned per success or finished round. They are never removed.
- **Sticker album:** stars unlock stickers. The child picks a sticker from a "treasure chest" and places it on album pages.
- **Unlocks:** extra colouring pictures, bead colours and puzzle pictures.
- **Gallery:** finished colourings and bead designs are kept in the profile.

## 8. Presentation

- **Theme switch:** pink or Elsa-blue as the main colour (parent setting). Content stays colourful in both.
- **Look:** soft rounded shapes, big friendly icons, gentle motion and a high-contrast focus. Uses a single rounded, legible font that the build hosts itself.
- **Start:** the profile picker shows avatar tiles. After that comes the **home screen**: a grid of large game tiles. Hovering a tile speaks its name; clicking opens the game's level picker (levels shown as 1–4 stars or sizes, not text).
- **Viewport fit:** every game renders inside a stage that scales to fill the window with no scrolling. Click targets are at least about 64 px. An optional fullscreen button is included.
- **One voice at a time (architectural rule):** all speech goes through a single speaker (module-level state shared by every audio instance). Starting any clip first stops the current one, and a generation counter stops stale sequences from continuing. Labels speak on real pointer movement or keyboard focus only, never on a pointer that merely appears under a stationary mouse, and a click stops the label. Clips play through Web Audio, so `stop()` is immediate.
- **Captions (user requirement):** every spoken text is also shown on screen at a fixed, readable place (top band next to the back button), as a pill that stays at least long enough to read, even when a clip is missing. The shown text uses the proper spelling ("Em"), while the voice may get a phonetic respelling ("Emm"). Screen readers ignore the caption (the voice already speaks it).
- **Audio rollout rule (user decision):** audio for new games is not rendered until the existing audio is approved. New games add their texts first (shown as captions, silent), and the clips are rendered in one pass at the end (`generate_speech.py --texts-only` refreshes only the texts).
- **Sound:** speech plus soft jingles. A mute toggle is in the parent area. Background music is off by default (Claude's call).

## 9. Profiles, save, export

- There are no accounts. Multiple profiles can exist per browser, each with a **name** (typed by an adult, display-only, never spoken) and an **avatar** picture.
- Each profile saves: stars, stickers, unlocked items, the highest level reached per game, resumable game state (colouring, beads, puzzle) and the gallery.
- **Consent (added by the user):** on first visit a parent is asked whether data may be saved in the browser. Only functional storage is used (profiles, progress, settings, and the consent flag itself). **Agreeing** is remembered and not asked again. **Declining** still allows playing, but everything stays in memory and nothing is written; the question comes back on the next visit. The parent area can **revoke** consent, which deletes all saved data, and can grant it later.
- **Export/Import:** the parent area downloads a JSON file and can import it on another device. The file carries a schema version so it can be migrated.
- **Parent area:** reached by holding a lock button for 3 seconds. It contains the theme, sound, language (later), profile management, export/import, the fullscreen option and image credits.

## 10. Content and licensing

- Images come from **OpenMoji** (CC BY-SA 4.0), **Openclipart** (CC0) and **Wikimedia Commons** (only CC0/CC-BY items). Every asset is listed in `content/images/ATTRIBUTION.md` and in the credits screen.
  - Note: OpenMoji is CC BY-SA. The images may be used freely, but derivatives must be shared under the same licence. Line-art colouring pages derived from OpenMoji therefore stay BY-SA. That is acceptable for an open project.
- Colouring line art: simple SVG outlines, hand-made or from CC0 sources. No copyrighted characters; "Elsa-blue" is a colour only, with no Disney artwork.
- Speech: Piper voice model licences are checked and noted.

## 11. Delivery order (Claude's call)

1. Scaffold the app shell, core services (audio, i18n, storage, scaling), profile picker, home and parent area, plus CI deploy.
2. Buchstaben-Jagd (proves keyboard input, speech, rewards).
3. Ausmalen, then Memory, then Puzzle.
4. The remaining games, one at a time, each its own commit or PR.
5. Sticker album and polish.

## 12. Left to the builder

- Exact animations, jingle melodies and colour tokens within the brief above.
- The exact list of example words (several per letter, each with a picture).
- Thresholds for offering the next level.
- Concrete colouring motifs per category (target: at least 4 per category at launch).

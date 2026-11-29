# Style guide for the game's icons

Read this before generating, replacing or adding icons: home tiles (one per game), level icons, player avatars, buttons (back, play, lock, ...) and the pictures of the celebrations. Pictures made as content for a game (colouring pages, Prickeln outlines, puzzle pictures, the things on the tiles and cards) have their own guides or stay OpenMoji.

## The style ("M1 flat friendly", chosen by the owner on 2026-11-28)
A mix of a minimal pictogram (flat, clean, few shapes) and the cute cartoon of the first sample set (smiling faces):

- 4 to 6 big clean solid shapes, bright saturated colours;
- a thick uniform dark navy outline;
- flat colour, at most one small simple white highlight; no gradients, no texture, no hatching, no tiny details;
- creatures, vehicles and cheerful objects (clock, planet, sun, moon, star, fruit, balloon, heart) get a simple cute smiling face: two dot eyes with a tiny white sparkle, rosy cheeks, a small open smile;
- letters, digits, arrows, buttons, tools, shapes and symbols have no face;
- one centred subject filling about 80 percent of the square, readable at 150 px, no text (except letters/digits that are the subject), no frame, transparent background.

The exact prompt is in `scripts/generate_icons.py` (`STYLE` and `PROMPT`); this document and the script must stay in step. Samples: `tmp/icon-styles-4/uebersicht.png` (M1 in the bottom row, the simpler S1 above it).

## How they are made
- Generator: `python3 scripts/generate_icons.py` (Codex `image_gen`, 3 in parallel, resumable, waits out the image limit). `--only 1F984,2B50` renders just those again; `--list` shows what is missing.
- Subject per icon: `scripts/icon_subjects.json`. The key is the old OpenMoji hex code; it stays the stable identifier, so avatars stored in saves keep working. A new icon needs a new key (any unique code or name) and a subject line.
- Result: `public/images/icons/<code>.png`, 256 x 256, palette PNG with alpha, cropped and centred (about 5 to 10 KB). The raw render stays in `tmp/icons-raw/`. Optimising is part of the script; never add the raw renders.
- In code use `icon(code)` from `src/core/img.ts` (re-exported by `app/state.svelte`). `img(code)` is the OpenMoji set and remains only for content pictures (things to count, words, cards, ...).
- `src/games/icons.test.ts` fails when a game, level or avatar icon, or any icon code used in `src/app` or the celebrations, has no subject or picture.

## Feedback from the owner
- Plain S1 was too sober, the first set (style 1) too detailed: M1 is "perfect".

## Player picture, favicon and start screen picture (MARA)

All three come from one picture, `favicon-2` of the variants made with `scripts/generate_avatar.py` from a private photo (the photo and the raw variants stay in the git-ignored `tmp/avatar/`): the simple head on a pink rounded square (the avatar itself, `MARA.png`, has the background removed). `generate_avatar.py pick avatar|favicon N` writes `public/images/icons/MARA.png` (avatar code `MARA`) and `public/favicon*.png` / `apple-touch-icon.png`; the start screen has its own painting, see `docs/start-screen-style.md`.

Further player pictures `BABY`, `MAN`, `WOMAN`, `CAT` are painted the same way (Codex image_gen, the avatar as style reference plus a private photo, transparent background; photos and raw renders stay in the git-ignored `tmp/avatar-family/`), cropped to the head, 256 px palette PNG. Only the painted pictures are committed, never the photos.

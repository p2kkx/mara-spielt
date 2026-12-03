# Style guide for puzzle pictures

Read this before generating or adding pictures for the game "Puzzle". Colouring pages have their own guide, `docs/coloring-style.md`.

## Where the pictures live

`src/content/puzzle/<file>.jpg` (picked up automatically; switch single ones off in the gallery). Two kinds:

- Photos from Wikimedia Commons (`scripts/fetch_puzzle_pictures.py`, credits in `src/content/puzzle/ATTRIBUTION.md`).
- Generated illustrations: `art-NN-<motif>.jpg` (rich, detailed scenes) and `simple-NN-<motif>.jpg` (calmer: one big hero, a few large background elements, not overloaded; owner wish 2026-12-03), made by (`scripts/generate_puzzle_pictures.py`, Codex image_gen, raw renders in `tmp/puzzle-batch/`, not committed). Generated, so no attribution needed.

## The look of the generated illustrations

- Motifs come from the colouring categories (vehicles, animals, dinos, sea, space, farm), one hero in a full scene.
- **A different art style per picture group** (flat vector, paper-cut, watercolour, wax crayon, gouache, pixel art, felt collage, retro poster): the list is in the script (`STYLES`). Vary them; do not make two neighbours alike.
- **No plain background.** The whole square is filled with detail (flowers, clouds, trees, patterns, small animals, texture), so that every jigsaw piece shows something different and can be recognised. No frame, no text.
- Realistic-looking pictures are fine too; the styles may differ a lot (owner, 2026-12-03).
- **No visible jigsaw pieces, cut lines or grid in the picture** (the paper-cut owl once came out with puzzle pieces drawn in; the prompt now forbids it, still check every picture).
- Child-friendly: cute, cheerful, bright harmonious colours, nothing scary.
- Square. The script centre-crops and scales to 1000 x 1000 px and saves a progressive JPEG (quality 82); expect roughly 100 to 300 KB each. Always optimise before a picture goes into the game (done by the script).

## The simple set

Same rules, but `SIMPLE_RULES` in the script: one clear hero, only a few large background elements (sky, hills, sun, clouds), no cluttered small details. The background is still never one plain colour (soft gradients, big shapes, gentle texture), otherwise the pieces cannot be told apart.

## Checking

Review the pictures as a contact sheet before committing; reject ones with text, plain areas, odd anatomy or scary faces and rerun with `--only <slug>` after deleting the file in `src/content/puzzle`.

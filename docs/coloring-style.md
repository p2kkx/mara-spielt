# Style guide for colouring pages

Read this before generating, replacing or adding colouring pages (the game "Ausmalen"). Pictures for other games (Prickeln, Bügelperlen, Puzzle and others) get their own guide next to this one, `docs/<game>-style.md`, when they are made.

## Where the pages live

`src/content/coloring-pages/<level>/<category>/<file>.png`

- Levels (folder names = difficulty, the leading number is the level in the game): `1-easy`, `2-medium`, `3-hard`, `4-very_hard`.
- Categories (as in `src/content/coloring.json`): `vehicles`, `fairytale`, `animals`, `dinos`, `sea`, `space`, `farm`, `food`. Unicorns belong to `fairytale`. A category without a page in a level is hidden in the game; its folder holds a `.gitkeep`.
- File names: `unicorn-NN-<theme>.png` (the motif first, then a number and a short theme, e.g. `unicorn-07-winter.png`). Keep the same pattern for new motifs (`dino-03-volcano.png`).
- Aim for 10 pages per level and category. Replaced pages go to a backup folder outside the repo (`/home/alex/projects/coloring-backup/<level>-v<n>/`).

## The look, for all levels

- Pure black lines on pure white. No grey, no fills, no shading, no colour, no text.
- One unicorn (or one animal, vehicle ...) as the hero, in a scene. Vary the scene, the unicorn and the drawing style from page to page.
- Every line is crisp, solid and of one even weight per page (no sketchy or double lines, no fuzzy edges).
- **Every area is fully enclosed.** No gaps, no open line ends, no tiny areas. The paint bucket must fill exactly one area. Gaps are the cause of paint running out into the whole picture.
- No fur or hair strokes, no hatching, no stippling, no dense ornament patterns (zentangle, mandala). More difficulty comes from more clearly separated areas, not from finer detail.
- Portrait, one page, plenty of margin.

## The levels

| Level | Areas | Lines | Content |
|---|---|---|---|
| 1 easy | a handful, very large | thick | one cute unicorn, few shapes, for small children |
| 2 medium | about 20 to 40 | medium | mane, tail, horn, a few clouds, stars, flowers |
| 3 hard | about 40 to 70 | thin to medium | curls in mane and tail, simple patterns on the body, rainbow, flowers, some white space |
| 4 very hard | about 180 to 280 (being tested; the first tries with 40 to 70 and with 90 to 140 were each judged "as hard as the levels before") | medium-thin, even | a full scene (forest, castle, village ...), many clearly separated areas from many medium-small closed shapes (leaves, stones, roof tiles, petals), still clean and readable |

The owner found the very hard pages of the first try (with fur, bark and stone textures, mandala ornaments) too detailed and with unclear edges. What worked: **clean realistic contour line-art** and **art nouveau with smooth flowing curves** (the favourites), also storybook, stained glass and a geometric facet style. Level 4 is meant to be clearly harder than level 3: the owner asked twice for about twice as many areas (40-70 -> 90-140 -> 180-280). The owner reviewed three test pages with 180 to 280 areas (in `tmp/coloring-tests/`, not committed): the second one (castle, rainbow, flower garden, **art nouveau with a decorative frame and a cobbled path**) is "super", the other two (forest and village in clean contour) are "okay". **When in doubt, do it like version 2:** art nouveau, smooth flowing curves, a decorative border, a winding path or river of many small closed shapes, flowers and leaves as filler, a castle or village in the background. The density of 180 to 280 areas is accepted. Level 4 in the game now holds 11 pages of this kind (the favourite castle plus ten more themes: enchanted forest, winter village, beach with lighthouse, mountain lake, autumn garden, mushroom village, waterfall with rainbow, cloud kingdom, mother and foal, night with moon). They were looked at only as a contact sheet; the fill has not been tried in the game. The earlier 15 pages (40 to 140 areas) are in `/home/alex/projects/coloring-backup/4-very_hard-v1` and `-v2`.

## Styles to rotate

clean realistic contour line-art, art nouveau (smooth flowing curves), storybook (rounded shapes), stained glass (bold segments), geometric facets (straight edges), cute kawaii, bold cartoon, folk art. Prefer the first two for the harder levels, and for very hard art nouveau with a frame first (the owner's favourite).

## Status of the style

The owner accepted the current look (very hard: art nouveau with frame, 180 to 280 areas; the lower levels as in the table). Every category and level gets 10 pages from the same 10 motifs per category (the list is in `scripts/generate_coloring_pages.py`, e.g. vehicles: fire truck, tractor, school bus, steam train, police car, excavator, airplane, sailboat, race car, garbage truck); only the scene and the drawing style change with the level. File names: `<prefix>-NN-<motif>.png` with the prefixes `vehicle`, `animal`, `dino`, `sea`, `space`, `farm`, `food`, `unicorn`.

The game shows the pages of a level in a random order: one shuffled deck per category (seeded with the game's rng), walked forwards and back by the arrows; it starts at a random category and picture.

## How to generate

Image generation works in the Codex CLI (`/usr/lib/chatgpt/resources/codex exec`) with the built-in `image_gen` tool, and only with a ChatGPT subscription. Without it the tool is not offered and Codex falls back to drawing with scripts, which gives poor unicorns. Ask for the tool by name:

```
codex exec -s workspace-write --skip-git-repo-check "Use your built-in image_gen tool (not code) to generate ONE portrait coloring page with a unicorn. Scene: <scene>. Drawing style: <style>. Difficulty: <level text from the table>. <the look rules above>. Copy the result into the current directory as <name>.png (exact name). Reply with one short line."
```

- One Codex call per image; 4 to 5 calls in parallel are fine on this PC (7.8 GB RAM), more is not.
- Run a batch with `python3 scripts/generate_coloring_pages.py [workers]` (4 workers while other programs use memory; it can be started again and skips finished pages), or from a script file in the scratchpad. Do not use `pkill -f` with a text that also appears in your own command line: it kills your own shell.
- Always look at every result before it goes into the game.

## After generating

1. View each image. Reject pages with gaps, fuzzy or double lines, tiny areas, too much detail for the level.
2. **Always optimise before a page goes into the game, automatically, never ship the raw image.** The generated PNGs are 1 to 3 MB because of grey noise (the very first batch made the game 25 MB). Run `python3 scripts/generate_coloring_pages.py optimise <src.png> <dst.png>`: it scales the longer side to 1500 px, cleans the paper noise (below 70 black, above 200 white) and keeps 8 grey levels as a palette PNG, which gives 40 to 90 KB per page (about 20 times smaller than the raw one). Pure black and white (1 bit, 5 to 20 KB) was tried first and looked pixelated when the game scaled it, so the edges of the lines keep their soft grey levels. Keep the raw originals (tmp/coloring-batch, tmp/coloring-new, ~/projects/unicorn-coloring-pages) so that pages can be optimised again.
3. Put the file in its level and category folder, run `npx vitest run src/games/coloring` and the coloring e2e test, and commit.

## How the game fills (why the pictures must be clean)

The paint bucket (`src/games/coloring/fill.ts`) fills the exact area and closes gaps up to about 8 px (levels 1 and 2) or 4 px (levels 3 and 4). A piece that a gap seals off from the rest and that is smaller than 1500 px counts as part of the area next to it (the notches between the arms of a snowflake). Real gaps in a larger area stop the colour on purpose, so fix a page that leaks by redrawing it, not by changing the fill.

## Open points

Update this guide whenever the owner changes the wishes (level wording, styles, areas, categories).

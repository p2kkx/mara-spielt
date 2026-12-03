# Backlog

Ideas and open work that is not scheduled yet. Newest first within a section.

## Ideas

- **Multiplayer** (taking turns, maybe two profiles on one screen).
- **Seasons game** (Jahreszeiten): sort pictures into spring, summer, autumn, winter.
- **Weekdays game** (Wochentage): order the days, "what comes after Tuesday?".
- **Compass directions game** (Himmelsrichtungen): north, east, south, west.
- **Score scale and badges.** Visualise the star count as a scale and award badges for milestones.
- **Mobile friendly.** Touch-first layout, small screens, no keyboard (letter hunt needs the on-screen keyboard to be the main input).
- **Anonymous usage tracking:** built, off until the site is built with `VITE_STATS_URL` (see README). Open: create the counter account (e.g. GoatCounter), set the address in the Pages build, and mention it in the Datenschutzerklärung.
- **Feedback form:** built (parent area), off until the site is built with `VITE_FEEDBACK_URL` (form service) or `VITE_FEEDBACK_EMAIL`. Open: pick the service or address and mention it in the Datenschutzerklärung.

- **The five photo avatars in the old icon style** (`MARA`, `BABY`, `MAN`, `WOMAN`, `CAT`): they are painted in the new avatar style only. For the parents' old icon set (option Bilder: Alt) they need versions in the old flat style (thick navy outline, flat colours, see git history of `docs/icon-style.md`), made from the private photos in `tmp/avatar-family/` (git-ignored); until then the old set shows the new-style ones.

- **Portrait start picture for smartphones**: the start picture (`public/images/start.png`) is made for landscape; a portrait version is needed for phones held upright (same style as `docs/start-screen-style.md`, optimised, shown by orientation).

- **Dark mode:** done. Parent setting Hell / Dunkel / Wie das Gerät (default Hell): the stage and frame go dark, cards, tiles and captions stay light (`--card`), so pictures and letters keep their contrast.

## Open decisions (waiting for the owner)

- Audio: the current Piper clips are accepted for now. At the end, all clips are re-rendered with another model (`scripts/generate_speech.py`). Then also decide on the isolated vowel sounds ("Aaah", "Iiih", M as "Hmmmm" worked; consonants did not).
- **Mood per text for the AI voice:** prepared. `src/locales/de/moods.json` gives every clip a speaking style (11 moods with style prompts: label, task, curious, cheerful, gentle, explaining, ...) by key rules and the end of the text; `./dev python3 scripts/generate_speech.py --locale de --moods` lists the mood of every clip. Still open: when the final TTS model is chosen, pass `mood_prompt()` to it in `synthesize()` (Piper has no style control), and listen through the result.
- Whether to render audio for the new games (Memory, Puzzle, Ausmalen). Their texts exist and show as captions; `src/locales/de/deferred.json` keeps them silent.

## Planned games (see the design spec, section 6)

- Links/Rechts, Maus (Tasten und Rad), Uhr, Kalender: done (audio rendered with the current Piper voice). Bead and pricking letters include Ä, Ö, Ü.
- Ausmalen: done (fill with gap closing, brush level, 8 categories). Missing: a Bagger picture (OpenMoji has none), a gallery of finished pictures.
- Zahlen-Jagd, Ballon-Platzen and Anlaut-Spiel: done (texts only)
- Schatten-Spiel and Traktor-Weg (arrow keys): done (texts only). A Bagger picture would need artwork beyond OpenMoji. Prickeln: done (6 motifs, 2 levels, texts only). Bügelperlen: done (3 levels, ironing animation, texts only)
- Dinge raten: done (3 levels, 113 things with kinds in `src/content/things.json`; texts only). More rare animals would need pictures beyond OpenMoji (no Nasenaffe there; Gorilla and Orang-Utan exist).

## Planned features

- Simple maths and number games: Zählen (counting, more or less, number line, ordering): done. Rechnen (adding and subtracting with pictures, number bonds to 10, groups): done.

- Card games (Karten): done (Schnapp, Pechvogel pairs, colour and number cards). Memory with letter cards: done (level 5 letter and picture, level 6 big and small letter).

- Sorting game (Sortieren): done.
- Stacking and lining-up game (Bauen und Reihen): done.
- Classic games, child-friendly remakes: for example Hexagon (the falling-and-fitting hexagon puzzle) and Kyodai-style Mahjong (match free tiles). Own implementations and own artwork only, no copied assets or names. Steine-Paare (free tile pairs, 3 levels, audio): done. Waben-Regen (falling hexagons, 3 levels, audio): done.

- Sound game (Melodie-Maler): done.
- Note reading game (Noten): done.

- Months game: done. Still open: "which month has my birthday" (needs a birthday field in the profile, set by a parent).
- Geography games (Länder-Spiele): German federal states (Bundesländer), cities in Germany, Europe (countries, capitals), the world (continents, countries), a turnable globe, seas and oceans, big cities of the world. Ideas: find it on the map, drag it into place, puzzle a map from its pieces, simple facts spoken per place. Needs open-licensed map outlines (e.g. Natural Earth, public domain) drawn as own SVG.
- Solar system game: done (own SVG planets). The owner should double-check the facts in `src/content/planets.json`.

- Sticker album and gallery of finished pictures.
- On-screen keyboard layout as a parent setting, defaulting to the most common layout per language (data is already in `content/keyboard-layouts/`).
- More languages (texts, words and clips per locale).

- Older clips that bake "Schau, es leuchtet!" into a longer sentence (if any remain) should be split into the sentence plus `hint.glow` at the next audio re-render.

## Backlog games progress

- Phase 1 done: shared drag helper and number pad, Zählen, Rechnen, Sortieren; puzzle and shadow use the drag helper (second pointer ignored).  Bauen und Reihen done too. Phase 2 done: Monate and Sonnensystem. Phase 3 done: Melodie-Maler and Noten. Phase 4 done: Karten, Steine-Paare, Waben-Regen.

## Before publishing

- Impressum and Datenschutzerklärung page (a public German site needs them).
- Plan 1, task 12: whole-branch review, push to GitHub, enable GitHub Pages, playtest.
- Review the OpenMoji licence (CC BY-SA 4.0) for the credits screen and derived colouring pages.

## Review findings, deferred (minor, from the whole-branch review)

Fixed already (also: pricking level 2 dots are now 64 px, a sweep e2e checks all games and levels for >= 64 px targets, and the stage test can really fail): no Web Audio no longer blocks the start button or hangs speech; mashing the colouring check button; Tab+Enter leaving a game; saves with reactive proxies; backup of an unreadable save; stricter import validation (progress entries, colouring PNG); a warning when importing while saving is off; failed clips are retried; caption texts are bundled into the app instead of fetched.
Still open from the review: Safari support for Ogg/Opus (needs a second audio format) was not tested.

- Colouring memory: fixed (fill reuses buffers and reads only the region's box, `willReadFrequently`, saves after 1.5 s and on page leave).
- Small code issues: fixed (dead `slice` branch in `Balloons.svelte`, a mouse hint-glow timer could switch off a newer glow, the modifier comment in `letter-hunt/logic.ts`, beads free mode now gives a star only for a changed picture).
- Not judged by the reviewer: two-line captions over game content (needs screenshots), Ogg/Opus decoding in Safari/Firefox, SVG-to-canvas tainting outside Chromium, whether a 3 s hold is a strong enough parent gate.

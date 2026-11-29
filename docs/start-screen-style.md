# Start screen picture

`public/images/start.webp` (1600 x 1000, WebP q82, about 180 KB) is the whole start screen of both colour schemes: one painting with the title "Mara spielt", the girl standing on a big round play button and her play world around her. `src/app/Start.svelte` shows it as the background and lays a transparent round button over the painted one (animated: two golden rings swell out of it and a shine sweeps across it; both stop with `prefers-reduced-motion`) (centre 789 / 748, radius 194 px on the stage; change these numbers when the picture is replaced).

- Style: the avatar's style (hand-painted Ghibli-like, simplified, soft watercolour, thin soft brown outline), pastel pink sky with a rainbow, green meadow, unicorn, sunflower, hot-air balloon, tractor and farmhouse in the distance. Same picture for pink and blue.
- Made with Codex image_gen from the avatar picture (`tmp/start-scene/`, git-ignored): scene 1 in the painting style of scene 2, then the lettering "Mara spielt" in pastel letters added (variant t2). Check the spelling of any lettering after every new render.
- The 16:9 render is cropped to 16:10 at the sides (about 88 px each); keep title, unicorn and button inside the safe area.
- Replacing it: render, crop to 1600 x 1000, save as WebP, measure the button circle and update `Start.svelte`.

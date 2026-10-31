# mara-spielt

Simple games and learning activities for children around 4 years old. German UI and speech; static site, no accounts, no tracking.

## Requirements

Docker and git. Nothing else is installed on the host; all tooling runs in a container via `./dev`.

## Commands

```sh
./dev npm ci                  # install dependencies (once)
./dev serve                   # dev server → http://localhost:5173/mara-spielt/
./dev npm test                # unit tests
./dev npm run e2e             # end-to-end tests (Playwright, Chromium)
./dev npm run build           # static build into dist/
./dev python3 scripts/...     # content scripts (speech, images)
```

## Docs

- Design: `docs/superpowers/specs/2026-10-31-mara-spielt-design.md`
- Plans: `docs/superpowers/plans/`

## Content and licences

- Pictures: OpenMoji (CC BY-SA 4.0), see `public/images/ATTRIBUTION.md`.
- Speech: generated with Piper TTS and the `de_DE-thorsten-medium` voice (Thorsten Müller; check the voice's licence on the [piper-voices](https://huggingface.co/rhasspy/piper-voices) page before redistributing).
- Font: Fredoka (SIL OFL).

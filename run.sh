#!/usr/bin/env bash
# Start the dev server (uses the Nix dev shell if node is not installed).
cd "$(dirname "$0")" || exit 1
if command -v npm >/dev/null 2>&1; then
  exec npm run dev
else
  exec nix --extra-experimental-features 'nix-command flakes' develop --command npm run dev
fi

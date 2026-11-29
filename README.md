# 24 Doors, All Yours

A hand-illustrated Savannah advent calendar for December 2026. Calendar days unlock at midnight Eastern time.

## Local preview

With Node 22 or newer, run `npm test` and `npm run build`. Start the preview with `npm start` and open http://localhost:4173. Set the same runtime configuration as production in your environment before running the preview. For a local-only passphrase and session key, use values you would never use in production.

## Runtime setup

Set `ADVENT_PASSPHRASE`, `ADVENT_SESSION_KEY`, and `ADVENT_REVEALS` as hosting secrets. Use a randomly generated high-entropy session key and passphrase. `ADVENT_REVEALS` is a JSON array of 24 entries in date order. Each entry is an array containing the shop name, gift title, and directions, in that order. Changing a surprise means updating the secret and redeploying. Keep actual surprises, personal files, and credentials out of Git.

The build emits a self-contained Worker at `dist/server/index.js`. It serves the public artwork and shell, checks a signed cookie for calendar requests, and gates each storefront asset and reveal by date. See [PREP.md](PREP.md) for the real-world checklist.

## GitHub Pages preview

The Pages workflow publishes an interactive demo with all 24 doors reachable and sample copy. It uses the original artwork and audio. The private calendar continues to run on its Worker, which enforces access and opening times server-side.

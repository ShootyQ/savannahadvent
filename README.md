# 24 Doors, All Yours

A hand-illustrated Savannah advent calendar for December 2026. Calendar days unlock at midnight Eastern time.

## Local preview

With Node 22 or newer, run `npm test` and `npm run build`. Start the preview with `npm start` and open http://localhost:4173. Set the same runtime configuration as production in your environment before running the preview. For a local-only passphrase and session key, use values you would never use in production.

## Runtime setup

Set `ADVENT_PASSPHRASE`, `ADVENT_SESSION_KEY`, `ADVENT_WELCOME`, and `ADVENT_REVEALS` as hosting secrets. `ADVENT_WELCOME` is a JSON object with a `heading`, a `paragraphs` array, and a `signature`. Use a randomly generated high-entropy session key and passphrase. `ADVENT_REVEALS` is a JSON array of 24 entries in date order. Each entry is an array containing the shop name, gift title, and directions, in that order. An optional fourth item selects the numbered building and its artwork. Changing a surprise means updating the secret and redeploying. Keep actual surprises, personal files, and credentials out of Git.

Optional `ADVENT_TEASERS` holds a private schedule with an ISO timestamp in `expires` and a chronological `messages` array of `{at, text}` objects. The signed-in calendar displays the most recent active hint.

The build emits a self-contained Worker at `dist/server/index.js`. The password screen and its soundtrack are available to anyone with the hosted link. The Worker requires a signed cookie for the welcome card, town, and reveal routes, and gates each storefront asset and reveal by date. The cookie remembers the same browser for one year. See [PREP.md](PREP.md) for the real-world checklist.

## GitHub Pages preview

The Pages workflow publishes an interactive demo with a generic welcome card and one sample door. It uses the original artwork and audio. The private calendar continues to run on its Worker, which enforces access and opening times server-side.

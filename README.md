# Fieldwork

Two working prototypes built for NESCA Global's Founding Engineer Round 1 screening task.

## Live demos

- [Nearby Marketplace](https://fieldwork-nesca-premitha.bigjade16.chatgpt.site/marketplace)
- [Topic Discovery Feed](https://fieldwork-nesca-premitha.bigjade16.chatgpt.site/feed)

The marketplace uses Geoapify for location autocomplete and nearby business search. The feed combines Hacker News (Algolia) and DEV Community (Forem API) in a unified, time-sorted feed.

## Run locally

Requires Node.js 22+ and internet access. No npm dependencies are required.

1. Copy `.env.example` to `.env` and set your own `GEOAPIFY_API_KEY`. Never commit the real key.
2. Run `npm run dev`.
3. Open http://localhost:3000/marketplace or http://localhost:3000/feed.
4. Run `npm test` to build and execute automated tests.

The build generates a standalone Cloudflare Worker module at `dist/server/index.js`; the development adapter serves the same Worker locally. Set the Geoapify key as a secret in a hosted environment. The GitHub source copy uses a flat structure for straightforward local setup; the deployed versions use the same application logic and UI assets.

## Implementation

- `index.html`, `app.js`, `style.css`: responsive UI, autocomplete, validation and progressive results.
- `core.mjs`: validation, normalization, categories, distance and feed helpers.
- `worker.mjs`: API routes, provider calls, caching, timeouts and partial failure handling.
- `build.mjs`, `dev.mjs`: build and local HTTP adapter.
- `test.mjs`, `core.test.mjs`: Worker and core checks.

## Limitations

Distance is straight-line, not travel time. Business metadata depends on provider coverage. The feed is article-first and platform-specific search semantics differ. Local browser checks and earlier real API checks were completed; a final externally accessible hosted browser run is still required. AI assistance was used for planning, implementation, review and testing.

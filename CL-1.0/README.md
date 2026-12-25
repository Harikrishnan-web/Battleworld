# Battleworld
## Run locally (Node 20.6+)
`cp .env.example .env`, edit it, set `ALLOWED_ORIGIN=http://localhost:8787`, then `node --env-file=.env backend/server.js` and open http://localhost:8787.
Without an API key it runs in a labelled MOCK mode.

## Deploy
1. Backend: an always-on Node host (Render, Railway, Fly.io or a VM), **one instance**, start command `npm start`.
2. Storage: attach a persistent disk and set `DATA_FILE` to a path on it. No separate database is used.
3. Secrets: set `ANTHROPIC_API_KEY`, `ADMIN_TOKEN` (32+ random characters) and `ALLOWED_ORIGIN` (`https://NAME.github.io`, no path) in the host's secret settings.
4. Frontend: set `apiUrl` in `config.js` to the backend's HTTPS URL, push to GitHub, enable Pages from the repository root.
5. Admin: enter `ADMIN_TOKEN` in the GOD console.

## Cost and limits
Hosting with a disk and API use are usually paid; check current prices before enabling. `maxCallsPerDay` and `decisionMs` in `config.js` cap AI use. The count resets daily (UTC). Behind a proxy, the GOD rate limit is shared by all callers.

## Extend
New resident: add a file in `agents/`, list it in `server.js`, add a chamber in `environment.js`. New GOD event: add a rule in `god.js`.

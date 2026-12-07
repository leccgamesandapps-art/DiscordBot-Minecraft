# Project notes

## Run / test
- Discord bot: `npm start` (entry `bot.js`). Requires `DISCORD_TOKEN` + `BACKEND_URL`/`BACKEND_API_KEY` in `.env`.
- Backend: `npm run start:backend` (binds 127.0.0.1:8080). Requires `BACKEND_API_KEY`.
- Tests: `npm test` = `node --test backend/test/link.test.js`. Note: `node --test backend/test/` (directory form) does NOT resolve here — pass the file path.

## Pitfalls
- Backend uses SQLite (`better-sqlite3`) by default; set `DATABASE_URL` for PostgreSQL. Schema auto-creates on boot.
- Discord IDs must be 15–25 digits (validation regex) — tests use realistic 18-digit IDs.
- The Bedrock addon stores backend URL + API key as world dynamic properties (`/cd setup`), not in addon files; it needs the Script API + Server Net experimental toggles.
- Code hashing: DB stores SHA-256 of codes, never plaintext. The addon sends the plaintext code; the backend hashes it.

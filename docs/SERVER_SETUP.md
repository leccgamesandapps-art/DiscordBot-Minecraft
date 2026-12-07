# Server Setup

## Backend (REST API)

The backend is a Node.js/Express service. It binds to `127.0.0.1:8080` by default.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `BACKEND_API_KEY` | yes | Server-to-server secret; shared with the bot and addon. |
| `BACKEND_PORT` | no | Port (default 8080). |
| `DATABASE_URL` | no | PostgreSQL connection string. If unset, SQLite is used. |
| `SQLITE_PATH` | no | SQLite file path (default `./backend/data/links.db`). |

### Endpoints

All `/api/*` endpoints require the `X-API-Key` header.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Health check (public). |
| POST | `/api/link/request` | Discord bot creates a pending link + code. |
| POST | `/api/link/complete` | Minecraft addon submits code + identity. |
| GET | `/api/link/status` | Status lookup (by `discordId`+`guildId` or `xuid`). |
| POST | `/api/link/verify` | Discord bot confirms a completed link. |
| POST | `/api/link/disconnect` | Remove link + invalidate pending codes. |
| GET | `/api/guild/:guildId/config` | Read guild role config. |
| PUT | `/api/guild/:guildId/config` | Set guild role name. |

### Database schema

Tables: `links`, `guild_config`, `audit_logs`. Schema auto-creates on boot. See `backend/src/db/sqlite-store.js` and `postgres-store.js`.

### HTTPS in production

Terminate TLS at a reverse proxy (nginx, Caddy, Traefik) in front of the backend. The addon and bot should target the `https://` URL.

### Rate limiting

In-memory token bucket: 120 requests per 60 seconds per IP on `/api/*`. Adjust in `backend/src/middleware/rateLimit.js`.<|end|><|start|>write_file to=assistant<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="path">
docs/API_DOCUMENTATION.md
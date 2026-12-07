# DiscordBot-Minecraft

A complete Discord bot that links **Discord users to Minecraft Bedrock players**.
Java Edition is **not** supported.

The flow is two-sided:

1. In Discord, a user runs `/cm connect "Steve"`. The bot privately shows a
   **5-minute, single-use connection code**.
2. In Minecraft Bedrock, the actual player runs `/cd connect "CODE"`. The addon
   sends the **authenticated** gamertag + XUID to the backend.
3. The backend validates everything (code exists / not expired / not used /
   gamertag matches / identity is authenticated) and, on success, marks the
   account connected.
4. The user runs `/cm verify` in Discord to receive the **Minecraft** role.

---

## Architecture

```
┌──────────────┐   HTTPS + X-API-Key   ┌──────────────────┐
│ Discord bot  │ ─────────────────────► │  Backend (REST)  │
│ discord-bot/ │                        │  backend/         │
└──────────────┘                        │  SQLite / Postgres│
                                        └────────▲─────────┘
┌───────────────────────┐                        │
│ MC Bedrock addon      │ ───────────────────────┘
│ minecraft-bedrock-    │   HTTPS + X-API-Key + code
│ addon/behavior_pack/  │   + authenticated gamertag/XUID
└───────────────────────┘
```

---

## Project structure

```
DiscordBot-Minecraft/
├── bot.js                      # Discord bot launcher (npm start)
├── package.json
├── .env.example
├── discord-bot/
│   └── src/
│       ├── index.js            # client setup + login
│       ├── config.js
│       ├── commands/           # connect, view, verify, disconnect, help
│       ├── events/             # ready, interactionCreate
│       ├── services/           # backend REST client, role service
│       └── utils/embed.js
├── backend/
│   ├── src/
│   │   ├── index.js            # server entry (npm run start:backend)
│   │   ├── app.js              # Express app factory
│   │   ├── routes/link.js      # /api/link/* endpoints
│   │   ├── middleware/         # auth, rate limit, validation
│   │   ├── db/                 # SQLite + PostgreSQL stores
│   │   └── security/codes.js   # code gen + hashing
│   └── test/link.test.js       # automated tests
├── minecraft-bedrock-addon/
│   └── behavior_pack/          # manifest.json + scripts/main.js
├── docs/ARCHITECTURE.md
└── README.md
```

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# edit .env
```

Key variables:

| Variable | Purpose |
| --- | --- |
| `DISCORD_TOKEN` | Discord bot token |
| `BACKEND_URL` | Backend base URL (HTTPS in production) |
| `BACKEND_API_KEY` | Shared secret used by both bot and backend (must match) |
| `DISCORD_ROLE_NAME` | Default role to assign after verification (default `Minecraft`) |
| `GUILD_ROLE_OVERRIDES` | Optional JSON map `{"guildId":"RoleName"}` for per-guild roles |
| `DATABASE_URL` | PostgreSQL connection string. **Leave unset for SQLite (local dev)** |
| `SQLITE_PATH` | SQLite file path (default `./backend/data/links.db`) |

### 3. Start the backend

```bash
npm run start:backend
```

- SQLite is used automatically when `DATABASE_URL` is unset (local dev).
- For production, set `DATABASE_URL` and the schema is auto-created on boot.

### 4. Start the Discord bot

```bash
npm start
```

The bot registers its slash commands globally on startup.

> **Discord setup:** create an application at
> <https://discord.com/developers/applications>, add a bot, and invite it with
> the **Manage Roles** permission (needed to assign the Minecraft role). Create
> a role named `Minecraft` (or your configured name) in your server.

### 5. Install the Minecraft Bedrock addon

1. Copy the `minecraft-bedrock-addon/behavior_pack/` folder into your world's
   `behavior_packs/` directory (or import it as a behavior pack).
2. Enable the **Beta APIs / Script API** and **Server Net** experimental
   toggles for the world.
3. Join the world as an operator and configure the backend once:

   ```
   /cd setup http://your-backend:8080 your_api_key
   ```

   The backend URL and API key are stored as **world dynamic properties** — they
   are never written into the distributed addon files.

---

## Usage

| Discord command | Action |
| --- | --- |
| `/cm connect <gamertag>` | Start linking; shows a private connection code |
| `/cm view` | Show link status |
| `/cm verify` | Confirm a completed link and claim the Minecraft role |
| `/cm disconnect` | Unlink (with confirmation) |
| `/cm help` | List commands |

| Minecraft command | Action |
| --- | --- |
| `/cd connect "<code>"` | Complete the link from the authenticated player |
| `/cd setup <url> <apikey>` | Operator-only backend configuration |

---

## Backend API

All `/api/*` endpoints require the `X-API-Key` header.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/link/request` | Create a pending request; returns the code to the bot |
| `POST` | `/api/link/complete` | Validate code + gamertag + XUID; complete the link |
| `GET` | `/api/link/status?discordId=&guildId=` | Status lookup (never reveals the code) |
| `POST` | `/api/link/verify` | Confirm a completed link |
| `POST` | `/api/link/disconnect` | Remove link + invalidate pending codes |
| `GET` | `/health` | Health check (public) |

---

## Security

- Codes are cryptographically random (9 chars) and **hashed (SHA-256)** in the DB.
- 5-minute expiration, single-use, **atomically consumed** in a transaction.
- Gamertag matching is case-insensitive; the original display name is preserved.
- The Minecraft identity (gamertag + XUID) comes from the **authenticated
  server-side player**, never from user-supplied text.
- Duplicate account prevention (one connected link per Discord account / XUID).
- Server-to-server API-key auth, rate limiting, input validation, HTTPS.
- Secrets live in `.env` / world dynamic properties — never in distributed files.

---

## Testing

```bash
npm test
```

Covers: successful linking, wrong gamertag, wrong code, expired code, reused
code, duplicate account, and missing API key.

---

## Production notes

- Use PostgreSQL (`DATABASE_URL`) and HTTPS in front of the backend.
- Run the bot and backend as separate processes (e.g. systemd).
- Rotate `BACKEND_API_KEY` regularly; keep it out of version control.

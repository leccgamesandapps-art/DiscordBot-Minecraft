# Architecture

## Components

### 1. Discord bot (`discord-bot/`)
- **`src/commands/`** — slash commands (`connect`, `view`, `verify`,
  `disconnect`, `help`).
- **`src/events/`** — `ready` (registers commands via REST) and
  `interactionCreate` (dispatches commands + handles the disconnect confirm
  button).
- **`src/services/backend.js`** — thin REST client for the backend, sending
  `X-API-Key` on every call.
- **`src/services/role.js`** — resolves the role name (per-guild override or
  default), checks the **Manage Roles** permission and **role hierarchy**, and
  assigns/removes the role idempotently.
- All replies that contain codes are **ephemeral** — never public.

### 2. Backend (`backend/`)
- **`src/app.js`** — Express app factory. The store is injected, so tests can
  run against SQLite.
- **`src/routes/link.js`** — the five linking endpoints.
- **`src/middleware/`** — API-key auth, fixed-window rate limiting, validation.
- **`src/db/`** — `SqliteStore` (local dev, `better-sqlite3`) and
  `PostgresStore` (production, `pg`), sharing the same async interface.
- **`src/security/codes.js`** — random code generation, SHA-256 hashing,
  gamertag normalization, expiration.

### 3. Minecraft Bedrock addon (`minecraft-bedrock-addon/`)
- Behavior-pack script module using `@minecraft/server` and
  `@minecraft/server-net`.
- Intercepts `/cd connect "<code>"` via `beforeEvents.chatSend`, cancels the
  default chat, and posts the **authenticated** `player.name` (gamertag) and
  `player.id` (XUID) to the backend.
- Backend URL + API key are stored as world dynamic properties via the
  operator-only `/cd setup` command — never in the addon files.

## Linking state machine

```
        /cm connect "Steve"            /cd connect "CODE"
Discord ────────────────────► PENDING ────────────────────► CONNECTED
                                   │                             │
                                   │ (5 min / single-use)        │ /cm verify -> role
                                   ▼                             ▼
                              expires/used                   linked + role
```

## Atomic code consumption

`claimAndComplete` runs inside a transaction (`BEGIN IMMEDIATE` in SQLite,
`SELECT ... FOR UPDATE` in PostgreSQL):

1. Look up the code by hash.
2. Reject if missing, already used, expired, gamertag mismatch, or no XUID.
3. Otherwise mark used + CONNECTED in the same transaction.

This makes concurrent replay attacks impossible.

## Database schema (`links`)

| Column | Purpose |
| --- | --- |
| `discord_id`, `guild_id` | Discord identity |
| `requested_gamertag` | Normalized (lowercased) requested tag |
| `actual_gamertag` | Authenticated tag from Minecraft (original case) |
| `xuid` | Authenticated Minecraft player identifier |
| `status` | `PENDING` / `CONNECTED` |
| `pending_code_hash` | SHA-256 of the code (never plaintext) |
| `expires_at` | Expiration timestamp |
| `code_used` | Single-use flag |
| `created_at`, `connected_at` | Timestamps |

Unique partial indexes enforce one connected link per Discord account and per XUID.

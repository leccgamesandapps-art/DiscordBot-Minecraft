# Installation

This guide covers installing all three components of DiscordBot-Minecraft: the backend API, the Discord bot, and the Minecraft Bedrock Behavior Pack.

## Prerequisites

- **Node.js** 18 or newer (`node --version`).
- **npm** (comes with Node).
- A **Discord application** with a bot token ([DISCORD_SETUP.md](./DISCORD_SETUP.md)).
- A **Minecraft Bedrock Dedicated Server** ([MINECRAFT_SETUP.md](./MINECRAFT_SETUP.md)).
- Optional: **PostgreSQL** for production (SQLite is used by default).

## 1. Backend API

```bash
cd /workspace
cp .env.example .env
# Edit .env and set at least:
#   BACKEND_API_KEY=<a long random secret>
#   BACKEND_PORT=8080
npm install
npm run start:backend
```

The backend binds to `127.0.0.1:8080` by default and auto-creates the SQLite schema on boot. Set `DATABASE_URL=postgres://...` in `.env` to use PostgreSQL instead.

Health check:

```bash
curl http://127.0.0.1:8080/health
# {"ok":true}
```

## 2. Discord Bot

The bot shares the project root `package.json`. Configure `.env`:

```
DISCORD_TOKEN=<your bot token>
BACKEND_URL=http://127.0.0.1:8080
BACKEND_API_KEY=<same secret as backend>
DISCORD_ROLE_NAME=Minecraft
```

Start:

```bash
npm start
```

The bot registers the slash commands `connect`, `view`, `verify`, `disconnect`, `help` on startup.

## 3. Minecraft Bedrock Behavior Pack

1. Build the `.mcpack`:

   ```bash
   npm run package:addon
   ```

   This writes `dist/DiscordLink.mcpack`.

2. Install it on the dedicated server (see [MINECRAFT_SETUP.md](./MINECRAFT_SETUP.md) and [SERVER_SETUP.md](./SERVER_SETUP.md)).

3. Enable the **Script API** and **Server Net** experimental toggles in the world.

4. Configure the backend once in-game (operator only):

   ```
   /cd setup http://your-backend:8080 your_api_key
   ```

## 4. Run the tests

```bash
npm test
```

All 17 tests should pass. See [TESTING.md](./TESTING.md) for details.
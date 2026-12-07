# Discord Link — Minecraft Bedrock Behavior Pack

Connects Bedrock players to Discord accounts. When a player runs
`/cd connect "<code>"`, the addon submits the code together with the **authenticated
server-side player identity** (gamertag + XUID) to the backend. The backend validates
the code, expiry, single-use status, and that the gamertag matches the one requested
in Discord.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Behavior pack manifest (data + script module). |
| `scripts/main.js` | Script module entry point (imports `commands.js`). |
| `scripts/commands.js` | Chat command handlers (`/cd connect`, `/cd view`, `/cd help`, `/cd setup`). |
| `scripts/api.js` | HTTP client (uses `@minecraft/server-net`). |
| `scripts/config.js` | Reads backend URL + API key from world dynamic properties. |

## Networking note (important)

This addon uses the official **`@minecraft/server-net`** module to make HTTP requests.
This is the only supported way to make arbitrary outbound HTTP from a Bedrock script
module. It requires:

- **Script API** experimental toggle **enabled**.
- **Server Net** experimental toggle **enabled**.

If your Bedrock Dedicated Server version does not support `@minecraft/server-net`,
the addon cannot call the backend directly. In that case the supported alternative is a
server-side bridge (see `docs/SERVER_SETUP.md`). No backend secrets are embedded in
these files — the operator configures the backend URL + API key once via `/cd setup`.

## Operator setup (once per world)

```
/cd setup http://your-backend:8080 your_api_key
```

Only operators can run this. It stores the values as world dynamic properties.

## Player usage

```
/cd connect "ABC123XYZ"
/cd view
/cd help
```

## Packaging

From the project root:

```
npm run package:addon
```

This writes `dist/DiscordLink.mcpack` (a ZIP of this behavior pack).

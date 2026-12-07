# Discord Setup

## 1. Create the application

1. Go to https://discord.com/developers/applications and click **New Application**.
2. Name it (e.g. "DiscordBot-Minecraft") and click **Create**.
3. Open the **Bot** tab → **Add Bot** → **Yes, do it!**
4. Under **Token**, click **Reset Token** and copy the token. Put it in `.env` as `DISCORD_TOKEN`.
5. **Do not** commit the token. It is already in `.gitignore` via `.env`.

## 2. Required bot permissions

When generating an invite URL (OAuth2 → URL Generator), select the `bot` and `applications.commands` scopes and these permissions:

- Manage Roles
- Send Messages
- Use Application Commands
- View Channels

**Do not** grant Administrator.

## 3. Role hierarchy

In your Discord server:

1. Create a role named **Minecraft** (or set a custom name via `DISCORD_ROLE_NAME` / guild config).
2. The bot's own role must be **positioned above** the Minecraft role in the role list, otherwise it cannot assign it.
3. Grant the bot the Manage Roles permission (see above).

## 4. Slash commands

On startup the bot registers these commands globally:

- `/cm connect <gametag>` — start a link request (ephemeral response with the code).
- `/cm view` — show link status.
- `/cm verify` — confirm the link and assign the Minecraft role.
- `/cm disconnect` — remove the link (asks for confirmation).
- `/cm help` — list commands.

## 5. Multi-guild role configuration

By default every guild uses the `Minecraft` role. To override per guild, set `GUILD_ROLE_OVERRIDES` in `.env`:

```
GUILD_ROLE_OVERRIDES={"123456789012345678":"MC Player"}
```

Or use the backend endpoint `PUT /api/guild/:guildId/config` with `{ "roleName": "MC Player" }`.

## 6. Security notes

- The bot never posts connection codes in public channels — they are always sent as ephemeral responses.
- The backend API key is stored in `.env` and never shipped to the Minecraft addon.
- Discord IDs and XUIDs are stored as strings in the database.
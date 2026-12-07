# Minecraft Bedrock Setup

## 1. Dedicated server

Target: **Minecraft Bedrock Dedicated Server**. The addon uses the official Script API and `@minecraft/server-net`.

Recommended `server.properties` (do not overwrite unrelated settings):

```
online-mode=true
allow-list=false
max-players=10
default-player-permission-level=member
```

## 2. Enable experimental toggles

In the world's `world_behavior_packs.json` and world settings, enable:

- **Script API** (Beta APIs)
- **Server Net**

Without these, the addon cannot make outbound HTTP requests.

## 3. Install the behavior pack

1. Build the pack:

   ```bash
   npm run package:addon
   ```

   This produces `dist/DiscordLink.mcpack`.

2. Copy the unpacked `minecraft-addon/` folder (or import the `.mcpack`) into the server's `behavior_packs/` directory.

3. Reference it in the world's `world_behavior_packs.json`:

   ```json
   [
     {
       "pack_id": "5f6b7a3e-9a1c-4f2d-8e0b-1c2d3e4f5a6b",
       "version": [1, 0, 0]
     }
   ]
   ```

4. Restart the server.

## 4. Configure the backend (operator only)

In-game, as an operator:

```
/cd setup http://your-backend:8080 your_api_key
```

This stores the backend URL and API key as world dynamic properties — they are **never** embedded in the addon files.

## 5. Player commands

```
/cd connect "ABC123XYZ"   # link account
/cd view                  # show link status
/cd help                  # show help
```

## 6. How identity is obtained

When a player runs `/cd connect "<code>"`, the addon reads `player.name` (the authenticated gamertag) and `player.id` (the authenticated XUID) directly from the server-side player object. The player cannot override these values through the command text. The backend then verifies the code, expiry, single-use status, and that the gamertag matches the one requested in Discord.

## 7. Limitations

- If your Bedrock Dedicated Server version does not support `@minecraft/server-net`, the addon cannot call the backend directly. In that case, implement a server-side bridge (see [SERVER_SETUP.md](./SERVER_SETUP.md)) and document its limitations. No backend secrets are ever placed inside the Behavior Pack.
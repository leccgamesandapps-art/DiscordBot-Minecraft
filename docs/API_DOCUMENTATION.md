# API Documentation

All `/api/*` endpoints require the `X-API-Key` header matching `BACKEND_API_KEY`.

## POST /api/link/request

Create a pending link request.

**Body:**
```json
{ "discordId": "123456789012345678", "guildId": "987654321098765432", "requestedGamertag": "Steve" }
```

**Response 201:**
```json
{ "status": "PENDING", "code": "ABC123XYZ", "expiresAt": 1700000000000, "message": "Enter this command in Minecraft Bedrock: /cd connect \"ABC123XYZ\"" }
```

**Errors:** 400 (validation), 409 (already_connected).

## POST /api/link/complete

Submit the code + authenticated player identity (called by the addon).

**Body:**
```json
{ "code": "ABC123XYZ", "gamertag": "Steve", "xuid": "2535400000000001" }
```

**Response 200:**
```json
{ "status": "CONNECTED", "link": { "discordId": "...", "actualGamertag": "Steve", "xuid": "...", "connectedAt": "..." } }
```

**Errors:** 400 (validation), 422 (invalid_code / code_already_used / code_expired / gamertag_mismatch / missing_xuid).

## GET /api/link/status

Status lookup. Query by `discordId`+`guildId` OR by `xuid`.

**Response 200:**
```json
{
  "discordId": "...", "guildId": "...", "requestedGamertag": "Steve",
  "actualGamertag": "Steve", "status": "CONNECTED", "createdAt": "...",
  "connectedAt": "...", "xuid": "...", "pendingCodeStatus": "none"
}
```

**Errors:** 404 (no_link).

## POST /api/link/verify

Confirm a completed link before role assignment.

**Body:** `{ "discordId": "...", "guildId": "..." }`

**Response:** `{ "verified": true, "link": { ... } }` or `{ "verified": false, "message": "..." }`.

## POST /api/link/disconnect

Remove the link and invalidate pending codes.

**Body:** `{ "discordId": "...", "guildId": "..." }`

**Response:** `{ "disconnected": true, "removed": 1 }`.

## GET /api/guild/:guildId/config

Read role config. Returns `{ "guildId": "...", "roleName": "Minecraft" }`.

## PUT /api/guild/:guildId/config

Set role name. Body: `{ "roleName": "MC" }`. Returns the updated config.
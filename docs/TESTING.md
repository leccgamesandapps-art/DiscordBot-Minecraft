# Testing

## Automated tests

Run all tests:

```bash
npm test
```

This executes `node --test backend/test/link.test.js backend/test/role.test.js`.

### link.test.js (11 tests)

1. **successful linking flow** — request → complete → verify. Case-insensitive gamertag match.
2. **rejects wrong gamertag** — `Steve` requested, `Alex` actual → `gamertag_mismatch`.
3. **rejects wrong code** — unknown code → `invalid_code`.
4. **rejects expired code** — force `expires_at` into the past → `code_expired`.
5. **rejects reused code** — second `/complete` with the same code → `code_already_used`.
6. **rejects duplicate connected account** — second request for the same Discord user → 409 `already_connected`.
7. **generates secure connection codes** — 100 codes, all match `^[A-Z2-9]{9}$`, >90 unique.
8. **status lookup by XUID** — in-game `/cd view` path.
9. **disconnect** — removes link, subsequent status → 404.
10. **guild role configuration** — PUT/GET round-trip.
11. **requires API key** — request without key → 401.

### role.test.js (6 tests)

1. Assigns the Minecraft role when permissions + hierarchy allow.
2. Prevents duplicate role assignment.
3. Rejects when bot lacks Manage Roles permission.
4. Rejects when the role is above the bot's highest role.
5. Rejects when the role does not exist.
6. Removes the role on disconnect.

## Manual end-to-end test on a real server

1. Start the backend: `npm run start:backend`.
2. Start the bot: `npm start`.
3. In Discord: `/cm connect gametag:Steve` → receive a private code.
4. In Minecraft Bedrock (as the player "Steve"): `/cd connect "CODE"`.
5. In Discord: `/cm verify` → the Minecraft role should be assigned.
6. In Discord: `/cm view` → shows connected status + gamertag + date.
7. In Minecraft: `/cd view` → shows connected status.
8. In Discord: `/cm disconnect` → confirm → role removed, link gone.

### Negative manual tests

- Run `/cd connect "CODE"` as a different gamertag (e.g. "Alex") → expect `Gamertag mismatch`.
- Reuse the same code → expect `code already used`.
- Wait 5+ minutes then connect → expect `code expired`.
- Use a random 9-char code → expect `invalid code`.
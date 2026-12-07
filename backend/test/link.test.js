'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { once } = require('node:events');

// Configure auth before requiring the app/config chain.
process.env.BACKEND_API_KEY = 'test-secret-key';

const { SqliteStore } = require('../src/db/sqlite-store');
const { createApp } = require('../src/app');
const { hashCode, generateCode } = require('../src/security/codes');

let store;
let server;
let base;

function authHeaders() {
  return { 'content-type': 'application/json', 'x-api-key': 'test-secret-key' };
}

async function api(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: authHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  return { status: res.status, data };
}

before(async () => {
  store = new SqliteStore(':memory:');
  const app = createApp(store);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await store.close();
});

async function makeRequest(gamertag = 'Steve', discordId = '123456789012345678', guildId = '987654321098765432') {
  return api('POST', '/api/link/request', {
    discordId,
    guildId,
    requestedGamertag: gamertag,
  });
}

test('successful linking flow (request -> complete -> verify)', async () => {
  const req = await makeRequest('Steve');
  assert.strictEqual(req.status, 201);
  assert.strictEqual(req.data.status, 'PENDING');
  assert.ok(req.data.code && /^[A-Z2-9]{9}$/.test(req.data.code));

  const complete = await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'steve', // case-insensitive match
    xuid: '2535400000000001',
  });
  assert.strictEqual(complete.status, 200);
  assert.strictEqual(complete.data.status, 'CONNECTED');
  assert.strictEqual(complete.data.link.actualGamertag, 'steve');

  const verify = await api('POST', '/api/link/verify', {
    discordId: '123456789012345678',
    guildId: '987654321098765432',
  });
  assert.strictEqual(verify.status, 200);
  assert.strictEqual(verify.data.verified, true);
  assert.strictEqual(verify.data.link.actualGamertag, 'steve');
});

test('rejects wrong gamertag', async () => {
  const req = await makeRequest('Steve', '222222222222222222', '987654321098765432');
  const complete = await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'Alex',
    xuid: '2535400000000002',
  });
  assert.strictEqual(complete.status, 422);
  assert.strictEqual(complete.data.error, 'gamertag_mismatch');
});

test('rejects wrong code', async () => {
  await makeRequest('Steve', '333333333333333333', '987654321098765432');
  const complete = await api('POST', '/api/link/complete', {
    code: 'ZZZZZZZZZ',
    gamertag: 'Steve',
    xuid: '2535400000000003',
  });
  assert.strictEqual(complete.status, 422);
  assert.strictEqual(complete.data.error, 'invalid_code');
});

test('rejects expired code', async () => {
  const req = await makeRequest('Steve', '444444444444444444', '987654321098765432');
  // Force expiration on the pending record.
  store.db
    .prepare('UPDATE links SET expires_at = ? WHERE pending_code_hash = ?')
    .run(Date.now() - 1000, hashCode(req.data.code));
  const complete = await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'Steve',
    xuid: '2535400000000004',
  });
  assert.strictEqual(complete.status, 422);
  assert.strictEqual(complete.data.error, 'code_expired');
});

test('rejects reused code', async () => {
  const req = await makeRequest('Steve', '555555555555555555', '987654321098765432');
  const first = await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'Steve',
    xuid: '2535400000000005',
  });
  assert.strictEqual(first.status, 200);

  const second = await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'Steve',
    xuid: '2535400000000006',
  });
  assert.strictEqual(second.status, 422);
  assert.strictEqual(second.data.error, 'code_already_used');
});

test('rejects duplicate connected account', async () => {
  const req = await makeRequest('Steve', '666666666666666666', '987654321098765432');
  await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'Steve',
    xuid: '2535400000000007',
  });
  const dup = await makeRequest('Steve', '666666666666666666', '987654321098765432');
  assert.strictEqual(dup.status, 409);
  assert.strictEqual(dup.data.error, 'already_connected');
});

test('generates secure connection codes', () => {
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    const code = generateCode();
    assert.match(code, /^[A-Z2-9]{9}$/);
    seen.add(code);
  }
  assert.ok(seen.size > 90, 'codes should be effectively unique');
});

test('status lookup by XUID (in-game /cd view)', async () => {
  const req = await makeRequest('Steve', '888888888888888888', '987654321098765432');
  await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'Steve',
    xuid: '2535400000000009',
  });

  const status = await api('GET', '/api/link/status?xuid=2535400000000009');
  assert.strictEqual(status.status, 200);
  assert.strictEqual(status.data.status, 'CONNECTED');
  assert.strictEqual(status.data.xuid, '2535400000000009');
  assert.strictEqual(status.data.pendingCodeStatus, 'none');
});

test('disconnect removes link and invalidates pending codes', async () => {
  const req = await makeRequest('Steve', '777777777777777777', '987654321098765432');
  await api('POST', '/api/link/complete', {
    code: req.data.code,
    gamertag: 'Steve',
    xuid: '2535400000000008',
  });

  let status = await api('GET', '/api/link/status?discordId=777777777777777777&guildId=987654321098765432');
  assert.strictEqual(status.data.status, 'CONNECTED');

  const disc = await api('POST', '/api/link/disconnect', {
    discordId: '777777777777777777',
    guildId: '987654321098765432',
  });
  assert.strictEqual(disc.status, 200);
  assert.strictEqual(disc.data.disconnected, true);

  status = await api('GET', '/api/link/status?discordId=777777777777777777&guildId=987654321098765432');
  assert.strictEqual(status.status, 404);
});

test('guild role configuration endpoint', async () => {
  const put = await api('PUT', '/api/guild/987654321098765432/config', { roleName: 'MC' });
  assert.strictEqual(put.status, 200);
  assert.strictEqual(put.data.roleName, 'MC');

  const get = await api('GET', '/api/guild/987654321098765432/config');
  assert.strictEqual(get.data.roleName, 'MC');
});

test('requires API key', async () => {
  const res = await fetch(base + '/api/link/status?discordId=1&guildId=2', { headers: { 'content-type': 'application/json' } });
  assert.strictEqual(res.status, 401);
});

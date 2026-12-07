'use strict';

const { Pool } = require('pg');
const { normalizeGamertag } = require('../security/codes');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS links (
  id BIGSERIAL PRIMARY KEY,
  discord_id TEXT NOT NULL,
  guild_id TEXT NOT NULL,
  requested_gamertag TEXT NOT NULL,
  actual_gamertag TEXT,
  xuid TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  pending_code_hash TEXT,
  expires_at BIGINT,
  code_used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  connected_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_links_discord ON links(discord_id, guild_id);
CREATE INDEX IF NOT EXISTS idx_links_code ON links(pending_code_hash);
CREATE UNIQUE INDEX IF NOT EXISTS uq_links_connected ON links(discord_id, guild_id) WHERE status = 'CONNECTED';
CREATE UNIQUE INDEX IF NOT EXISTS uq_xuid_connected ON links(xuid) WHERE status = 'CONNECTED' AND xuid IS NOT NULL;

CREATE TABLE IF NOT EXISTS guild_config (
  guild_id TEXT PRIMARY KEY,
  role_name TEXT NOT NULL DEFAULT 'Minecraft',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  action TEXT NOT NULL,
  discord_id TEXT,
  guild_id TEXT,
  xuid TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

function mapRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    discordId: r.discord_id,
    guildId: r.guild_id,
    requestedGamertag: r.requested_gamertag,
    actualGamertag: r.actual_gamertag,
    xuid: r.xuid,
    status: r.status,
    pendingCodeHash: r.pending_code_hash,
    expiresAt: Number(r.expires_at),
    codeUsed: !!r.code_used,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
    connectedAt: r.connected_at ? new Date(r.connected_at).toISOString() : null,
  };
}

class PostgresStore {
  constructor(connectionString) {
    this.pool = new Pool({ connectionString });
  }

  async init() {
    await this.pool.query(SCHEMA);
  }

  async close() {
    await this.pool.end();
  }

  async getLinkByDiscord(discordId, guildId) {
    const { rows } = await this.pool.query(
      'SELECT * FROM links WHERE discord_id = $1 AND guild_id = $2 ORDER BY id DESC LIMIT 1',
      [discordId, guildId]
    );
    return mapRow(rows[0]);
  }

  async hasConnectedLink(discordId, guildId) {
    const { rows } = await this.pool.query(
      "SELECT id FROM links WHERE discord_id = $1 AND guild_id = $2 AND status = 'CONNECTED'",
      [discordId, guildId]
    );
    return rows.length > 0;
  }

  async invalidatePending(discordId, guildId) {
    const { rowCount } = await this.pool.query(
      "UPDATE links SET code_used = TRUE WHERE discord_id = $1 AND guild_id = $2 AND status = 'PENDING'",
      [discordId, guildId]
    );
    return rowCount;
  }

  async createRequest({ discordId, guildId, requestedGamertag, codeHash, expiresAt }) {
    const { rows } = await this.pool.query(
      `INSERT INTO links
         (discord_id, guild_id, requested_gamertag, pending_code_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [discordId, guildId, requestedGamertag, codeHash, expiresAt]
    );
    return { id: rows[0].id };
  }

  async claimAndComplete(codeHash, actualGamertag, xuid) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'SELECT * FROM links WHERE pending_code_hash = $1 FOR UPDATE',
        [codeHash]
      );
      const row = rows[0];
      const now = Date.now();

      if (!row) {
        await client.query('ROLLBACK');
        return { ok: false, reason: 'invalid_code' };
      }
      if (row.code_used) {
        await client.query('ROLLBACK');
        return { ok: false, reason: 'code_already_used' };
      }
      if (Number(row.expires_at) <= now) {
        await client.query('ROLLBACK');
        return { ok: false, reason: 'code_expired' };
      }
      if (normalizeGamertag(row.requested_gamertag) !== normalizeGamertag(actualGamertag)) {
        await client.query('ROLLBACK');
        return { ok: false, reason: 'gamertag_mismatch' };
      }
      if (!xuid) {
        await client.query('ROLLBACK');
        return { ok: false, reason: 'missing_xuid' };
      }

      const updated = await client.query(
        `UPDATE links
           SET code_used = TRUE, status = 'CONNECTED', actual_gamertag = $1, xuid = $2, connected_at = now()
         WHERE id = $3
         RETURNING *`,
        [actualGamertag, String(xuid), row.id]
      );

      await client.query('COMMIT');
      return { ok: true, link: mapRow(updated.rows[0]) };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async removeLink(discordId, guildId) {
    const { rowCount } = await this.pool.query(
      'DELETE FROM links WHERE discord_id = $1 AND guild_id = $2',
      [discordId, guildId]
    );
    return rowCount;
  }

  async getLinkByXuid(xuid) {
    const { rows } = await this.pool.query(
      'SELECT * FROM links WHERE xuid = $1 ORDER BY id DESC LIMIT 1',
      [String(xuid)]
    );
    return mapRow(rows[0]);
  }

  async getGuildConfig(guildId) {
    const { rows } = await this.pool.query(
      'SELECT guild_id, role_name, updated_at FROM guild_config WHERE guild_id = $1',
      [String(guildId)]
    );
    const r = rows[0];
    if (!r) return null;
    return {
      guildId: r.guild_id,
      roleName: r.role_name,
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
    };
  }

  async setGuildConfig(guildId, roleName) {
    await this.pool.query(
      `INSERT INTO guild_config (guild_id, role_name)
       VALUES ($1, $2)
       ON CONFLICT(guild_id) DO UPDATE SET role_name = EXCLUDED.role_name, updated_at = now()`,
      [String(guildId), roleName]
    );
    return { guildId: String(guildId), roleName };
  }

  async recordAudit({ action, discordId = null, guildId = null, xuid = null, detail = null }) {
    await this.pool.query(
      'INSERT INTO audit_logs (action, discord_id, guild_id, xuid, detail) VALUES ($1, $2, $3, $4, $5)',
      [action, discordId, guildId, xuid, detail]
    );
  }
}

module.exports = { PostgresStore };

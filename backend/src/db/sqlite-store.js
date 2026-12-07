'use strict';

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { normalizeGamertag } = require('../security/codes');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  discord_id TEXT NOT NULL,
  guild_id TEXT NOT NULL,
  requested_gamertag TEXT NOT NULL,
  actual_gamertag TEXT,
  xuid TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  pending_code_hash TEXT,
  expires_at INTEGER,
  code_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  connected_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_links_discord ON links(discord_id, guild_id);
CREATE INDEX IF NOT EXISTS idx_links_code ON links(pending_code_hash);
CREATE UNIQUE INDEX IF NOT EXISTS uq_links_connected ON links(discord_id, guild_id) WHERE status = 'CONNECTED';
CREATE UNIQUE INDEX IF NOT EXISTS uq_xuid_connected ON links(xuid) WHERE status = 'CONNECTED' AND xuid IS NOT NULL;

CREATE TABLE IF NOT EXISTS guild_config (
  guild_id TEXT PRIMARY KEY,
  role_name TEXT NOT NULL DEFAULT 'Minecraft',
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  discord_id TEXT,
  guild_id TEXT,
  xuid TEXT,
  detail TEXT,
  created_at TEXT NOT NULL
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
    expiresAt: r.expires_at,
    codeUsed: !!r.code_used,
    createdAt: r.created_at,
    connectedAt: r.connected_at,
  };
}

class SqliteStore {
  constructor(dbPath) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.db.exec(SCHEMA);
  }

  async close() {
    this.db.close();
  }

  async getLinkByDiscord(discordId, guildId) {
    const row = this.db
      .prepare('SELECT * FROM links WHERE discord_id = ? AND guild_id = ? ORDER BY id DESC LIMIT 1')
      .get(discordId, guildId);
    return mapRow(row);
  }

  async hasConnectedLink(discordId, guildId) {
    const row = this.db
      .prepare("SELECT id FROM links WHERE discord_id = ? AND guild_id = ? AND status = 'CONNECTED'")
      .get(discordId, guildId);
    return !!row;
  }

  async invalidatePending(discordId, guildId) {
    const info = this.db
      .prepare("UPDATE links SET code_used = 1 WHERE discord_id = ? AND guild_id = ? AND status = 'PENDING'")
      .run(discordId, guildId);
    return info.changes;
  }

  async createRequest({ discordId, guildId, requestedGamertag, codeHash, expiresAt }) {
    const info = this.db
      .prepare(
        `INSERT INTO links
           (discord_id, guild_id, requested_gamertag, pending_code_hash, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(discordId, guildId, requestedGamertag, codeHash, expiresAt, new Date().toISOString());
    return { id: Number(info.lastInsertRowid) };
  }

  /**
   * Atomically claim a pending code and complete the link.
   * All validation happens inside a transaction.
   */
  async claimAndComplete(codeHash, actualGamertag, xuid) {
    const now = Date.now();
    const claim = this.db.transaction(() => {
      const row = this.db
        .prepare('SELECT * FROM links WHERE pending_code_hash = ?')
        .get(codeHash);

      if (!row) return { ok: false, reason: 'invalid_code' };
      if (row.code_used) return { ok: false, reason: 'code_already_used' };
      if (row.expires_at <= now) return { ok: false, reason: 'code_expired' };
      if (normalizeGamertag(row.requested_gamertag) !== normalizeGamertag(actualGamertag)) {
        return { ok: false, reason: 'gamertag_mismatch' };
      }
      if (!xuid) return { ok: false, reason: 'missing_xuid' };

      this.db
        .prepare(
          `UPDATE links
             SET code_used = 1, status = 'CONNECTED', actual_gamertag = ?, xuid = ?, connected_at = ?
           WHERE id = ?`
        )
        .run(actualGamertag, String(xuid), new Date().toISOString(), row.id);

      return { ok: true, link: mapRow(this.db.prepare('SELECT * FROM links WHERE id = ?').get(row.id)) };
    });

    return claim();
  }

  async removeLink(discordId, guildId) {
    const info = this.db
      .prepare('DELETE FROM links WHERE discord_id = ? AND guild_id = ?')
      .run(discordId, guildId);
    return info.changes;
  }

  async getLinkByXuid(xuid) {
    const row = this.db
      .prepare('SELECT * FROM links WHERE xuid = ? ORDER BY id DESC LIMIT 1')
      .get(String(xuid));
    return mapRow(row);
  }

  async getGuildConfig(guildId) {
    const row = this.db
      .prepare('SELECT guild_id, role_name, updated_at FROM guild_config WHERE guild_id = ?')
      .get(String(guildId));
    if (!row) return null;
    return { guildId: row.guild_id, roleName: row.role_name, updatedAt: row.updated_at };
  }

  async setGuildConfig(guildId, roleName) {
    this.db
      .prepare(
        `INSERT INTO guild_config (guild_id, role_name, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(guild_id) DO UPDATE SET role_name = excluded.role_name, updated_at = excluded.updated_at`
      )
      .run(String(guildId), roleName, new Date().toISOString());
    return { guildId: String(guildId), roleName };
  }

  async recordAudit({ action, discordId = null, guildId = null, xuid = null, detail = null }) {
    this.db
      .prepare('INSERT INTO audit_logs (action, discord_id, guild_id, xuid, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(action, discordId, guildId, xuid, detail, new Date().toISOString());
  }
}

module.exports = { SqliteStore };

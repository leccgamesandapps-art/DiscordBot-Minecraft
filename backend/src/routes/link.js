'use strict';

const express = require('express');
const {
  generateCode,
  hashCode,
  expiresAt,
  normalizeGamertag,
} = require('../security/codes');
const {
  validateGamertag,
  validateDiscordId,
  validateXuid,
  validateCode,
} = require('../middleware/validate');

const REASONS = {
  invalid_code: 'The connection code does not exist.',
  code_already_used: 'The connection code has already been used.',
  code_expired: 'The connection code has expired (5 minutes).',
  gamertag_mismatch: 'The Minecraft gamertag does not match the requested gamertag.',
  missing_xuid: 'Minecraft player identity (XUID) is missing.',
};

function createLinkRouter(store) {
  const router = express.Router();

  /**
   * POST /api/link/request
   * Called by the Discord bot. Creates a PENDING request and returns
   * the plaintext code to the authenticated bot (never broadcast publicly).
   */
  router.post('/request', async (req, res, next) => {
    try {
      const discord = validateDiscordId(req.body.discordId);
      const guild = validateDiscordId(req.body.guildId);
      const tag = validateGamertag(req.body.requestedGamertag);
      if (!discord.ok) return res.status(400).json({ error: discord.error });
      if (!guild.ok) return res.status(400).json({ error: guild.error });
      if (!tag.ok) return res.status(400).json({ error: tag.error });

      // Duplicate account prevention: cannot request if already connected.
      if (await store.hasConnectedLink(discord.value, guild.value)) {
        return res.status(409).json({ error: 'already_connected' });
      }

      // Invalidate any previous pending codes for this account.
      await store.invalidatePending(discord.value, guild.value);

      const code = generateCode();
      await store.createRequest({
        discordId: discord.value,
        guildId: guild.value,
        requestedGamertag: tag.value,
        codeHash: hashCode(code),
        expiresAt: expiresAt(),
      });

      await store.recordAudit({
        action: 'link.request',
        discordId: discord.value,
        guildId: guild.value,
        detail: 'connection code issued',
      });

      return res.status(201).json({
        status: 'PENDING',
        code,
        expiresAt: expiresAt(),
        message: 'Enter this command in Minecraft Bedrock: /cd connect "' + code + '"',
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /api/link/complete
   * Called by the Minecraft Bedrock addon with the authenticated player identity.
   */
  router.post('/complete', async (req, res, next) => {
    try {
      const code = validateCode(req.body.code);
      const tag = validateGamertag(req.body.gamertag);
      const xuid = validateXuid(req.body.xuid);
      if (!code.ok) return res.status(400).json({ error: code.error });
      if (!tag.ok) return res.status(400).json({ error: tag.error });
      if (!xuid.ok) return res.status(400).json({ error: xuid.error });

      const result = await store.claimAndComplete(hashCode(code.value), tag.value, xuid.value);

      if (!result.ok) {
        await store.recordAudit({
          action: 'link.complete_failed',
          xuid: xuid.value,
          detail: result.reason,
        });
        return res.status(422).json({ error: result.reason, message: REASONS[result.reason] || 'link rejected' });
      }

      await store.recordAudit({
        action: 'link.complete',
        discordId: result.link.discordId,
        guildId: result.link.guildId,
        xuid: result.link.xuid,
        detail: 'account linked',
      });

      return res.status(200).json({ status: 'CONNECTED', link: result.link });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /api/link/status?discordId=&guildId=
   * Status lookup. Never reveals the pending code.
   */
  router.get('/status', async (req, res, next) => {
    try {
      // Lookup by authenticated XUID (in-game /cd view) OR by Discord account.
      let link;
      if (req.query.xuid) {
        const xuid = validateXuid(req.query.xuid);
        if (!xuid.ok) return res.status(400).json({ error: xuid.error });
        link = await store.getLinkByXuid(xuid.value);
      } else {
        const discord = validateDiscordId(req.query.discordId);
        const guild = validateDiscordId(req.query.guildId);
        if (!discord.ok) return res.status(400).json({ error: discord.error });
        if (!guild.ok) return res.status(400).json({ error: guild.error });
        link = await store.getLinkByDiscord(discord.value, guild.value);
      }

      if (!link) {
        return res.status(404).json({ error: 'no_link', status: 'NONE' });
      }

      let pendingCodeStatus = 'none';
      if (link.status === 'PENDING') {
        pendingCodeStatus = link.expiresAt > Date.now() ? 'active' : 'expired';
      }

      return res.json({
        discordId: link.discordId,
        guildId: link.guildId,
        requestedGamertag: link.requestedGamertag,
        actualGamertag: link.actualGamertag,
        status: link.status,
        createdAt: link.createdAt,
        connectedAt: link.connectedAt,
        xuid: link.xuid,
        pendingCodeStatus,
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /api/link/verify
   * Called by the Discord bot to confirm a completed link before role assignment.
   */
  router.post('/verify', async (req, res, next) => {
    try {
      const discord = validateDiscordId(req.body.discordId);
      const guild = validateDiscordId(req.body.guildId);
      if (!discord.ok) return res.status(400).json({ error: discord.error });
      if (!guild.ok) return res.status(400).json({ error: guild.error });

      const link = await store.getLinkByDiscord(discord.value, guild.value);
      if (!link || link.status !== 'CONNECTED') {
        return res.status(200).json({
          verified: false,
          message: 'The player must finish the Minecraft command first (/cd connect "<code>").',
        });
      }

      await store.recordAudit({
        action: 'link.verify',
        discordId: discord.value,
        guildId: guild.value,
        xuid: link.xuid,
      });

      return res.json({
        verified: true,
        link: {
          discordId: link.discordId,
          guildId: link.guildId,
          actualGamertag: link.actualGamertag,
          xuid: link.xuid,
          connectedAt: link.connectedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /api/link/disconnect
   * Removes the link and invalidates any pending codes.
   */
  router.post('/disconnect', async (req, res, next) => {
    try {
      const discord = validateDiscordId(req.body.discordId);
      const guild = validateDiscordId(req.body.guildId);
      if (!discord.ok) return res.status(400).json({ error: discord.error });
      if (!guild.ok) return res.status(400).json({ error: guild.error });

      await store.invalidatePending(discord.value, guild.value);
      const removed = await store.removeLink(discord.value, guild.value);

      await store.recordAudit({
        action: 'link.disconnect',
        discordId: discord.value,
        guildId: guild.value,
        detail: `removed ${removed} link record(s)`,
      });

      return res.json({ disconnected: true, removed });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createLinkRouter, REASONS, normalizeGamertag };

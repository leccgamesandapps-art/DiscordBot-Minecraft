'use strict';

const express = require('express');
const { validateDiscordId } = require('../middleware/validate');

function createGuildRouter(store) {
  const router = express.Router();

  /**
   * GET /api/guild/:guildId/config
   * Read the role configuration for a guild (defaults to "Minecraft").
   */
  router.get('/:guildId/config', async (req, res, next) => {
    try {
      const g = validateDiscordId(req.params.guildId);
      if (!g.ok) return res.status(400).json({ error: g.error });
      const cfg = await store.getGuildConfig(g.value);
      if (!cfg) return res.json({ guildId: g.value, roleName: 'Minecraft' });
      return res.json(cfg);
    } catch (err) {
      next(err);
    }
  });

  /**
   * PUT /api/guild/:guildId/config
   * Set the role name used for a specific guild.
   */
  router.put('/:guildId/config', async (req, res, next) => {
    try {
      const g = validateDiscordId(req.params.guildId);
      if (!g.ok) return res.status(400).json({ error: g.error });
      const roleName = String(req.body.roleName || '').trim();
      if (!roleName || roleName.length > 100) {
        return res.status(400).json({ error: 'invalid_role_name' });
      }
      const cfg = await store.setGuildConfig(g.value, roleName);
      return res.json(cfg);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createGuildRouter };

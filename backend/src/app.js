'use strict';

const express = require('express');
const { apiAuth } = require('./middleware/auth');
const { rateLimit } = require('./middleware/rateLimit');
const { createLinkRouter } = require('./routes/link');
const { createGuildRouter } = require('./routes/guild');

/**
 * Build the Express app. The store is injected so tests can use SQLite.
 * @param {object} store
 */
function createApp(store) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  // Health check (public).
  app.get('/health', (req, res) => res.json({ ok: true }));

  // All /api routes require auth + rate limiting.
  const api = express.Router();
  api.use(apiAuth);
  api.use(rateLimit({ windowMs: 60 * 1000, max: 120 }));

  api.use('/link', createLinkRouter(store));
  api.use('/guild', createGuildRouter(store));

  app.use('/api', api);

  // 404 for unknown API routes.
  app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

  // Central error handler.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[backend] error:', err);
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}

module.exports = { createApp };

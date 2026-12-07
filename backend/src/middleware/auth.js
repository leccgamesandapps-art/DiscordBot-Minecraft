'use strict';

const config = require('../config');

/**
 * Server-to-server API key authentication.
 * Requires the X-API-Key header to match the configured secret.
 */
function apiAuth(req, res, next) {
  const provided = req.get('x-api-key') || '';
  if (!config.apiKey || provided !== config.apiKey) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  next();
}

module.exports = { apiAuth };

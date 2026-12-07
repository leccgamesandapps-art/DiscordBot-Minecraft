'use strict';

/**
 * Simple in-memory fixed-window rate limiter.
 * Keyed by the caller's IP (or API key) to prevent abuse and replay floods.
 */
function rateLimit({ windowMs = 60 * 1000, max = 60 } = {}) {
  const hits = new Map();

  return function rateLimitMiddleware(req, res, next) {
    const key = req.get('x-api-key') || req.ip || 'unknown';
    const now = Date.now();
    const bucket = hits.get(key);

    if (!bucket || now - bucket.resetAt >= windowMs) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    bucket.count += 1;
    if (bucket.count > max) {
      res.set('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'rate_limited' });
    }

    next();
  };
}

module.exports = { rateLimit };

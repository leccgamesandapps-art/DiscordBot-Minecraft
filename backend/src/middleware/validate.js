'use strict';

const { isValidCodeFormat } = require('../security/codes');

const GAMERTAG_RE = /^[A-Za-z0-9 _-]{1,24}$/;
const DISCORD_ID_RE = /^\d{15,25}$/;
const XUID_RE = /^\d{1,20}$/;

/**
 * Validate a Minecraft Bedrock gamertag.
 * @param {unknown} value
 * @returns {{ok: boolean, value?: string, error?: string}}
 */
function validateGamertag(value) {
  if (typeof value !== 'string') return { ok: false, error: 'gamertag must be a string' };
  const trimmed = value.trim();
  if (!GAMERTAG_RE.test(trimmed)) {
    return { ok: false, error: 'invalid gamertag (max 24 chars: letters, digits, space, underscore, hyphen)' };
  }
  return { ok: true, value: trimmed };
}

/**
 * Validate a Discord user/guild id.
 */
function validateDiscordId(value) {
  if (typeof value !== 'string' || !DISCORD_ID_RE.test(value)) {
    return { ok: false, error: 'invalid discord id' };
  }
  return { ok: true, value };
}

/**
 * Validate a Minecraft XUID.
 */
function validateXuid(value) {
  if (typeof value !== 'string' || !XUID_RE.test(value)) {
    return { ok: false, error: 'invalid xuid' };
  }
  return { ok: true, value };
}

/**
 * Validate a connection code format.
 */
function validateCode(value) {
  if (typeof value !== 'string' || !isValidCodeFormat(value)) {
    return { ok: false, error: 'invalid connection code format' };
  }
  return { ok: true, value };
}

module.exports = { validateGamertag, validateDiscordId, validateXuid, validateCode };

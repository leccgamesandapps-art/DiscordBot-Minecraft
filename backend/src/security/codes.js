'use strict';

const crypto = require('crypto');

// Unambiguous alphabet: no 0/O, 1/I/L.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 9;
const CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Generate a cryptographically secure random connection code.
 * @returns {string} e.g. "ABC123XYZ"
 */
function generateCode() {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return code;
}

/**
 * Hash a code so plaintext codes are never stored.
 * @param {string} code
 * @returns {string} hex sha256
 */
function hashCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

/**
 * Normalize a gamertag for case-insensitive comparison.
 * Preserves the original display name separately.
 * @param {string} tag
 * @returns {string}
 */
function normalizeGamertag(tag) {
  return String(tag || '').trim().toLowerCase();
}

/**
 * Compute the expiration timestamp for a new code.
 * @returns {number} epoch ms
 */
function expiresAt() {
  return Date.now() + CODE_TTL_MS;
}

/**
 * Validate a code's format (9 chars from the alphabet).
 * @param {string} code
 * @returns {boolean}
 */
function isValidCodeFormat(code) {
  return typeof code === 'string' && new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`).test(code);
}

module.exports = {
  ALPHABET,
  CODE_LENGTH,
  CODE_TTL_MS,
  generateCode,
  hashCode,
  normalizeGamertag,
  expiresAt,
  isValidCodeFormat,
};

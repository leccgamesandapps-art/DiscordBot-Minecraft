'use strict';

const config = require('../config');

const API_KEY_HEADER = { 'x-api-key': config.backendApiKey };

async function request(path, options = {}) {
  const res = await fetch(config.backendUrl + path, {
    ...options,
    headers: { 'content-type': 'application/json', ...API_KEY_HEADER, ...(options.headers || {}) },
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }

  return { status: res.status, data };
}

/** Create a pending link request; returns { code, expiresAt } on success. */
function requestLink(discordId, guildId, gamertag) {
  return request('/api/link/request', {
    method: 'POST',
    body: JSON.stringify({ discordId, guildId, requestedGamertag: gamertag }),
  });
}

/** Get link status (never includes the code). */
function getStatus(discordId, guildId) {
  return request(`/api/link/status?discordId=${encodeURIComponent(discordId)}&guildId=${encodeURIComponent(guildId)}`);
}

/** Confirm a completed link. */
function verifyLink(discordId, guildId) {
  return request('/api/link/verify', {
    method: 'POST',
    body: JSON.stringify({ discordId, guildId }),
  });
}

/** Disconnect an account. */
function disconnect(discordId, guildId) {
  return request('/api/link/disconnect', {
    method: 'POST',
    body: JSON.stringify({ discordId, guildId }),
  });
}

/** Read the role configuration for a guild (fallback handled by caller). */
function getGuildConfig(guildId) {
  return request(`/api/guild/${encodeURIComponent(guildId)}/config`);
}

/** Set the role name for a guild. */
function setGuildConfig(guildId, roleName) {
  return request(`/api/guild/${encodeURIComponent(guildId)}/config`, {
    method: 'PUT',
    body: JSON.stringify({ roleName }),
  });
}

module.exports = { requestLink, getStatus, verifyLink, disconnect, getGuildConfig, setGuildConfig };

'use strict';

require('dotenv').config();

function parseGuildOverrides() {
  try {
    return JSON.parse(process.env.GUILD_ROLE_OVERRIDES || '{}');
  } catch {
    return {};
  }
}

const config = {
  discordToken: process.env.DISCORD_TOKEN || '',
  backendUrl: (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/$/, ''),
  backendApiKey: process.env.BACKEND_API_KEY || '',
  defaultRoleName: process.env.DISCORD_ROLE_NAME || 'Minecraft',
  guildRoleOverrides: parseGuildOverrides(),
};

module.exports = config;

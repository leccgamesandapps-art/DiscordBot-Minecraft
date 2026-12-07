#!/usr/bin/env node
'use strict';

/**
 * Generates a Discord OAuth2 invite link for the bot.
 *
 * Usage:
 *   node scripts/generate-invite.js <CLIENT_ID>
 *   DISCORD_CLIENT_ID=<CLIENT_ID> node scripts/generate-invite.js
 */

const clientId = process.argv[2] || process.env.DISCORD_CLIENT_ID || '';

if (!clientId) {
  console.error('Error: Discord Client ID is required.');
  console.error('');
  console.error('Usage:');
  console.error('  node scripts/generate-invite.js <CLIENT_ID>');
  console.error('  DISCORD_CLIENT_ID=<CLIENT_ID> node scripts/generate-invite.js');
  console.error('');
  console.error('Get your Client ID from: https://discord.com/developers/applications');
  process.exit(1);
}

// Permissions bitmask: 8 (Administrator)
const permissions = 8;
const scope = encodeURIComponent('bot applications.commands');

const url = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=${permissions}&scope=${scope}`;

console.log('╔════════════════════════════════════════════════════════════════╗');
console.log('║  Discord Bot Invite Link                                      ║');
console.log('╚════════════════════════════════════════════════════════════════╝');
console.log('');
console.log(url);
console.log('');
console.log('Permissions requested:');
console.log('  • Administrator (8) — full server permissions');
console.log('');
console.log('Scopes: bot, applications.commands (slash commands)');
console.log('');
console.log('Steps:');
console.log('  1. Open the link above in your browser.');
console.log('  2. Select the Discord server to add the bot to.');
console.log('  3. Authorize and complete the CAPTCHA if prompted.');
console.log('  4. The bot will join your server with the Minecraft role.');

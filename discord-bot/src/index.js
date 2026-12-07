'use strict';

const { Client, GatewayIntentBits } = require('discord.js');
const config = require('./config');
const onReady = require('./events/ready');
const onInteractionCreate = require('./events/interactionCreate');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

client.once('ready', () => onReady(client));
client.on('interactionCreate', onInteractionCreate);

function start() {
  if (!config.discordToken) {
    console.error('[bot] DISCORD_TOKEN is not set. Set it in .env.');
    process.exit(1);
  }
  return client.login(config.discordToken);
}

module.exports = { client, start };

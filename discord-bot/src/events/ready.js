'use strict';

const { REST, Routes } = require('discord.js');
const config = require('../config');
const commands = require('../commands');

module.exports = async function onReady(client) {
  console.log(`Logged in as ${client.user.tag}!`);

  try {
    const rest = new REST({ version: '10' }).setToken(config.discordToken);
    const body = commands.map((c) => c.data.toJSON());
    await rest.put(Routes.applicationCommands(client.user.id), { body });
    console.log(`Registered ${body.length} slash commands globally.`);
  } catch (err) {
    console.error('Failed to register slash commands:', err);
  }
};

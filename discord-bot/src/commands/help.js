'use strict';

const { SlashCommandBuilder } = require('discord.js');
const { baseEmbed, COLORS } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('Show all available commands'),

  async execute(interaction) {
    const embed = baseEmbed('Commands', COLORS.info)
      .setDescription('**Minecraft Bedrock account linking**')
      .addFields(
        { name: '/cm connect <gamertag>', value: 'Start linking. You get a private connection code to enter in Minecraft.' },
        { name: '/cm view', value: 'See your link status.' },
        { name: '/cm verify', value: 'Confirm a completed link and get the Minecraft role.' },
        { name: '/cm disconnect', value: 'Unlink your account and remove the role.' },
        { name: '/cm help', value: 'Show this help.' }
      );

    return interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

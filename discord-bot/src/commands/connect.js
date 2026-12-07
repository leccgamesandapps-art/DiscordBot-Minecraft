'use strict';

const { SlashCommandBuilder } = require('discord.js');
const backend = require('../services/backend');
const { baseEmbed, COLORS } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('connect')
    .setDescription('Start linking your Minecraft Bedrock account')
    .addStringOption((o) =>
      o.setName('gamertag').setDescription('Your Minecraft Bedrock Gamertag').setRequired(true)
    ),

  async execute(interaction) {
    const gamertag = interaction.options.getString('gamertag').trim();
    await interaction.deferReply({ ephemeral: true });

    const res = await backend.requestLink(interaction.user.id, interaction.guildId, gamertag);

    if (res.status === 409) {
      return interaction.editReply({
        embeds: [
          baseEmbed('Already linked', COLORS.warn).setDescription(
            'Your Discord account is already linked to a Minecraft account. Use `/cm disconnect` first.'
          ),
        ],
      });
    }

    if (res.status !== 201) {
      return interaction.editReply({
        embeds: [
          baseEmbed('Request failed', COLORS.danger).setDescription(
            res.data?.error || 'Something went wrong. Please try again.'
          ),
        ],
      });
    }

    const embed = baseEmbed('Minecraft Connection Request', COLORS.info).addFields(
      { name: 'Gamertag', value: gamertag, inline: true },
      { name: 'Connection Code', value: `\`${res.data.code}\``, inline: true },
      { name: 'Status', value: 'Waiting for Minecraft', inline: true },
      {
        name: 'Next step',
        value: `Enter this command in Minecraft Bedrock:\n\`/cd connect "${res.data.code}"\``,
      }
    );

    return interaction.editReply({ embeds: [embed] });
  },
};

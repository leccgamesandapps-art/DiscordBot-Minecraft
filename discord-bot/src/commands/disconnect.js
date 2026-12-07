'use strict';

const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { baseEmbed, COLORS } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder().setName('disconnect').setDescription('Unlink your Minecraft account'),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('confirm_disconnect').setLabel('Yes, disconnect').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('cancel_disconnect').setLabel('Cancel').setStyle(ButtonStyle.Secondary)
    );

    return interaction.editReply({
      embeds: [
        baseEmbed('Confirm disconnect', COLORS.danger).setDescription(
          'This will remove your account link and the Minecraft role. Continue?'
        ),
      ],
      components: [row],
    });
  },
};

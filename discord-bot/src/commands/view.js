'use strict';

const { SlashCommandBuilder } = require('discord.js');
const backend = require('../services/backend');
const { baseEmbed, COLORS, STATUS_LABELS, PENDING_CODE_LABELS } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder().setName('view').setDescription('View your account link status'),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const res = await backend.getStatus(interaction.user.id, interaction.guildId);

    if (res.status === 404) {
      return interaction.editReply({
        embeds: [
          baseEmbed('No link', COLORS.info).setDescription(
            'You have no active connection. Use `/cm connect <gamertag>` to start.'
          ),
        ],
      });
    }

    if (res.status !== 200) {
      return interaction.editReply({
        embeds: [baseEmbed('Error', COLORS.danger).setDescription(res.data?.error || 'Something went wrong.')],
      });
    }

    const d = res.data;
    const embed = baseEmbed('Account Link Status', COLORS.info).addFields(
      { name: 'Discord account', value: `<@${d.discordId}>`, inline: true },
      { name: 'Requested Gamertag', value: d.requestedGamertag || '—', inline: true },
      { name: 'Linked Gamertag', value: d.actualGamertag || '—', inline: true },
      { name: 'Status', value: STATUS_LABELS[d.status] || d.status, inline: true },
      { name: 'Connection date', value: d.connectedAt ? new Date(d.connectedAt).toLocaleString() : '—', inline: true },
      { name: 'Minecraft XUID', value: d.xuid ? `\`${d.xuid}\`` : '—', inline: true },
      { name: 'Pending code', value: PENDING_CODE_LABELS[d.pendingCodeStatus] || '—', inline: false }
    );

    return interaction.editReply({ embeds: [embed] });
  },
};

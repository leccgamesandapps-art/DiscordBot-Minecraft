'use strict';

const { SlashCommandBuilder } = require('discord.js');
const backend = require('../services/backend');
const roleService = require('../services/role');
const { baseEmbed, COLORS } = require('../utils/embed');

module.exports = {
  data: new SlashCommandBuilder().setName('verify').setDescription('Verify your completed Minecraft link and get the role'),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const res = await backend.verifyLink(interaction.user.id, interaction.guildId);

    if (!res.data?.verified) {
      return interaction.editReply({
        embeds: [
          baseEmbed('Not connected yet', COLORS.warn).setDescription(
            'The player must finish the Minecraft command first: `/cd connect "<code>"` in Bedrock.'
          ),
        ],
      });
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);
    const roleResult = await roleService.assignMinecraftRole(interaction.guild, member);

    if (!roleResult.ok) {
      return interaction.editReply({
        embeds: [
          baseEmbed('Verified, but role failed', COLORS.warn).setDescription(
            `Your account is connected, but I could not assign the role: **${roleResult.reason}**.`
          ),
        ],
      });
    }

    const msg = roleResult.alreadyAssigned
      ? 'Your Minecraft role was already assigned.'
      : 'Minecraft role assigned!';

    return interaction.editReply({
      embeds: [
        baseEmbed('Account verified ✅', COLORS.success).setDescription(
          `Linked as **${res.data.link.actualGamertag}**. ${msg}`
        ),
      ],
    });
  },
};

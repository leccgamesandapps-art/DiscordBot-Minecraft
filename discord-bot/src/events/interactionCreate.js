'use strict';

const commands = require('../commands');
const backend = require('../services/backend');
const roleService = require('../services/role');
const { baseEmbed, COLORS } = require('../utils/embed');

async function replyError(interaction) {
  if (interaction.replied || interaction.deferred) {
    await interaction.editReply({ content: 'An error occurred. Please try again.', embeds: [] });
  } else {
    await interaction.reply({ content: 'An error occurred. Please try again.', ephemeral: true });
  }
}

module.exports = async function onInteractionCreate(interaction) {
  // Slash commands.
  if (interaction.isChatInputCommand()) {
    const command = commands.find((c) => c.data.name === interaction.commandName);
    if (!command) return;
    try {
      await command.execute(interaction);
    } catch (err) {
      console.error('[bot] command error:', err);
      await replyError(interaction);
    }
    return;
  }

  // Confirmation buttons for /cm disconnect.
  if (interaction.isButton()) {
    if (interaction.customId === 'cancel_disconnect') {
      return interaction.update({
        embeds: [baseEmbed('Cancelled', COLORS.info).setDescription('Disconnect cancelled.')],
        components: [],
      });
    }

    if (interaction.customId === 'confirm_disconnect') {
      await interaction.deferReply({ ephemeral: true });
      try {
        const res = await backend.disconnect(interaction.user.id, interaction.guildId);
        const member = await interaction.guild.members.fetch(interaction.user.id);
        await roleService.removeMinecraftRole(interaction.guild, member);

        const msg = res.data?.disconnected
          ? 'Your Minecraft account has been unlinked and the role removed.'
          : 'No active link was found; the role was removed if present.';

        return interaction.editReply({
          embeds: [baseEmbed('Disconnected', COLORS.success).setDescription(msg)],
          components: [],
        });
      } catch (err) {
        console.error('[bot] disconnect error:', err);
        return interaction.editReply({
          embeds: [baseEmbed('Error', COLORS.danger).setDescription('Could not disconnect. Please try again.')],
          components: [],
        });
      }
    }
  }
};

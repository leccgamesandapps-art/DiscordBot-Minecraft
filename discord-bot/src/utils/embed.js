'use strict';

const { EmbedBuilder } = require('discord.js');

const COLORS = {
  info: 0x3498db,
  success: 0x2ecc71,
  danger: 0xe74c3c,
  warn: 0xf1c40f,
};

function baseEmbed(title, color = COLORS.info) {
  return new EmbedBuilder().setColor(color).setTitle(title).setTimestamp();
}

const STATUS_LABELS = {
  PENDING: '⏳ Pending',
  CONNECTED: '✅ Connected',
  NONE: '—',
};

const PENDING_CODE_LABELS = {
  active: '🟢 Active (expires in 5 min)',
  expired: '🔴 Expired',
  none: '—',
};

module.exports = { COLORS, baseEmbed, STATUS_LABELS, PENDING_CODE_LABELS };

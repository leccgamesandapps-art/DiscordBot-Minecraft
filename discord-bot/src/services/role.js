'use strict';

const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const backend = require('./backend');

/**
 * Resolve the role name for a guild.
 * Priority: backend guild config -> env per-guild override -> default ("Minecraft").
 */
async function resolveRoleName(guildId) {
  try {
    const res = await backend.getGuildConfig(guildId);
    if (res.data && res.data.roleName) return res.data.roleName;
  } catch {
    /* fall through to env/default */
  }
  return config.guildRoleOverrides[guildId] || config.defaultRoleName;
}

/**
 * Assign the Minecraft role to a member.
 * Checks Manage Roles permission and role hierarchy. Prevents duplicates.
 * @param {string} [roleNameOverride] Explicit role name (used by tests).
 */
async function assignMinecraftRole(guild, member, roleNameOverride) {
  if (!guild || !member) return { ok: false, reason: 'no_guild_or_member' };

  const me = guild.members.me;
  if (!me || !me.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return { ok: false, reason: 'missing_manage_roles_permission' };
  }

  const roleName = roleNameOverride || (await resolveRoleName(guild.id));
  const role = guild.roles.cache.find((r) => r.name === roleName);
  if (!role) return { ok: false, reason: 'role_not_found' };

  if (role.position >= me.roles.highest.position) {
    return { ok: false, reason: 'role_hierarchy' };
  }

  if (member.roles.cache.has(role.id)) {
    return { ok: true, alreadyAssigned: true };
  }

  await member.roles.add(role);
  return { ok: true, alreadyAssigned: false };
}

/** Remove the Minecraft role from a member (if present). */
async function removeMinecraftRole(guild, member, roleNameOverride) {
  if (!guild || !member) return { ok: false, reason: 'no_guild_or_member' };
  const me = guild.members.me;
  if (!me || !me.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return { ok: false, reason: 'missing_manage_roles_permission' };
  }
  const roleName = roleNameOverride || (await resolveRoleName(guild.id));
  const role = guild.roles.cache.find((r) => r.name === roleName);
  if (!role) return { ok: false, reason: 'role_not_found' };
  if (!member.roles.cache.has(role.id)) return { ok: true, alreadyRemoved: true };
  await member.roles.remove(role);
  return { ok: true, alreadyRemoved: false };
}

module.exports = { resolveRoleName, assignMinecraftRole, removeMinecraftRole };

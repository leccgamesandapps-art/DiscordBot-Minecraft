'use strict';

const { test } = require('node:test');
const assert = require('node:assert');

const { assignMinecraftRole, removeMinecraftRole } = require('../../discord-bot/src/services/role');

// --- Mock helpers ------------------------------------------------------------

function makeRole(id, name, position) {
  return { id, name, position };
}

function makeMember(roleIds = []) {
  const cache = new Map(roleIds.map((id) => [id, makeRole(id, 'role' + id, 1)]));
  return {
    roles: {
      cache,
      has: (id) => cache.has(id),
      async add(role) {
        cache.set(role.id, role);
      },
      async remove(role) {
        cache.delete(role.id);
      },
    },
  };
}

function makeGuild({ manageRoles = true, rolePosition = 5, botHighest = 10 } = {}) {
  const minecraftRole = makeRole('r-mc', 'Minecraft', rolePosition);
  const otherRole = makeRole('r-other', 'Other', 2);
  const rolesArray = [minecraftRole, otherRole];
  return {
    id: '987654321098765432',
    members: {
      me: {
        permissions: { has: () => manageRoles },
        roles: { highest: { position: botHighest } },
      },
    },
    roles: {
      cache: {
        find(fn) {
          return rolesArray.find(fn);
        },
      },
    },
  };
}

// --- Tests -------------------------------------------------------------------

test('assigns the Minecraft role when permissions and hierarchy allow', async () => {
  const guild = makeGuild();
  const member = makeMember();
  const res = await assignMinecraftRole(guild, member, 'Minecraft');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.alreadyAssigned, false);
  assert.ok(member.roles.cache.has('r-mc'));
});

test('prevents duplicate role assignment', async () => {
  const guild = makeGuild();
  const member = makeMember(['r-mc']);
  const res = await assignMinecraftRole(guild, member, 'Minecraft');
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.alreadyAssigned, true);
});

test('rejects when bot lacks Manage Roles permission', async () => {
  const guild = makeGuild({ manageRoles: false });
  const member = makeMember();
  const res = await assignMinecraftRole(guild, member, 'Minecraft');
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.reason, 'missing_manage_roles_permission');
});

test('rejects when the role is above the bot highest role', async () => {
  const guild = makeGuild({ rolePosition: 15, botHighest: 10 });
  const member = makeMember();
  const res = await assignMinecraftRole(guild, member, 'Minecraft');
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.reason, 'role_hierarchy');
});

test('rejects when the role does not exist', async () => {
  const guild = makeGuild();
  const member = makeMember();
  const res = await assignMinecraftRole(guild, member, 'DoesNotExist');
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.reason, 'role_not_found');
});

test('removes the Minecraft role on disconnect', async () => {
  const guild = makeGuild();
  const member = makeMember(['r-mc']);
  const res = await removeMinecraftRole(guild, member, 'Minecraft');
  assert.strictEqual(res.ok, true);
  assert.ok(!member.roles.cache.has('r-mc'));
});

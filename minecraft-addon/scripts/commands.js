// Chat command handlers for the Discord Link addon.
//
// Commands (all read from chat, cancelled after handling):
//   /cd connect "<code>"    link this player's account
//   /cd view                show link status
//   /cd help                show help
//   /cd setup <url> <key>   operator-only server configuration

import { world, system } from '@minecraft/server';
import { completeLink, getStatus } from './api.js';
import { CFG_URL, CFG_KEY } from './config.js';

const HELP_TEXT = [
  '§a--- Discord Link Help ---',
  '§f/cd connect "<code>" §7- link your Discord and Minecraft account',
  '§f/cd view §7- show your link status',
  '§f/cd help §7- show this help',
  '§7Get a code in Discord with /cm connect <gamertag>.',
].join('\n');

world.beforeEvents.chatSend.subscribe((ev) => {
  const msg = ev.message.trim();

  const connectMatch = msg.match(/^\/cd\s+connect\s+"([^"]+)"$/i);
  if (connectMatch) {
    ev.cancel = true;
    handleConnect(ev.sender, connectMatch[1]);
    return;
  }

  if (/^\/cd\s+view$/i.test(msg)) {
    ev.cancel = true;
    handleView(ev.sender);
    return;
  }

  if (/^\/cd\s+help$/i.test(msg)) {
    ev.cancel = true;
    ev.sender.sendMessage(HELP_TEXT);
    return;
  }

  const setupMatch = msg.match(/^\/cd\s+setup\s+(\S+)\s+(\S+)$/i);
  if (setupMatch) {
    ev.cancel = true;
    handleSetup(ev.sender, setupMatch[1], setupMatch[2]);
  }
});

function handleSetup(player, url, apiKey) {
  if (!player.isOp()) {
    player.sendMessage('§cOnly operators can configure the link server.');
    return;
  }
  world.setDynamicProperty(CFG_URL, url);
  world.setDynamicProperty(CFG_KEY, apiKey);
  player.sendMessage('§aLink server configured. Players can now use /cd connect "<code>".');
}

function handleConnect(player, code) {
  // Identity comes from the authenticated server-side player object — never from
  // text typed by the player.
  const gamertag = player.name;
  const xuid = String(player.id);

  system.run(async () => {
    const result = await completeLink({ code, gamertag, xuid });

    if (!result.ok) {
      if (result.error === 'not_configured') {
        player.sendMessage('§cDiscord link is not configured. Ask an admin to run /cd setup <url> <apikey>.');
      } else if (result.error === 'network_error') {
        player.sendMessage('§cCould not reach the link server: ' + result.detail);
      } else {
        const message = (result.data && result.data.message) || 'Link rejected (status ' + result.status + ').';
        player.sendMessage('§c' + message);
      }
      return;
    }

    player.sendMessage('§aAccount linked successfully! Return to Discord and run /cm verify.');
  });
}

function handleView(player) {
  const xuid = String(player.id);

  system.run(async () => {
    const result = await getStatus(xuid);

    if (!result.ok) {
      if (result.error === 'not_configured') {
        player.sendMessage('§cDiscord link is not configured.');
      } else if (result.status === 404) {
        player.sendMessage('§7No Discord account is linked to this Minecraft account yet.');
      } else {
        player.sendMessage('§cCould not fetch status: ' + (result.detail || result.status));
      }
      return;
    }

    const d = result.data;
    player.sendMessage(
      [
        '§a--- Discord Link Status ---',
        '§fStatus: §e' + d.status,
        '§fMinecraft Gamertag: §e' + (d.actualGamertag || d.requestedGamertag || '—'),
        '§fConnected to Discord: §e' + (d.status === 'CONNECTED' ? 'Yes' : 'No'),
        '§fConnection date: §e' + (d.connectedAt ? new Date(d.connectedAt).toLocaleString() : '—'),
      ].join('\n')
    );
  });
}

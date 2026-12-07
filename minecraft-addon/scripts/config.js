// Config for the Discord Link addon.
//
// The backend URL and API key are stored as WORLD DYNAMIC PROPERTIES by an
// operator (via /cd setup <url> <apikey>), NOT in this addon's files. This
// keeps secrets out of the distributed behavior pack.

import { world } from '@minecraft/server';

export const CFG_URL = 'discordlink:backendUrl';
export const CFG_KEY = 'discordlink:apiKey';

export function getConfig() {
  return {
    backendUrl: String(world.getDynamicProperty(CFG_URL) || ''),
    apiKey: String(world.getDynamicProperty(CFG_KEY) || ''),
  };
}

export function isConfigured() {
  const cfg = getConfig();
  return Boolean(cfg.backendUrl && cfg.apiKey);
}

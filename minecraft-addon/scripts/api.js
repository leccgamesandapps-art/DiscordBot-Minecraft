// HTTP client for the Discord Link backend.
//
// Uses the official @minecraft/server-net module. This requires the "Server Net"
// experimental toggle to be enabled in the world. No secrets live in this file —
// credentials come from world dynamic properties (see config.js).

import { http, HttpRequest, HttpRequestMethod, HttpHeader } from '@minecraft/server-net';
import { getConfig } from './config.js';

function buildRequest(path, method, body) {
  const { backendUrl, apiKey } = getConfig();
  if (!backendUrl || !apiKey) return null;

  const request = new HttpRequest(backendUrl.replace(/\/$/, '') + path);
  request.method = method;
  request.headers = [
    new HttpHeader('Content-Type', 'application/json'),
    new HttpHeader('X-API-Key', apiKey),
  ];
  if (body !== undefined) {
    request.body = JSON.stringify(body);
  }
  return request;
}

async function send(request) {
  try {
    const response = await http.request(request);
    let data = {};
    try {
      data = JSON.parse(response.body);
    } catch {
      /* non-JSON body */
    }
    return { ok: response.status === 200, status: response.status, data };
  } catch (e) {
    return { ok: false, error: 'network_error', detail: String(e) };
  }
}

/**
 * POST /api/link/complete — validate code + authenticated player identity.
 */
export async function completeLink({ code, gamertag, xuid }) {
  const request = buildRequest('/api/link/complete', HttpRequestMethod.Post, { code, gamertag, xuid });
  if (!request) return { ok: false, error: 'not_configured' };
  return send(request);
}

/**
 * GET /api/link/status?xuid=... — status lookup for the in-game /cd view.
 */
export async function getStatus(xuid) {
  const request = buildRequest('/api/link/status?xuid=' + encodeURIComponent(String(xuid)), HttpRequestMethod.Get);
  if (!request) return { ok: false, error: 'not_configured' };
  return send(request);
}

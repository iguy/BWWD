// GET /api/me -> this browser's voting state and its ratings.
import { json, device, stateOf } from '../../lib/votes.js';

export async function onRequestGet(context) {
  const { env } = context;
  const d = await device(context);
  const { results } = await env.DB.prepare('SELECT photo, stars FROM votes WHERE device = ?').bind(d.id).all();
  const ratings = Object.fromEntries(results.map((r) => [r.photo, r.stars]));
  return json({ state: stateOf(d.row), ratings }, 200, d.setCookie ? { 'set-cookie': d.setCookie } : {});
}

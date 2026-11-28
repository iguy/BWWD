// POST /api/vote {src, page, alt, stars}
// One rating per photo per browser (re-rating replaces it). Votes only count once the voter's email is confirmed.
import { json, device, stateOf, photoId } from '../../lib/votes.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  const stars = Number(body.stars);
  const photo = photoId(body.src);
  const page = typeof body.page === 'string' && /^\/[a-z0-9-]+\/$/.test(body.page) ? body.page : null;
  if (!photo || !page || !Number.isInteger(stars) || stars < 1 || stars > 5) return json({ error: 'bad request' }, 400);

  const d = await device(context);
  await env.DB.prepare(
    `INSERT INTO votes (photo, device, stars, src, page, alt, updated) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(photo, device) DO UPDATE SET stars = excluded.stars, src = excluded.src, page = excluded.page, alt = excluded.alt, updated = excluded.updated`
  ).bind(photo, d.id, stars, body.src, page, String(body.alt || '').slice(0, 200), Date.now()).run();

  const state = stateOf(d.row);
  return json({ ok: true, state, counted: state === 'confirmed', photo }, 200, d.setCookie ? { 'set-cookie': d.setCookie } : {});
}

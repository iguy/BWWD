// GET /api/stats?page=/slug/ -> { photos: { "<src>": { avg, votes } } } for every rated photo on that page. Public.
import { json } from '../../lib/votes.js';

export async function onRequestGet({ request, env }) {
  const page = new URL(request.url).searchParams.get('page') || '';
  if (!/^\/[a-z0-9-]+\/$/.test(page)) return json({ error: 'bad request' }, 400);
  const { results } = await env.DB.prepare(
    'SELECT photo, AVG(stars) AS avg, COUNT(*) AS votes FROM votes WHERE page = ? GROUP BY photo'
  ).bind(page).all();
  const photos = Object.fromEntries(results.map((r) => [r.photo, { avg: Math.round(r.avg * 10) / 10, votes: r.votes }]));
  return json({ photos });
}

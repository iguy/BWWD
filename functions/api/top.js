// GET /api/top?n=12 -> highest-rated photos (one vote per browser per photo).
import { json } from '../../lib/votes.js';

const MIN_VOTES = 1;   // a photo needs this many ratings to be featured (raise later as votes grow)
const PRIOR = 3.5;     // pulls low-vote averages toward the middle so 1 five-star vote can't top the list

export async function onRequestGet({ request, env }) {
  const n = Math.min(24, Math.max(1, Number(new URL(request.url).searchParams.get('n')) || 12));
  const { results } = await env.DB.prepare(
    `SELECT photo, MAX(src) AS src, MAX(page) AS page, MAX(alt) AS alt, AVG(stars) AS avg, COUNT(*) AS votes
     FROM votes GROUP BY photo HAVING votes >= ? AND AVG(stars) >= 4.5`
  ).bind(MIN_VOTES).all();
  const ranked = results
    .map((r) => ({ ...r, score: (r.avg * r.votes + PRIOR * MIN_VOTES) / (r.votes + MIN_VOTES) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map(({ src, page, alt, avg, votes }) => ({ src, page, alt, avg: Math.round(avg * 10) / 10, votes }));
  return json({ photos: ranked }, 200, { 'cache-control': 'public, max-age=300' });
}

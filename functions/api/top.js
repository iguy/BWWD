// GET /api/top?n=20 -> the Viewers' favourites (one vote per browser per photo).
// Only photos rated five stars overall (average 4.5 or more). Ranked by the number of
// five-star votes, then by average rating, then by total votes.
import { json } from '../../lib/votes.js';

export async function onRequestGet({ request, env }) {
  const n = Math.min(20, Math.max(1, Number(new URL(request.url).searchParams.get('n')) || 20));
  const { results } = await env.DB.prepare(
    `SELECT photo, MAX(src) AS src, MAX(page) AS page, MAX(alt) AS alt, AVG(stars) AS avg, COUNT(*) AS votes,
            SUM(CASE WHEN stars = 5 THEN 1 ELSE 0 END) AS fives
     FROM votes GROUP BY photo
     HAVING fives >= 1 AND AVG(stars) >= 4.5
     ORDER BY fives DESC, avg DESC, votes DESC, MAX(updated) DESC
     LIMIT ?`
  ).bind(n).all();
  const photos = results.map(({ src, page, alt, avg, votes, fives }) => ({ src, page, alt, avg: Math.round(avg * 10) / 10, votes, fives }));
  return json({ photos }, 200, { 'cache-control': 'public, max-age=300' });
}

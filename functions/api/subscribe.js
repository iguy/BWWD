// POST /api/subscribe {email, page}
// Optional: saves the visitor's email (for new-photo updates) and links it to this browser. No confirmation email.
import { json, device, validEmail } from '../../lib/votes.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  if (!validEmail(body.email)) return json({ error: 'Please enter a valid email address.' }, 400);
  const email = body.email.trim().toLowerCase();

  const d = await device(context);
  const today = new Date().toISOString().slice(0, 10);
  const count = d.row.signup_day === today ? d.row.signups_today : 0;
  if (count >= 3) return json({ error: 'Too many sign-ups from this browser today. Try again tomorrow.' }, 429);

  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO voters (email, created) VALUES (?, ?)').bind(email, Date.now()),
    env.DB.prepare('UPDATE devices SET voter_email = ?, signups_today = ?, signup_day = ? WHERE id = ?').bind(email, count + 1, today, d.id),
  ]);
  return json({ ok: true, state: 'signed-up' }, 200, d.setCookie ? { 'set-cookie': d.setCookie } : {});
}

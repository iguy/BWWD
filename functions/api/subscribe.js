// POST /api/subscribe {email}
// Links this browser to an email and adds it to the Kit form. Kit's double opt-in email does the confirming.
import { json, device, validEmail, kitIsActive, confirmVoter } from '../../lib/votes.js';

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

  // Test mode (local only): confirm immediately.
  if (env.VOTE_TEST_MODE === '1') { await confirmVoter(env, email); return json({ ok: true, state: 'confirmed' }); }

  // Already a confirmed Kit subscriber? Count their votes straight away.
  if (await kitIsActive(env, email)) { await confirmVoter(env, email); return json({ ok: true, state: 'confirmed' }); }

  const headers = { 'X-Kit-Api-Key': env.KIT_API_KEY, 'content-type': 'application/json', accept: 'application/json' };
  const created = await fetch('https://api.kit.com/v4/subscribers', {
    method: 'POST', headers, body: JSON.stringify({ email_address: email, state: 'inactive' }),
  });
  if (!created.ok && created.status !== 422) return json({ error: 'Could not sign you up right now. Please try again.' }, 502);
  const added = await fetch(`https://api.kit.com/v4/forms/${env.KIT_FORM_ID}/subscribers`, {
    method: 'POST', headers, body: JSON.stringify({ email_address: email, referrer: 'https://photography.betterworldwithdesign.com' + (body.page || '/') }),
  });
  if (!added.ok) return json({ error: 'Could not sign you up right now. Please try again.' }, 502);
  return json({ ok: true, state: 'pending' });
}

// POST /api/kit-webhook?key=SECRET  (Kit webhook, event: subscriber.activated)
// Marks the voter confirmed, after checking with Kit that the address really is active.
import { json, kitIsActive, confirmVoter } from '../../lib/votes.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const key = new URL(request.url).searchParams.get('key');
  if (!env.KIT_WEBHOOK_SECRET || key !== env.KIT_WEBHOOK_SECRET) return json({ error: 'forbidden' }, 403);
  let body;
  try { body = await request.json(); } catch { return json({ ok: true }); }
  const events = Array.isArray(body.events) ? body.events : body.subscriber ? [{ data: { subscriber: body.subscriber } }] : [];
  for (const ev of events) {
    const email = ev?.data?.subscriber?.email_address?.toLowerCase();
    if (email && (await kitIsActive(env, email))) await confirmVoter(env, email);
  }
  return json({ ok: true });
}

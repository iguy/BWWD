// Shared helpers for the photo rating API (Cloudflare Pages Functions + D1).
export const COOKIE = 'bwwd_dev';

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

export function readCookie(request, name) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([A-Za-z0-9_-]{16,64})'));
  return m ? m[1] : null;
}

/** Returns the device id for this browser, creating one (and its cookie) if needed. */
export async function device(context) {
  const { request, env } = context;
  let id = readCookie(request, COOKIE);
  let setCookie = null;
  if (!id) {
    id = crypto.randomUUID().replace(/-/g, '');
    setCookie = `${COOKIE}=${id}; Path=/; Max-Age=63072000; HttpOnly; Secure; SameSite=Lax`;
  }
  await env.DB.prepare('INSERT OR IGNORE INTO devices (id, created) VALUES (?, ?)').bind(id, Date.now()).run();
  const row = await env.DB.prepare(
    'SELECT d.id, d.voter_email, d.signups_today, d.signup_day, v.confirmed FROM devices d LEFT JOIN voters v ON v.email = d.voter_email WHERE d.id = ?'
  ).bind(id).first();
  return { id, row, setCookie };
}

export const stateOf = (row) => (!row || !row.voter_email ? 'none' : row.confirmed ? 'confirmed' : 'pending');

/** Stable photo id: '/photography/x/name-1a2b3c4d.jpg' -> '/photography/x/name.jpg' (survives cache-busting renames). */
export function photoId(src) {
  if (typeof src !== 'string' || !/^\/photography\/[a-z0-9-]+\/[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/.test(src)) return null;
  return src.replace(/-[0-9a-f]{8}(\.\w+)$/, '$1');
}

export const validEmail = (e) =>
  typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e.trim());

/** Ask Kit whether this address has confirmed (state "active"). */
export async function kitIsActive(env, email) {
  if (!env.KIT_API_KEY) return false;
  const r = await fetch('https://api.kit.com/v4/subscribers?email_address=' + encodeURIComponent(email) + '&status=all', {
    headers: { 'X-Kit-Api-Key': env.KIT_API_KEY, accept: 'application/json' },
  });
  if (!r.ok) return false;
  const data = await r.json();
  return (data.subscribers || []).some((s) => s.email_address?.toLowerCase() === email && s.state === 'active');
}

export async function confirmVoter(env, email) {
  await env.DB.prepare('UPDATE voters SET confirmed = 1, confirmed_at = ? WHERE email = ? AND confirmed = 0').bind(Date.now(), email).run();
}

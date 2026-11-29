/*
  Photo ratings: 5 stars under every story photo, an optional email sign-up after the first vote,
  and the "Viewers' favourites" gallery (any element with class "viewer-favs").
  Talks to /api/me, /api/vote, /api/subscribe and /api/top (Cloudflare Pages Functions).
  If the API isn't reachable, nothing is shown.
*/
(function () {
  const css = `
  .rate { display: flex; align-items: center; gap: 2px; margin-top: .45rem; }
  .rate button { background: none; border: 0; padding: 4px 2px; font-size: 1.3rem; line-height: 1; cursor: pointer; color: var(--ink-soft, #888); opacity: .45; transition: opacity .15s, color .15s, transform .15s; }
  .rate:hover button, .rate.has button { opacity: .8; }
  .rate button.on { color: var(--brass, #c8813a); opacity: 1; }
  .rate button:hover { transform: scale(1.15); }
  .rate button:focus-visible { outline: 2px solid var(--brass, #c8813a); outline-offset: 2px; }
  .rate .rate-note { margin-left: .6rem; font-size: .8rem; letter-spacing: .04em; color: var(--brass, #c8813a); }
  .rate .rate-tally { margin-left: auto; padding-left: .8rem; font-size: .78rem; letter-spacing: .04em; color: var(--ink-soft, #888); white-space: nowrap; }
  .rate.just button.on { animation: rate-pop .35s ease; }
  @keyframes rate-pop { 50% { transform: scale(1.35); } }
  .rate-help { max-width: 680px; margin: 2.5rem auto 0; padding: 14px 16px; border-left: 3px solid var(--brass, #c8813a); font-size: .95rem; }
  .rate-help p { margin: 0; }
  .rate-signup { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 50; width: min(440px, calc(100vw - 32px));
    background: #1a1714; color: #efe6d6; border-bottom: 3px solid #c8813a; padding: 18px 18px 16px; box-shadow: 0 20px 50px -20px rgba(0,0,0,.8);
    font-family: var(--font-body, Georgia, serif); }
  .rate-signup p { margin: 0 0 .7rem; font-size: .95rem; line-height: 1.4; }
  .rate-signup form { display: flex; gap: 8px; }
  .rate-signup input { flex: 1; min-width: 0; padding: .55rem .7rem; border: 1px solid #3d2f22; background: #0f0d0b; color: #efe6d6; font: inherit; }
  .rate-signup button { padding: .55rem .9rem; border: 0; background: #c8813a; color: #1a1714; font: 600 .9rem/1 var(--font-body, Georgia, serif); cursor: pointer; }
  .rate-signup .close { position: absolute; top: 6px; right: 8px; background: none; color: #a8987f; font-size: 1.1rem; padding: 4px; }
  .rate-signup .err { color: #e8a08a; font-size: .85rem; margin: .5rem 0 0; }
  .vf { max-width: var(--wide, 1180px); margin: 2.5rem auto 3rem; }
  .vf-item { margin: 0 0 3.5rem; break-inside: avoid; opacity: 0; transform: translateY(14px); transition: opacity .7s ease, transform .7s ease; }
  .vf-item.in { opacity: 1; transform: none; }
  .vf-item a.vf-img { display: block; }
  .vf-item img { display: block; width: 100%; height: auto; background: rgba(255,255,255,.03); }
  .vf-item a.vf-img:hover img { opacity: .92; }
  .vf-cap { display: grid; grid-template-columns: auto 1fr; gap: 0 1.1rem; align-items: start; margin-top: 1rem; }
  .vf-rank { font-family: var(--font-display, Georgia, serif); font-size: 2.6rem; line-height: .9; color: var(--brass, #c8813a); font-variant-numeric: lining-nums; }
  .vf-cap, .vf-cap p { text-transform: none; letter-spacing: normal; }
  .vf-desc { margin: 0; font-family: var(--font-display, Georgia, serif); font-size: 1.15rem; line-height: 1.35; color: var(--ink, #efe6d6); }
  .vf-cap .vf-meta { margin: .45rem 0 0; font-size: .74rem; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-soft, #a8987f); }
  .vf-meta a { color: var(--brass, #c8813a); text-decoration: none; }
  .vf-meta a:hover { text-decoration: underline; }
  .vf-lead { margin-bottom: 4.5rem; }
  .vf-lead .vf-rank { font-size: 4rem; }
  .vf-lead .vf-desc { font-size: clamp(1.3rem, 2.4vw, 1.75rem); }
  .vf-lead img { max-height: 88vh; width: auto; max-width: 100%; margin: 0 auto; }
  .vf-rest { display: grid; grid-template-columns: 1fr 1fr; gap: 0 2.5rem; align-items: start; }
  .vf-col { min-width: 0; }
  .vf-col:nth-child(2) { padding-top: 5rem; }
  @media (max-width: 760px) { .vf-rest { display: flex; flex-direction: column; } .vf-col { display: contents; } .vf-lead .vf-rank { font-size: 3rem; } }
  `;
  const api = (path, body) =>
    fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' })
      .then((r) => r.json().then((j) => ({ ok: r.ok, ...j })));

  const stableId = (src) => src;
  let state = 'none';
  let stats = {};
  const tally = (id) => { const s = stats[id]; return s ? `${s.avg} ★ · ${s.votes} rating${s.votes === 1 ? '' : 's'}` : 'Not rated yet'; };
  const refreshStats = () => api('stats?page=' + encodeURIComponent(location.pathname)).then((r) => { if (r && r.photos) stats = r.photos; }).catch(() => {});
  let promptShown = false;

  function addStyle() { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }

  function signup(note) {
    if (document.querySelector('.rate-signup')) return;
    const box = document.createElement('div');
    box.className = 'rate-signup';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Get new photos by email');
    box.innerHTML = `<button class="close" type="button" aria-label="Close">✕</button>
      <p>Thanks, your vote counts. Want an email when new photos go up?</p>
      <form><input type="email" required autocomplete="email" placeholder="you@example.com" aria-label="Email address"><button type="submit">Sign me up</button></form>
      <p class="err" hidden></p>`;
    document.body.appendChild(box);
    const input = box.querySelector('input');
    const err = box.querySelector('.err');
    input.focus();
    box.querySelector('.close').onclick = () => box.remove();
    box.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      err.hidden = true;
      const r = await api('subscribe', { email: input.value, page: location.pathname }).catch(() => ({ ok: false, error: 'Something went wrong. Try again.' }));
      if (!r.ok) { err.textContent = r.error || 'Something went wrong. Try again.'; err.hidden = false; return; }
      state = r.state;
      box.innerHTML = '<p>Thanks. You’re on the list.</p>';
      setTimeout(() => box.remove(), 4000);
    };
  }

  function widget(img, current) {
    const fig = img.closest('figure');
    if (!fig || fig.querySelector('.rate')) return;
    const bar = document.createElement('div');
    bar.className = 'rate' + (current ? ' has' : '');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Rate this photo');
    const note = document.createElement('span');
    note.className = 'rate-note';
    const id = stableId(img.getAttribute('src'));
    const tal = document.createElement('span');
    tal.className = 'rate-tally';
    tal.textContent = tally(id);
    const paint = (n) => bar.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i < n));
    for (let i = 1; i <= 5; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = '★';
      b.setAttribute('aria-label', `${i} star${i > 1 ? 's' : ''}`);
      b.onclick = async () => {
        paint(i); bar.classList.add('has');
        bar.classList.remove('just'); void bar.offsetWidth; bar.classList.add('just');
        note.textContent = 'Saving…';
        const r = await api('vote', { src: img.getAttribute('src'), page: location.pathname, alt: img.alt, stars: i }).catch(() => null);
        if (!r || !r.ok) { note.textContent = 'Not saved, try again'; return; }
        state = r.state;
        note.textContent = `Thanks, you gave it ${i}`;
        await refreshStats(); tal.textContent = tally(id);
        if (state === 'none' && !promptShown) { promptShown = true; signup(); }
      };
      b.onmouseenter = () => paint(i);
      bar.appendChild(b);
    }
    bar.onmouseleave = () => paint(Number(bar.dataset.v || current || 0));
    bar.appendChild(note);
    bar.appendChild(tal);
    if (current) { paint(current); bar.dataset.v = current; note.textContent = `Your rating: ${current}`; }
    const cap = fig.querySelector('figcaption');
    fig.insertBefore(bar, cap || null);
    bar.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => (bar.dataset.v = i + 1)));
  }

  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function favourites(el) {
    const [r, titles] = await Promise.all([
      api('top?n=' + (el.dataset.count || 12)).catch(() => null),
      fetch('/stories.json').then((x) => x.json()).catch(() => ({})),
    ]);
    if (!r || !r.photos) { el.remove(); return; }
    if (!r.photos.length) {
      el.innerHTML = '<p class="viewer-favs-empty">Nothing here yet. Rate photos across the site and the most-loved land here.</p>';
      return;
    }
    const item = (p, i) => {
      const n = String(i + 1).padStart(2, '0');
      const story = titles[p.page] || 'the full story';
      return `<figure class="vf-item${i === 0 ? ' vf-lead' : ''}" style="order:${i}">
        <a class="vf-img" href="${esc(p.page)}"><img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async"></a>
        <figcaption class="vf-cap"><span class="vf-rank">${n}</span><div>
          <p class="vf-desc">${esc(p.alt)}</p>
          <p class="vf-meta">${p.avg} ★ · ${p.votes} rating${p.votes === 1 ? '' : 's'} · From <a href="${esc(p.page)}">${esc(story)}</a></p>
        </div></figcaption></figure>`;
    };
    const [lead, ...rest] = r.photos;
    el.innerHTML = `<div class="vf">${item(lead, 0)}${rest.length ? `<div class="vf-rest"><div class="vf-col">${rest.map((p, i) => i % 2 ? '' : item(p, i + 1)).join('')}</div><div class="vf-col">${rest.map((p, i) => i % 2 ? item(p, i + 1) : '').join('')}</div></div>` : ''}</div>`;
    const items = el.querySelectorAll('.vf-item');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      items.forEach((x) => io.observe(x));
    } else items.forEach((x) => x.classList.add('in'));
  }

  async function init() {
    const favs = document.querySelectorAll('.viewer-favs');
    const rateable = !document.querySelector('[data-norate]');
    const imgs = rateable ? Array.from(document.querySelectorAll('.story figure img')).filter((i) => !i.closest('.showcase')) : [];
    if (!favs.length && !imgs.length) return;
    let me;
    try { me = await api('me'); } catch { me = null; }
    if (!me || !me.ok) { favs.forEach((f) => f.remove()); return; }   // API not set up: show nothing
    addStyle();
    document.querySelectorAll('.rate-help').forEach((h) => { if (imgs.length) h.hidden = false; });
    state = me.state;
    if (imgs.length) await refreshStats();
    imgs.forEach((img) => widget(img, me.ratings[stableId(img.getAttribute('src'))]));
    favs.forEach(favourites);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

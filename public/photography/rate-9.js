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
  .rate-signup { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 50; width: min(440px, calc(100vw - 32px));
    background: #1a1714; color: #efe6d6; border-bottom: 3px solid #c8813a; padding: 18px 18px 16px; box-shadow: 0 20px 50px -20px rgba(0,0,0,.8);
    font-family: var(--font-body, Georgia, serif); }
  .rate-signup p { margin: 0 0 .7rem; font-size: .95rem; line-height: 1.4; }
  .rate-signup form { display: flex; gap: 8px; }
  .rate-signup input { flex: 1; min-width: 0; padding: .55rem .7rem; border: 1px solid #3d2f22; background: #0f0d0b; color: #efe6d6; font: inherit; }
  .rate-signup button { padding: .55rem .9rem; border: 0; background: #c8813a; color: #1a1714; font: 600 .9rem/1 var(--font-body, Georgia, serif); cursor: pointer; }
  .rate-signup .close { position: absolute; top: 6px; right: 8px; background: none; color: #a8987f; font-size: 1.1rem; padding: 4px; }
  .rate-signup .err { color: #e8a08a; font-size: .85rem; margin: .5rem 0 0; }
  .vf { max-width: var(--wide, 1180px); margin: 3rem auto 2rem; }
  .vf-row { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 2rem; align-items: start; margin: 0 0 6rem; }
  .vf-item { margin: 0; min-width: 0; opacity: 0; transform: translateY(18px); transition: opacity .8s ease, transform .8s ease; }
  .vf-item.in { opacity: 1; transform: none; }
  .vf-item a.vf-img { display: block; }
  .vf-item img { display: block; width: auto; max-width: 100%; height: auto; max-height: 82vh; margin: 0 auto; background: rgba(255,255,255,.03); transition: opacity .2s; }
  .vf-item a.vf-img:hover img { opacity: .9; }
  .vf-cap, .vf-cap p { text-transform: none; letter-spacing: normal; }
  .vf-cap { display: grid; grid-template-columns: auto 1fr; gap: 0 1rem; align-items: start; margin-top: 1rem; }
  .vf-rank { font-family: var(--font-display, Georgia, serif); font-size: 2.4rem; line-height: .9; color: var(--brass, #c8813a); font-variant-numeric: lining-nums; }
  .vf-desc { margin: 0; font-family: var(--font-display, Georgia, serif); font-size: 1.1rem; line-height: 1.35; color: var(--ink, #efe6d6); }
  .vf-cap .vf-meta { margin: .45rem 0 0; font-size: .72rem; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-soft, #a8987f); }
  .vf-meta a { color: var(--brass, #c8813a); text-decoration: none; }
  .vf-meta a:hover { text-decoration: underline; }
  /* side layouts: photo and caption share a row */
  .vf-side { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 2rem; }
  .vf-side .vf-cap { margin: 0; grid-template-columns: 1fr; align-self: end; }
  .vf-side.mid .vf-cap { align-self: center; }
  .vf-side .vf-rank { font-size: clamp(3.5rem, 7vw, 6rem); margin-bottom: .6rem; }
  .vf-side .vf-desc { font-size: clamp(1.2rem, 2vw, 1.6rem); }
  .vf-hero .vf-rank { font-size: clamp(4.5rem, 10vw, 8rem); }
  .vf-hero .vf-desc { font-size: clamp(1.4rem, 2.6vw, 2rem); }
  .vf-center .vf-cap { max-width: 34rem; margin-left: auto; margin-right: auto; }
  @media (max-width: 800px) {
    .vf-row, .vf-side { display: block; margin-bottom: 0; }
    .vf-item { margin: 0 0 3.5rem !important; }
    .vf-side .vf-cap { margin-top: 1rem; grid-template-columns: auto 1fr; }
    .vf-side .vf-rank, .vf-hero .vf-rank { font-size: 3rem; margin: 0; }
  }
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
  // Load each photo first so the layout can give landscape and portrait frames the right slots.
  const ratioOf = (src) => new Promise((res) => {
    const im = new Image(); let done = false;
    const end = (r) => { if (!done) { done = true; res(r); } };
    im.onload = () => end(im.naturalWidth / im.naturalHeight || 1.5);
    im.onerror = () => end(1.5);
    setTimeout(() => end(1.5), 6000);
    im.src = src;
  });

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
    const photos = r.photos.map((p, i) => ({ ...p, n: String(i + 1).padStart(2, '0') }));
    await Promise.all(photos.map(async (p) => { p.r = await ratioOf(p.src); }));
    const tall = (p) => p.r < 0.95;

    const img = (p, eager) => `<a class="vf-img" href="${esc(p.page)}"><img src="${esc(p.src)}" alt="${esc(p.alt)}" ${eager ? '' : 'loading="lazy"'} decoding="async"></a>`;
    const cap = (p, style) => {
      const story = titles[p.page] || 'the full story';
      return `<figcaption class="vf-cap"${style ? ` style="${style}"` : ''}><span class="vf-rank">${p.n}</span><div>
        <p class="vf-desc">${esc(p.alt)}</p>
        <p class="vf-meta">${p.avg} ★ · ${p.votes} rating${p.votes === 1 ? '' : 's'} · From <a href="${esc(p.page)}">${esc(story)}</a></p></div></figcaption>`;
    };
    // A figure in a given column span, with its caption below.
    const block = (p, col, extra = '', eager = false) =>
      `<figure class="vf-item" style="grid-column:${col};${extra}">${img(p, eager)}${cap(p)}</figure>`;
    // A figure that shares its row with a large side caption.
    const side = (p, imgCol, capCol, cls = '', eager = false) =>
      `<figure class="vf-item vf-side ${cls}"><div style="grid-column:${imgCol};grid-row:1">${img(p, eager)}</div>${cap(p, `grid-column:${capCol};grid-row:1`)}</figure>`;

    const rows = [];
    const queue = photos.slice();
    // Opening: the top-rated photo, big, number to the side.
    const first = queue.shift();
    rows.push(tall(first)
      ? side(first, '3 / 9', '9 / 13', 'vf-hero mid', true)
      : side(first, '1 / 10', '10 / 13', 'vf-hero', true));

    const templates = [
      // offset pair: one large, one smaller dropped lower
      () => {
        const a = queue.shift(), b = queue.shift();
        if (!b) return single(a);
        // Keep rank order (left = higher). Wide frames get the larger share.
        const aCol = tall(a) ? (tall(b) ? '1 / 6' : '1 / 5') : (tall(b) ? '1 / 8' : '1 / 8');
        const bCol = tall(b) ? (tall(a) ? '8 / 13' : '9 / 13') : (tall(a) ? '6 / 13' : '8 / 13');
        return `<div class="vf-row">${block(a, aCol)}${block(b, bCol, 'margin-top:7rem')}</div>`;
      },
      // feature with the caption on the left
      () => {
        const a = queue.shift();
        return `<div class="vf-row">${tall(a) ? side(a, '6 / 11', '2 / 6', 'mid') : side(a, '5 / 13', '1 / 5')}</div>`;
      },
      // trio, staggered
      () => {
        const set = [queue.shift(), queue.shift(), queue.shift()].filter(Boolean);
        if (set.length < 3) return set.length === 2 ? pair(set) : single(set[0]);
        const offs = ['0', '4rem', '1.5rem'];
        return `<div class="vf-row">${set.map((p, i) => block(p, `${i * 4 + 1} / span 4`, `margin-top:${offs[i]}`)).join('')}</div>`;
      },
      // centred single
      () => single(queue.shift()),
      // feature with the caption on the right
      () => {
        const a = queue.shift();
        return `<div class="vf-row">${tall(a) ? side(a, '2 / 7', '7 / 11', 'mid') : side(a, '1 / 9', '9 / 13')}</div>`;
      },
    ];
    const single = (p) => `<div class="vf-row vf-center">${block(p, tall(p) ? '4 / 10' : '2 / 12')}</div>`;
    const pair = (set) => `<div class="vf-row">${block(set[0], '1 / 7')}${block(set[1], '7 / 13', 'margin-top:4rem')}</div>`;

    let k = 0;
    while (queue.length) rows.push(templates[k++ % templates.length]());

    el.innerHTML = `<div class="vf">${rows.join('')}</div>`;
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

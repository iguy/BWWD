/*
  Fallen: fifteen leaves, each revealed through a slow mask over the last, so for a few seconds
  two leaves read as one image. Opens and closes on type cards with the photograph seen through the letters.
  render(t) is a pure function of time, so the same code drives the web page and the frame-by-frame video.
  Markup: <div class="showcase" data-src="/photography/fallen/fallen-NN.jpg" data-count="15"
               data-open="October became November" data-close="Things That Still Feel Like Light"></div>
*/
(function () {
  const PER = 5.4;      // seconds per leaf
  const REVEAL = 3.8;   // how long the mask takes to open: the two leaves share the frame for this long
  const INTRO = 5.0;    // opening title card
  const OUTRO = 6.0;    // closing title card
  const STYLES = ['blinds', 'iris', 'diagonal', 'rings', 'doors', 'spin'];
  const BASE = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || '/photography/fallen/';

  const css = `
  @font-face { font-family: 'Fraunces SC'; src: url(${BASE}fraunces-latin-600-normal.woff2) format('woff2'); font-weight: 600; font-display: block; }
  @font-face { font-family: 'Fraunces SC'; src: url(${BASE}fraunces-latin-400-italic.woff2) format('woff2'); font-weight: 400; font-style: italic; font-display: block; }
  .showcase { position: relative; width: 100%; height: 100%; overflow: hidden; background: #0d0b09; container-type: size; cursor: pointer; }
  .showcase .sc-frame { position: absolute; inset: 7%; overflow: hidden; }
  .showcase .sc-leaf { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; will-change: transform, clip-path, opacity; }
  .showcase .sc-type { position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; text-align: center; padding: 0 6%;
    font-family: 'Fraunces SC', Georgia, serif; font-weight: 600; line-height: .9; flex-direction: column; pointer-events: none;
    color: transparent; -webkit-background-clip: text; background-clip: text; background-position: center; opacity: 0; }
  .showcase .sc-type em { font-style: italic; font-weight: 400; }
  .showcase .sc-cap { position: absolute; left: 0; right: 0; bottom: 2.6%; z-index: 6; text-align: center; font: italic 400 13px/1 'Fraunces SC', Georgia, serif; letter-spacing: .08em; color: rgba(236,228,210,.55); pointer-events: none; }
  .showcase .sc-tap { position: absolute; top: 3%; right: 3%; z-index: 6; font: 600 10px/1 system-ui, sans-serif; letter-spacing: .25em; text-transform: uppercase; color: rgba(236,228,210,.35); }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);

  function spinPoint(r) {
    const a = r * Math.PI * 2 - Math.PI / 2;
    return `${(50 + Math.cos(a) * 150).toFixed(2)}% ${(50 + Math.sin(a) * 150).toFixed(2)}%`;
  }
  function mask(el, kind, r) {
    el.style.clipPath = '';
    el.style.webkitMaskImage = el.style.maskImage = '';
    if (r >= 1 || !kind) return;
    const p = (n) => (n * 100).toFixed(2) + '%';
    if (kind === 'iris') el.style.clipPath = `circle(${p(r * 0.75)} at 50% 50%)`;
    else if (kind === 'diagonal') el.style.clipPath = `polygon(0 0, ${p(r * 2)} 0, 0 ${p(r * 2)})`;
    else if (kind === 'doors') el.style.clipPath = `inset(0 ${p((1 - r) * 0.5)} 0 ${p((1 - r) * 0.5)})`;
    else if (kind === 'spin') el.style.clipPath = `polygon(50% 50%, 50% -50%, ${r > 0.25 ? '150% -50%,' : ''} ${r > 0.5 ? '150% 150%,' : ''} ${r > 0.75 ? '-50% 150%,' : ''} ${spinPoint(r)})`;
    else {
      // soft-edged blinds and rings: feathered, so the two leaves blend along every edge
      const g = kind === 'blinds'
        ? `repeating-linear-gradient(90deg, #000 0, #000 ${(r * 10).toFixed(2)}%, transparent ${Math.min(10, r * 10 + 2.5).toFixed(2)}%, transparent 10%)`
        : `repeating-radial-gradient(circle at 50% 50%, #000 0, #000 ${(r * 9).toFixed(2)}%, transparent ${Math.min(9, r * 9 + 2.2).toFixed(2)}%, transparent 9%)`;
      el.style.webkitMaskImage = el.style.maskImage = g;
    }
  }

  function build(root) {
    const n = +root.dataset.count;
    const srcs = Array.from({ length: n }, (_, i) => root.dataset.src.replace('NN', String(i + 1).padStart(2, '0')));
    const openText = root.dataset.open || '';
    const closeText = root.dataset.close || '';
    root.innerHTML = '';
    const frame = document.createElement('div'); frame.className = 'sc-frame';
    const type = document.createElement('div'); type.className = 'sc-type';
    const cap = document.createElement('div'); cap.className = 'sc-cap';
    root.append(frame, type, cap);
    if (!root.hasAttribute('data-render')) { const tap = document.createElement('div'); tap.className = 'sc-tap'; tap.textContent = 'Tap to pause'; root.append(tap); }
    const leaves = srcs.map((src) => { const im = new Image(); im.className = 'sc-leaf'; im.alt = ''; im.decoding = 'async'; im.src = src; frame.appendChild(im); return im; });
    const L = INTRO + n * PER + OUTRO;

    const setType = (text, src, size, spacing, bg, op) => {
      if (type.dataset.text !== text) {
        type.dataset.text = text;
        const words = text.split(' ');
        const lines = words.length > 3 ? [words.slice(0, Math.ceil(words.length / 2)), words.slice(Math.ceil(words.length / 2))] : words.map((w) => [w]);
        type.innerHTML = lines.map((l, li) => l.map((w, wi) => (li === lines.length - 1 && wi === l.length - 1 ? `<em>${w}</em>` : w)).join(' ')).join('<br>');
      }
      Object.assign(type.style, {
        backgroundImage: `url(${src})`, fontSize: `${size}cqmin`, letterSpacing: `${spacing}em`,
        backgroundSize: `${bg}% auto`, opacity: op,
      });
    };
    const show = (im, z, scale, op = 1) => Object.assign(im.style, { opacity: op, zIndex: z, transform: `scale(${scale.toFixed(4)})` });

    function render(t) {
      t = ((t % L) + L) % L;
      leaves.forEach((im) => { im.style.opacity = 0; });
      type.style.opacity = 0;
      cap.textContent = '';

      if (t < INTRO) {
        // First leaf seen through the letters; the letters spread and the photograph opens out behind them.
        const p = t / INTRO;
        setType(openText, srcs[0], (17 + 3 * p).toFixed(2), (0.06 * p).toFixed(3), (90 + 30 * p).toFixed(1),
          (clamp(p / 0.25) * (1 - clamp((p - 0.6) / 0.35))).toFixed(3));
        const r = ease(clamp((p - 0.45) / 0.55));
        if (r > 0) { show(leaves[0], 2, 1.1 - 0.05 * r, r); mask(leaves[0], 'iris', r); }
        return 0;
      }

      const tm = t - INTRO;
      if (tm < n * PER) {
        const k = Math.floor(tm / PER);
        const u = tm - k * PER;
        // the leaf underneath stays at full strength, so for the length of the reveal the two are one image
        if (k > 0) { show(leaves[k - 1], 1, 1.0 + 0.02 * (1 - (u + PER) / (PER + REVEAL))); mask(leaves[k - 1], '', 1); }
        const r = k === 0 ? 1 : ease(clamp(u / REVEAL));
        const kind = STYLES[k % STYLES.length];
        const z = 1.06 - 0.05 * easeOut(clamp(u / PER));
        show(leaves[k], 2, z, k === 0 ? 1 : 0.4 + 0.6 * r);
        if (kind === 'spin' && r < 1) leaves[k].style.transform += ` rotate(${((1 - r) * -6).toFixed(2)}deg)`;
        mask(leaves[k], k === 0 ? '' : kind, r);
        cap.textContent = `${k + 1} / ${n}`;
        return k;
      }

      // The last leaf draws back into the closing line, seen through the letters, then to black.
      const p = (tm - n * PER) / OUTRO;
      show(leaves[n - 1], 2, 1.0 - 0.05 * ease(clamp(p / 0.5)), 1 - ease(clamp(p / 0.45)));
      setType(closeText, srcs[8], (12.5 - 1.2 * p).toFixed(2), (0.05 - 0.05 * p).toFixed(3), (110 - 20 * p).toFixed(1),
        (clamp((p - 0.1) / 0.3) * (1 - clamp((p - 0.85) / 0.15))).toFixed(3));
      return n - 1;
    }

    if (!root.hasAttribute('data-render')) {
      let start = performance.now(), paused = false, pausedAt = 0;
      root.addEventListener('click', () => {
        paused = !paused;
        if (paused) pausedAt = performance.now(); else start += performance.now() - pausedAt;
        const tap = root.querySelector('.sc-tap'); if (tap) tap.textContent = paused ? 'Tap to play' : 'Tap to pause';
      });
      const loop = (now) => { if (!paused) render((now - start) / 1000); requestAnimationFrame(loop); };
      const ready = document.fonts ? document.fonts.load("600 40px 'Fraunces SC'") : Promise.resolve();
      ready.finally(() => { start = performance.now(); requestAnimationFrame(loop); });
    }
    return { render, length: L };
  }

  window.__showcase = Array.from(document.querySelectorAll('.showcase')).map(build);
})();

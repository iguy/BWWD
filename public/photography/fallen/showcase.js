/*
  Fallen: a beat-timed showcase of fifteen leaves.
  Pure function of time (render(t)), so the same code drives the web page and the frame-by-frame video render.
  Usage: <div class="showcase" data-src="/photography/fallen/fallen-NN.jpg" data-count="15" data-colors="#..."></div>
*/
(function () {
  const BEAT = 0.5;            // 120 bpm
  const PER = BEAT * 5;        // a new leaf every five beats
  const REVEAL = 0.9;          // seconds for a mask to open
  const STYLES = ['iris', 'diagonal', 'blinds', 'rings', 'doors', 'spin'];

  const css = `
  .showcase { position: relative; width: 100%; height: 100%; overflow: hidden; background: #0b0908; isolation: isolate; cursor: pointer; }
  .showcase .sc-beam { position: absolute; inset: -50%; z-index: 0; mix-blend-mode: screen; pointer-events: none; }
  .showcase .sc-glow { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
  .showcase .sc-frame { position: absolute; inset: 8%; z-index: 1; overflow: hidden; box-shadow: 0 30px 80px -20px rgba(0,0,0,.9); }
  .showcase .sc-leaf { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; will-change: transform, clip-path, filter;
    box-shadow: 0 0 0 1px rgba(255,255,255,.04); }
  .showcase .sc-count { position: absolute; left: 0; right: 0; bottom: 2.6%; z-index: 2; text-align: center; font: 600 11px/1 system-ui, sans-serif; letter-spacing: .3em; color: rgba(255,255,255,.55); pointer-events: none; }
  .showcase .sc-tap { position: absolute; top: 3%; right: 4%; z-index: 2; font: 600 10px/1 system-ui, sans-serif; letter-spacing: .25em; text-transform: uppercase; color: rgba(255,255,255,.4); }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeOutBack = (x) => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  function mask(el, kind, r) {
    // reset
    el.style.clipPath = '';
    el.style.webkitMaskImage = el.style.maskImage = '';
    if (r >= 1) return;
    const p = (n) => (n * 100).toFixed(2) + '%';
    switch (kind) {
      case 'iris':
        el.style.clipPath = `circle(${p(r * 0.75)} at 50% 50%)`; break;
      case 'diagonal': {
        const x = r * 2;
        el.style.clipPath = `polygon(0 0, ${p(x)} 0, 0 ${p(x)})`; break;
      }
      case 'blinds': {
        const m = `repeating-linear-gradient(90deg, #000 0, #000 ${(r * 10).toFixed(2)}%, transparent ${(r * 10).toFixed(2)}%, transparent 10%)`;
        el.style.webkitMaskImage = el.style.maskImage = m; break;
      }
      case 'rings': {
        const m = `repeating-radial-gradient(circle at 50% 50%, #000 0, #000 ${(r * 9).toFixed(2)}%, transparent ${(r * 9).toFixed(2)}%, transparent 9%)`;
        el.style.webkitMaskImage = el.style.maskImage = m; break;
      }
      case 'doors': {
        const s = p((1 - r) * 0.5);
        el.style.clipPath = `inset(0 ${s} 0 ${s})`; break;
      }
      case 'spin':
        el.style.clipPath = `polygon(50% 50%, 50% -50%, ${r > 0.25 ? '150% -50%,' : ''} ${r > 0.5 ? '150% 150%,' : ''} ${r > 0.75 ? '-50% 150%,' : ''} ${spinPoint(r)})`; break;
    }
  }
  function spinPoint(r) {
    // point on a big square around the centre at angle r*360 (clockwise from top)
    const a = r * Math.PI * 2 - Math.PI / 2;
    const x = 50 + Math.cos(a) * 150, y = 50 + Math.sin(a) * 150;
    return `${x.toFixed(2)}% ${y.toFixed(2)}%`;
  }

  function build(root) {
    const n = +root.dataset.count;
    const colors = root.dataset.colors.split(' ');
    const srcs = Array.from({ length: n }, (_, i) => root.dataset.src.replace('NN', String(i + 1).padStart(2, '0')));
    root.innerHTML = '';
    const glow = document.createElement('div'); glow.className = 'sc-glow';
    const beamA = document.createElement('div'); beamA.className = 'sc-beam';
    const beamB = document.createElement('div'); beamB.className = 'sc-beam';
    const frame = document.createElement('div'); frame.className = 'sc-frame';
    const count = document.createElement('div'); count.className = 'sc-count';
    root.append(glow, beamA, beamB, frame, count);
    if (!root.hasAttribute('data-render')) { const tap = document.createElement('div'); tap.className = 'sc-tap'; tap.textContent = 'Tap to pause'; root.append(tap); }
    const leaves = srcs.map((src) => { const im = new Image(); im.className = 'sc-leaf'; im.alt = ''; im.decoding = 'async'; im.src = src; frame.appendChild(im); return im; });
    const L = n * PER;

    function render(t) {
      t = ((t % L) + L) % L;
      const k = Math.floor(t / PER);
      const u = t - k * PER;
      const prev = (k - 1 + n) % n;
      const beatPhase = (t % BEAT) / BEAT;
      const kick = Math.exp(-beatPhase * 7);                // 1 on the beat, decays fast
      const r = clamp(u / REVEAL);

      leaves.forEach((im, i) => { if (i !== k && i !== prev) im.style.opacity = 0; });

      // the leaf underneath keeps drifting, dims as the new one opens
      const pu = u + PER;
      const pd = 1 - clamp(r) * 0.55;
      Object.assign(leaves[prev].style, {
        opacity: 1, zIndex: 1,
        transform: `scale(${(1.0 + 0.06 * (1 - pu / (PER + REVEAL))).toFixed(4)})`,
        filter: `brightness(${pd.toFixed(3)})`,
      });
      mask(leaves[prev], '', 1);

      // the new leaf: mask reveal + punch-in zoom + flash + beat kick
      const cur = leaves[k];
      const z = 1.45 - 0.42 * easeOutBack(clamp(u / (REVEAL * 1.2)));
      const drift = 0.04 * clamp((u - REVEAL) / (PER - REVEAL));
      const scale = (z - drift) * (1 + 0.035 * kick);
      const kind = STYLES[k % STYLES.length];
      const rot = kind === 'spin' ? (1 - easeOut(r)) * -14 : 0;
      const flash = 1 + 0.4 * Math.pow(1 - r, 2) + 0.06 * kick;
      Object.assign(cur.style, {
        opacity: 1, zIndex: 2,
        transform: `scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
        filter: `brightness(${flash.toFixed(3)}) saturate(${(1.05 + 0.15 * kick).toFixed(3)})`,
      });
      mask(cur, kind, easeOut(r));

      // club lights: beams and glow in the current leaf's colour, crossfading from the last
      const c = colors[k], pc = colors[prev];
      const a1 = (t * 38) % 360, a2 = (360 - (t * 27) % 360);
      const beamOp = 0.55 + 0.45 * kick;
      beamA.style.background = `conic-gradient(from ${a1}deg at 50% 50%, transparent 0deg, ${c} 8deg, transparent 22deg, transparent 90deg, ${c} 98deg, transparent 112deg, transparent 180deg, ${c} 188deg, transparent 202deg, transparent 270deg, ${c} 278deg, transparent 292deg)`;
      beamA.style.opacity = (beamOp * r).toFixed(3);
      beamB.style.background = `conic-gradient(from ${a2}deg at 50% 50%, transparent 0deg, ${pc} 6deg, transparent 18deg, transparent 120deg, ${pc} 126deg, transparent 138deg, transparent 240deg, ${pc} 246deg, transparent 258deg)`;
      beamB.style.opacity = (beamOp * (1 - r) + 0.25).toFixed(3);
      glow.style.background = `radial-gradient(ellipse at 50% 50%, ${c}${Math.round(90 + 80 * kick).toString(16)} 0%, ${c}22 45%, transparent 75%)`;

      count.textContent = `${k + 1} / ${n}`;
      return k;
    }

    // live playback (skipped when a renderer drives the frames)
    if (!root.hasAttribute('data-render')) {
      let start = performance.now(), paused = false, pausedAt = 0;
      root.addEventListener('click', () => {
        paused = !paused;
        if (paused) pausedAt = performance.now(); else start += performance.now() - pausedAt;
        const tap = root.querySelector('.sc-tap'); if (tap) tap.textContent = paused ? 'Tap to play' : 'Tap to pause';
      });
      const loop = (now) => { if (!paused) render((now - start) / 1000); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    return { render, length: L };
  }

  const roots = Array.from(document.querySelectorAll('.showcase'));
  window.__showcase = roots.map(build);
})();

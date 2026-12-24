// The background, alive everywhere: dust drifting up, columns of base58 falling like a ledger being read (bright
// heads, fading tails), sparks that re-roll their glyph, public traces that draw themselves, and one ambient motif
// per page layer, cross-faded as you scroll: ledger rows, ghost plates, hop arcs, rings of 16, embers, candles,
// orbits, a pixel grid, pulses, leaks and a rain of words. About 24 frames a second, paused when the tab is hidden,
// drawn once and left still under reduced motion.
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const COL = ['242,237,230', '244,183,40', '242,104,34'];
const WORDS = ['Ghost wallet', 'Hop', 'Deposit address', 'Solver', 'Shielded pool', 'Orchard', 'Unified address', 'Viewing key', 'Ring signature', 'Decoy', 'Stealth address', 'RingCT', 'Unlinkability', 'Dust', 'Funding trail', 'Solana Pay', 'Reference key'];
const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const glyph = () => B58[(R() * 58) | 0];
const sig = n => Array.from({ length: n }, glyph).join('');

export function startField(cv, { reduced = false, order = null } = {}) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, visible = true, nextTrace = 0, mobile = false, colL = 0, colR = 0;
  let dust = [], traces = [], trails = [], sparks = [], pos = 0, posS = 0;
  const ORDER = order || [];
  const M = {};                                   // per-motif state, built lazily
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; mobile = W <= 1080;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const main = document.querySelector('main'), r = main && main.getBoundingClientRect();
    colL = !mobile && r ? r.left : -1; colR = !mobile && r ? r.right : -1;
    const n = Math.round((W * H) / (mobile ? 9000 : 6500));
    dust = Array.from({ length: n }, () => ({ x: R() * W, y: R() * H, v: .04 + R() * .22, a: .05 + R() * .32, s: R() < .12 ? 2 : 1, c: R() < .06 ? (R() < .5 ? 1 : 2) : 0, ph: R() * 6 }));
    const step = mobile ? 34 : 40, cols = Math.floor(W / step);
    trails = Array.from({ length: cols }, (_, k) => newTrail(k * step + step / 2, true));
    sparks = [];
    for (const k in M) delete M[k];
  }
  // a falling column of glyphs: most columns rest, a few are always running
  function newTrail(x, scatter) {
    const len = 6 + ((R() * 14) | 0);
    return { x, y: scatter ? R() * H * 1.4 - H * .4 : -len * 15 - R() * H, v: 38 + R() * 110, len, ch: Array.from({ length: len }, glyph), c: R() < .16 ? 1 : R() < .1 ? 2 : 0, idle: scatter ? R() < .62 : R() < .5, t: 0 };
  }
  const inCol = x => x > colL - 10 && x < colR + 10;
  function trace(now) {
    const left = !mobile ? colR + 24 : W * .04;
    const n = 3 + Math.floor(R() * 4), x0 = left + R() * Math.max(40, W - left - 220), y0 = H * (.12 + R() * .76), pts = [];
    let x = x0, y = y0;
    for (let i = 0; i < n; i++) { pts.push([x, y]); x = Math.max(left, Math.min(W - 8, x + (R() - .4) * 160)); y += (R() - .5) * 120; }
    traces.push({ pts, t0: now, life: 5200 + R() * 2600, soft: mobile });
  }
  // ---------------------------------------------------------------- motifs, one per layer
  const mono = px => `500 ${px}px M, ui-monospace, monospace`;
  const motifs = {
    public(w, t, dt) {                            // the ledger: rows of signatures sliding past
      ctx.font = mono(11); ctx.textBaseline = 'middle';
      const s = M.public || (M.public = { rows: Array.from({ length: mobile ? 7 : 9 }, (_, k) => { const seq = Array.from({ length: 6 }, () => sig(44)).join('   ') + '   '; return { y: H * (.08 + k * (.86 / (mobile ? 6 : 8))), v: (k % 2 ? -1 : 1) * (8 + R() * 18), x: -R() * 400, text: seq + seq + seq, sw: ctx.measureText(seq).width }; }) });
      for (const r of s.rows) {               // three copies of one run, wrapped by exactly one run, so it never jumps
        r.x += r.v * dt; if (r.x < -r.sw) r.x += r.sw; if (r.x > 0) r.x -= r.sw;
        ctx.fillStyle = `rgba(${COL[0]},${(.08 * w).toFixed(3)})`; ctx.fillText(r.text, r.x, r.y);
      }
    },
    ghost(w, t, dt) {                             // fresh plates floating up, dashed, joined to nothing
      const s = M.ghost || (M.ghost = { p: Array.from({ length: mobile ? 7 : 12 }, () => ({ x: R() * W, y: R() * H, s: 14 + R() * 34, v: 6 + R() * 12, ph: R() * 6 })) });
      ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
      for (const p of s.p) {
        p.y -= p.v * dt; if (p.y < -60) { p.y = H + 60; p.x = R() * W; }
        const a = .3 * w * clamp(Math.min(p.y / (H * .2), (H - p.y) / (H * .2))), h = p.s * .58, bob = Math.sin(t * .001 + p.ph) * 4;
        ctx.strokeStyle = `rgba(${COL[0]},${a.toFixed(3)})`; ctx.beginPath(); ctx.moveTo(p.x - p.s, p.y + bob); ctx.lineTo(p.x, p.y - h + bob); ctx.lineTo(p.x + p.s, p.y + bob); ctx.lineTo(p.x, p.y + h + bob); ctx.closePath(); ctx.stroke();
      }
      ctx.setLineDash([]);
    },
    hop(w, t, dt) {                               // routes: a bead crosses, the middle of every path is cut
      const s = M.hop || (M.hop = { a: [] });
      while (s.a.length < (mobile ? 3 : 5)) s.a.push({ x0: R() * W * .3, y0: H * (.15 + R() * .7), x1: W * (.7 + R() * .3), y1: H * (.15 + R() * .7), lift: H * (.1 + R() * .25), u: 0, v: .12 + R() * .12, n: 0 });
      ctx.lineWidth = 1;
      s.a = s.a.filter(a => a.n < 3);
      for (const a of s.a) {
        a.u += a.v * dt; if (a.u > 1) { a.u = 0; a.n++; }
        const pt = u => { const cx = (a.x0 + a.x1) / 2, cy = Math.min(a.y0, a.y1) - a.lift, q = 1 - u; return [q * q * a.x0 + 2 * q * u * cx + u * u * a.x1, q * q * a.y0 + 2 * q * u * cy + u * u * a.y1]; };
        ctx.setLineDash([2, 6]); ctx.strokeStyle = `rgba(${COL[0]},${(.14 * w).toFixed(3)})`;
        for (const [u0, u1] of [[0, .45], [.55, 1]]) { ctx.beginPath(); for (let k = 0; k <= 24; k++) { const p = pt(u0 + (u1 - u0) * k / 24); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
        ctx.setLineDash([]);
        const m = pt(.5), z = 4; ctx.strokeStyle = `rgba(${COL[2]},${(.45 * w).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(m[0] - z, m[1] - z); ctx.lineTo(m[0] + z, m[1] + z); ctx.moveTo(m[0] + z, m[1] - z); ctx.lineTo(m[0] - z, m[1] + z); ctx.stroke();
        if (a.u < .45 || a.u > .55) { const b = pt(a.u); ctx.fillStyle = `rgba(${COL[1]},${(.8 * w).toFixed(3)})`; ctx.fillRect(b[0] - 2, b[1] - 2, 4, 4); }
      }
    },
    shields(w, t) {                               // rings of 16, turning; one member flares and moves on
      const s = M.shields || (M.shields = { r: Array.from({ length: mobile ? 2 : 3 }, (_, k) => ({ cx: W * (mobile ? .5 : [.2, .5, .82][k]), cy: H * [.28, .74, .4][k], rx: Math.min(W, H) * (.2 + R() * .16), sp: (k % 2 ? -1 : 1) * (.00008 + R() * .0001), real: (R() * 16) | 0, at: 0 })) });
      ctx.lineWidth = 1;
      for (const r of s.r) {
        if (t - r.at > 2800) { r.at = t; r.real = (R() * 16) | 0; }
        const ry = r.rx * .34;
        ctx.strokeStyle = `rgba(${COL[2]},${(.08 * w).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(r.cx, r.cy, r.rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 16; k++) {
          const th = t * r.sp + k / 16 * Math.PI * 2, x = r.cx + Math.cos(th) * r.rx, y = r.cy + Math.sin(th) * ry, real = k === r.real;
          ctx.fillStyle = real ? `rgba(${COL[2]},${(.75 * w).toFixed(3)})` : `rgba(${COL[0]},${(.28 * w).toFixed(3)})`; const z = real ? 5 : 3; ctx.fillRect(x - z / 2, y - z / 2, z, z);
        }
      }
    },
    launch(w, t, dt) {                            // embers rising from the floor
      const s = M.launch || (M.launch = { e: Array.from({ length: mobile ? 44 : 90 }, () => ({ x: R() * W, y: H + R() * H, v: 22 + R() * 60, ph: R() * 6, c: R() < .55 ? 1 : R() < .5 ? 2 : 0, s: R() < .25 ? 3 : 2 })) });
      for (const e of s.e) {
        e.y -= e.v * dt; if (e.y < -10) { e.y = H + 10; e.x = R() * W; }
        const a = .7 * w * clamp((e.y / H) * 1.4) * (.6 + .4 * Math.sin(t * .006 + e.ph));
        ctx.fillStyle = `rgba(${COL[e.c]},${a.toFixed(3)})`; ctx.fillRect(e.x + Math.sin(t * .0015 + e.ph) * 6, e.y, e.s, e.s);
      }
    },
    trade(w, t, dt) {                             // a strip of candles drifting left (shapes only, no prices)
      const s = M.trade || (M.trade = { c: [], x: 0, p: .5 });
      const cw = mobile ? 9 : 12, gap = mobile ? 6 : 8, need = Math.ceil(W / (cw + gap)) + 3;
      while (s.c.length < need) { const o = s.p, c = clamp(o + (R() - .5) * .09, .15, .85); s.c.push({ o, c, h: Math.max(o, c) + R() * .03, l: Math.min(o, c) - R() * .03 }); s.p = c; }
      s.x -= 12 * dt; if (s.x < -(cw + gap)) { s.x += cw + gap; s.c.shift(); }
      const top = H * .58, span = H * .32;
      s.c.forEach((k, i) => {
        const x = s.x + i * (cw + gap), y = v => top + (1 - v) * span, up = k.c >= k.o, col = up ? COL[0] : COL[2], a = (up ? .1 : .16) * w;
        ctx.strokeStyle = `rgba(${col},${a.toFixed(3)})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + cw / 2, y(k.h)); ctx.lineTo(x + cw / 2, y(k.l)); ctx.stroke();
        ctx.strokeRect(x, Math.min(y(k.o), y(k.c)), cw, Math.max(1, Math.abs(y(k.o) - y(k.c))));
      });
    },
    earn(w, t) {                                  // small systems in orbit
      const s = M.earn || (M.earn = { o: Array.from({ length: mobile ? 3 : 5 }, () => ({ cx: R() * W, cy: H * (.15 + R() * .7), r: 30 + R() * 70, n: 2 + ((R() * 3) | 0), sp: (.0004 + R() * .0006) * (R() < .5 ? -1 : 1), ph: R() * 6 })) });
      ctx.lineWidth = 1;
      for (const o of s.o) {
        ctx.strokeStyle = `rgba(${COL[0]},${(.06 * w).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(o.cx, o.cy, o.r, o.r * .4, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(${COL[1]},${(.5 * w).toFixed(3)})`; ctx.fillRect(o.cx - 1.5, o.cy - 1.5, 3, 3);
        for (let k = 0; k < o.n; k++) { const th = t * o.sp + o.ph + k / o.n * Math.PI * 2; for (let j = 0; j < 6; j++) { const tj = th - j * .07; ctx.fillStyle = `rgba(${COL[k % 2 ? 2 : 0]},${(.45 * w * (1 - j / 6)).toFixed(3)})`; ctx.fillRect(o.cx + Math.cos(tj) * o.r - 1.5, o.cy + Math.sin(tj) * o.r * .4 - 1.5, 3, 3); } }
      }
    },
    receive(w, t) {                               // a code-like grid that keeps re-drawing itself, with a scan
      const s = M.receive || (M.receive = { cells: new Map(), at: 0 });
      const cell = mobile ? 12 : 14, x0 = mobile ? 0 : colR + 20, cols = Math.floor((W - x0) / cell), rows = Math.floor(H / cell);
      if (t - s.at > 110) { s.at = t; for (let k = 0; k < 40; k++) { const key = ((R() * cols) | 0) * 4096 + ((R() * rows) | 0); if (s.cells.has(key)) s.cells.delete(key); else s.cells.set(key, t); } while (s.cells.size > 420) s.cells.delete(s.cells.keys().next().value); }
      ctx.fillStyle = `rgba(${COL[0]},${(.06 * w).toFixed(3)})`; ctx.beginPath();
      for (const key of s.cells.keys()) ctx.rect(x0 + ((key / 4096) | 0) * cell + 1, (key % 4096) * cell + 1, cell - 2, cell - 2);
      ctx.fill();
      const sy = (t * .12) % (H + 40) - 20; ctx.fillStyle = `rgba(${COL[2]},${(.35 * w).toFixed(3)})`; ctx.fillRect(x0, sy, W - x0, 1);
    },
    token(w, t) {                                 // pulses leaving the stack, every 1.6 seconds
      const cx = mobile ? W * .5 : W * .77, cy = H * (mobile ? .42 : .5), maxR = Math.hypot(W, H) * .6;
      ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        const u = ((t / 1600) + k / 4) % 1, r = 40 + u * maxR, a = (1 - u) ** 1.6 * .22 * w;
        ctx.strokeStyle = `rgba(${COL[k % 2 ? 2 : 1]},${a.toFixed(3)})`; ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .42, 0, 0, Math.PI * 2); ctx.stroke();
      }
    },
    limits(w, t, dt) {                            // what leaks: slices flicker out of place, specks run to the edges
      const s = M.limits || (M.limits = { bars: [], leaks: [] });
      if (R() < .25) s.bars.push({ y: R() * H, h: 1 + R() * 4, x: R() * W * .7, w: 40 + R() * 260, life: .12 + R() * .3, t: 0 });
      if (s.leaks.length < (mobile ? 18 : 34) && R() < .5) { const th = R() * Math.PI * 2; s.leaks.push({ x: W * (mobile ? .5 : .77), y: H * .5, vx: Math.cos(th) * (40 + R() * 90), vy: Math.sin(th) * (30 + R() * 60), t: 0, life: 3 + R() * 3 }); }
      s.bars = s.bars.filter(b => (b.t += dt) < b.life); s.leaks = s.leaks.filter(l => (l.t += dt) < l.life);
      for (const b of s.bars) { ctx.fillStyle = `rgba(${COL[R() < .3 ? 2 : 0]},${(.12 * w * (1 - b.t / b.life)).toFixed(3)})`; ctx.fillRect(b.x + Math.sin(t * .05) * 6, b.y, b.w, b.h); }
      for (const l of s.leaks) { l.x += l.vx * dt; l.y += l.vy * dt; ctx.fillStyle = `rgba(${COL[0]},${(.5 * w * (1 - l.t / l.life)).toFixed(3)})`; ctx.fillRect(l.x, l.y, 2, 2); }
    },
    words(w, t, dt) {                             // the vocabulary, falling slowly
      const s = M.words || (M.words = { f: Array.from({ length: mobile ? 7 : 12 }, () => ({ x: R() * W, y: R() * H, v: 10 + R() * 16, s: 18 + R() * 30, text: WORDS[(R() * WORDS.length) | 0], c: R() < .4 ? 1 : 0 })) });
      ctx.textBaseline = 'middle';
      for (const f of s.f) {
        f.y += f.v * dt; if (f.y > H + 40) { f.y = -40; f.x = R() * W * .9; f.text = WORDS[(R() * WORDS.length) | 0]; }
        ctx.font = `italic 400 ${f.s.toFixed(0)}px S, Georgia, serif`;
        ctx.fillStyle = `rgba(${COL[f.c]},${(.07 * w * clamp(Math.min((f.y + 40) / 160, (H + 40 - f.y) / 160))).toFixed(3)})`; ctx.fillText(f.text, f.x, f.y);
      }
    },
  };
  function weights() {                            // the two motifs either side of the scroll position
    const out = {}; if (!ORDER.length) return out;
    const i = clamp(Math.floor(posS), 0, ORDER.length - 1), j = Math.min(ORDER.length - 1, i + 1), f = ease(clamp(posS - i));
    out[ORDER[i]] = (out[ORDER[i]] || 0) + 1 - f; out[ORDER[j]] = (out[ORDER[j]] || 0) + f;
    return out;
  }
  function frame(now) {
    raf = 0; if (!visible) return;
    if (now - last < 40 && !reduced) { raf = requestAnimationFrame(frame); return; }
    const dtms = Math.min(80, now - last), dt = dtms / 1000; last = now;
    posS += (pos - posS) * Math.min(1, dt * 3);
    ctx.clearRect(0, 0, W, H);
    // dust
    for (const d of dust) {
      d.y -= d.v * dtms * .02; d.x += Math.sin(now * .0003 + d.ph) * .05;
      if (d.y < -4) { d.y = H + 4; d.x = R() * W; }
      const a = d.a * (.7 + .3 * Math.sin(now * .001 + d.ph * 3));
      ctx.fillStyle = `rgba(${COL[d.c]},${a.toFixed(3)})`; ctx.fillRect(d.x, d.y, d.s, d.s);
    }
    // ledger trails and churn
    ctx.font = mono(mobile ? 11 : 12); ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    for (let k = 0; k < trails.length; k++) {
      const tr = trails[k];
      if (tr.idle) { if (R() < .004) { trails[k] = newTrail(tr.x, false); trails[k].idle = false; } continue; }
      tr.y += tr.v * dt; tr.t += dt;
      if (tr.t > .09) { tr.t = 0; tr.ch.unshift(glyph()); tr.ch.length = tr.len; }
      const dim = (inCol(tr.x) ? .3 : 1) * (mobile ? .55 : 1);
      for (let i = 0; i < tr.len; i++) {
        const y = tr.y - i * 15; if (y < -16 || y > H) continue;
        const a = (i === 0 ? .42 : .2 * (1 - i / tr.len)) * dim;
        ctx.fillStyle = `rgba(${COL[i === 0 ? tr.c : 0]},${a.toFixed(3)})`; ctx.fillText(tr.ch[i], tr.x, y);
      }
      if (tr.y - tr.len * 15 > H) { trails[k] = newTrail(tr.x, false); }
    }
    if (sparks.length < (mobile ? 14 : 30) && R() < .5) sparks.push({ x: R() * W, y: R() * H, life: .4 + R() * 1.4, t: 0, ch: glyph(), c: R() < .25 ? 1 : R() < .15 ? 2 : 0 });
    sparks = sparks.filter(s => (s.t += dt) < s.life);
    for (const s of sparks) {
      if (R() < .3) s.ch = glyph();
      const a = Math.sin(Math.PI * s.t / s.life) * .38 * (inCol(s.x) ? .35 : 1);
      ctx.fillStyle = `rgba(${COL[s.c]},${a.toFixed(3)})`; ctx.fillText(s.ch, s.x, s.y);
    }
    ctx.textAlign = 'start';
    // the motif for this layer (and the next one, while crossing)
    const ws = weights();
    for (const k in ws) if (ws[k] > .02 && motifs[k]) motifs[k](ws[k] * (mobile ? .7 : 1), now, dt);
    // public traces
    if (now > nextTrace) { trace(now); nextTrace = now + 1600 + R() * 2200; }
    traces = traces.filter(t => now - t.t0 < t.life);
    ctx.lineWidth = 1;
    for (const t of traces) {
      const u = (now - t.t0) / t.life, draw = Math.min(1, u * 3), fade = u < .7 ? 1 : 1 - (u - .7) / .3, k = t.soft ? .45 : 1;
      const seg = (t.pts.length - 1) * draw;
      ctx.strokeStyle = `rgba(242,237,230,${(.16 * fade * k).toFixed(3)})`; ctx.beginPath();
      for (let i = 0; i <= Math.floor(seg) && i < t.pts.length; i++) (i ? ctx.lineTo(t.pts[i][0], t.pts[i][1]) : ctx.moveTo(t.pts[i][0], t.pts[i][1]));
      const i0 = Math.floor(seg), f = seg - i0;
      if (i0 < t.pts.length - 1) { const a = t.pts[i0], b = t.pts[i0 + 1]; ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); }
      ctx.stroke();
      for (let i = 0; i <= Math.min(t.pts.length - 1, Math.floor(seg)); i++) {
        ctx.fillStyle = `rgba(242,237,230,${(.42 * fade * k).toFixed(3)})`; ctx.beginPath(); ctx.arc(t.pts[i][0], t.pts[i][1], 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible) { last = performance.now() - 50; raf = requestAnimationFrame(frame); } };
  addEventListener('resize', () => { size(); kick(); });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  size(); kick();
  return { set(p) { pos = p; if (reduced) { posS = p; kick(); } } };
}

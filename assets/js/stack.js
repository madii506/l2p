// The pinned layer stack: three plates drawn from dust in 3D (a slow yaw, mouse parallax), the top one the privacy
// layer in Zcash yellow mixing into Monero orange with a keyhole cut through it. Each page layer sets a state:
// how far the plates separate, which one lights up, and which flows run (a public trail in, a bead through the hop,
// dust leaving, a coin rising, orbits). States are blended as you scroll.
const ZEC = [244, 183, 40], XMR = [242, 104, 34], WHITE = [244, 238, 228], BG = '11,10,9';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => t * t * (3 - 2 * t);
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// states per page section, by id: how far the plates separate, which one lights up, which scenes run
const Z = { sep: 0, g: [.5, .5, 1], trail: 0, bead: 0, exit: 0, coin: 0, orbit: 0, ghost: 0, leak: 0, yaw: 0, graph: 0, link: 0, ring: 0, tags: 0, pay: 0 };
const S = {
  H: { ...Z, sep: .05, g: [.55, .55, 1], trail: .9, exit: .9, orbit: .25 },
  public: { ...Z, sep: .15, g: [1, .35, .5], trail: 1, exit: .2, yaw: -6, graph: 1 },
  ghost: { ...Z, sep: .55, g: [.4, 1, .55], trail: .15, exit: .1, ghost: 1, yaw: 4, graph: .25 },
  hop: { ...Z, sep: 1, g: [.6, .8, 1], trail: .3, bead: 1, exit: .8, ghost: .8, yaw: 10, link: 1 },
  shields: { ...Z, sep: .7, g: [.35, .5, 1], bead: .35, exit: .5, orbit: .35, yaw: -4, ring: 1 },
  launch: { ...Z, sep: .35, g: [.4, .5, 1], exit: .3, coin: 1, ghost: .5, yaw: 6 },
  trade: { ...Z, sep: .3, g: [.45, .6, .9], bead: .2, exit: .7, orbit: .2, ghost: .6, yaw: -8, link: .35 },
  earn: { ...Z, sep: .25, g: [.5, .5, 1], exit: .25, orbit: 1, yaw: 2, tags: 1 },
  receive: { ...Z, sep: .3, g: [.45, .55, 1], exit: .3, ghost: 1, yaw: -6, pay: 1 },
  token: { ...Z, sep: .05, g: [.6, .6, 1], exit: .5, coin: .5, orbit: .6, tags: .6 },
  limits: { ...Z, sep: .4, g: [.5, .5, .7], trail: .35, exit: .2, leak: 1, yaw: -10, graph: .3 },
  words: { ...Z, sep: .1, g: [.5, .5, .9], exit: .35, orbit: .35 },
  E: { ...Z, sep: 0, g: [.6, .6, 1], trail: .4, exit: 1, orbit: .6 },
};
// one line under the stack per section, saying what the picture is
const CAP = {
  H: 'three layers · the top one is private', public: 'the public graph · every link is readable', ghost: 'a ghost · no line to anything',
  hop: 'the hop · a stranger pays the ghost', shields: 'a ring of 16 · any one could be the spend', launch: 'a coin from a wallet with no past',
  trade: 'every trade signed by a ghost', earn: 'stocks · pre-ipo · yield', receive: 'a payer pays a ghost · not you',
  token: 'fees in · basket out · to holders', limits: 'what still leaks: timing, amounts, ip', words: 'the vocabulary', E: 'go down a layer',
};
let ORDER = ['H', 'public', 'ghost', 'hop', 'shields', 'launch', 'trade', 'earn', 'receive', 'token', 'limits', 'words', 'E'];
function blend(pos) {             // pos 0..ORDER.length-1, fractional
  const i = clamp(Math.floor(pos), 0, ORDER.length - 1), j = Math.min(ORDER.length - 1, i + 1), t = ease(clamp(pos - i));
  const a = S[ORDER[i]] || S.words, b = S[ORDER[j]] || S.words, o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, n) => lerp(v, b[k][n], t)) : lerp(a[k], b[k], t);
  return o;
}

// keyhole outline in the top face's own (x, z) plane, centred near the middle, slot pointing toward the viewer
function keyholePoly() {
  const pts = [], r = .105, hx = -.05, hz = -.05, ang0 = Math.PI / 4;
  for (let i = 0; i <= 40; i++) { const a = ang0 + .5 + i / 40 * (Math.PI * 2 - 1); pts.push([hx + r * Math.cos(a), hz + r * Math.sin(a)]); }
  const ux = Math.cos(ang0), uz = Math.sin(ang0), px = -uz, pz = ux, tip = .29, w0 = .05, w1 = .082;
  pts.push([hx + ux * r * .5 - px * w0, hz + uz * r * .5 - pz * w0], [hx + ux * tip - px * w1, hz + uz * tip - pz * w1], [hx + ux * tip + px * w1, hz + uz * tip + pz * w1], [hx + ux * r * .5 + px * w0, hz + uz * r * .5 + pz * w0]);
  return pts;
}
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
const KH = keyholePoly();

export function startStack(cv, { reduced = false, order = null } = {}) {
  if (order) ORDER = order;
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, L = 0, cx = 0, cy = 0, mobile = false;
  const T = .15, G = .12, LIFT = .05;
  let plates = [], parts = [], last = 0, raf = 0, visible = true, pos = 0, posS = 0, mx = .5, my = .5, mxs = .5, mys = .5, t0 = performance.now();
  let introU = reduced ? 1 : 0, fillK = reduced ? 1 : 0;   // the assemble on load: 0 → 1 over about 2.4 s
  const R = rnd(7);
  function build() {
    const n = mobile ? 2300 : 4600;
    plates = [0, 1, 2].map(i => {
      const pts = [];
      const add = (x, y, z, a, face) => {
        let c = 0;                                              // 0 white, 1 zec, 2 xmr
        if (i === 2) { const f = face === 't' ? clamp((x + z + 1) / 2) : 1; c = R() < clamp((f - .25) * 1.6) ? 2 : 1; }
        const th = R() * Math.PI * 2, ph = Math.acos(2 * R() - 1), rr = 1.3 + R() * 1.6;
        pts.push({ x, y, z, a, c, s: R() < .18 ? 2 : 1, sx: Math.sin(ph) * Math.cos(th) * rr, sy: Math.cos(ph) * rr * .7 + .4, sz: Math.sin(ph) * Math.sin(th) * rr, d: R() * .35 + (face === 'e' ? .12 : 0) });
      };
      for (let k = 0; k < n; k++) {                              // top face, brighter at the back-left
        const x = R() - .5, z = R() - .5;
        if (i === 2 && inPoly(x, z, KH)) continue;
        const light = clamp(1 - ((x + .5) * .45 + (z + .5) * .45));
        if (R() > .35 + .65 * light) continue;
        add(x, 1, z, .35 + .5 * R(), 't');
      }
      for (let k = 0; k < n * .35; k++) add(R() - .5, R(), .5, .25 + .45 * R(), 'l');     // front-left face (+z)
      for (let k = 0; k < n * .2; k++) add(.5, R(), R() - .5, .15 + .35 * R(), 'r');      // front-right face (+x)
      const edge = (a, b, m) => { for (let k = 0; k < m; k++) { const u = R(); add(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), .7 + .3 * R(), 'e'); } };
      const m = mobile ? 90 : 170;
      edge([-.5, 1, -.5], [.5, 1, -.5], m); edge([.5, 1, -.5], [.5, 1, .5], m); edge([.5, 1, .5], [-.5, 1, .5], m); edge([-.5, 1, .5], [-.5, 1, -.5], m);
      edge([-.5, 0, .5], [.5, 0, .5], m); edge([.5, 0, .5], [.5, 0, -.5], m * .8);
      edge([-.5, 0, .5], [-.5, 1, .5], m * .3); edge([.5, 0, .5], [.5, 1, .5], m * .3); edge([.5, 0, -.5], [.5, 1, -.5], m * .3);
      if (i === 2) for (let k = 0; k < KH.length - 1; k++) edge([KH[k][0], 1, KH[k][1]], [KH[k + 1][0], 1, KH[k + 1][1]], 14);
      return pts;
    });
  }
  function size() {
    const r = cv.getBoundingClientRect();
    mobile = innerWidth <= 1080;
    dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.6);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    L = Math.min(W * (mobile ? .5 : .44), H * .42);
    cx = W * (mobile ? .5 : .5); cy = H * (mobile ? .42 : .5);
    build();
  }
  // camera
  let cosY = 1, sinY = 0; const sinE = Math.sin(.6155), cosE = Math.cos(.6155);
  const P = (x, y, z, out) => { const xr = x * cosY - z * sinY, zr = x * sinY + z * cosY; out[0] = cx + xr * L; out[1] = cy + (zr * sinE * 1.05 - y * cosE * 1.0) * L; return out; };
  const tmp = [0, 0];
  function plateY(i, st) { return (i * (T + G) + (i === 2 ? LIFT : 0)) * (1 + st.sep * 1.25) - .55; }
  function silhouette(y0, y1) {
    const c = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], out = [];
    // outline: top back-left, top back-right, right side down, bottom front, left side up
    const pt = (x, y, z) => { const p = P(x, y, z, [0, 0]); return p; };
    out.push(pt(-.5, y1, -.5), pt(.5, y1, -.5), pt(.5, y0, -.5), pt(.5, y0, .5), pt(-.5, y0, .5), pt(-.5, y1, .5));
    return out;
  }
  const polyFill = (pts, style) => { ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = style; ctx.fill(); };
  function drawPlate(i, st, tm) {
    const y0 = plateY(i, st), y1 = y0 + T;
    if (fillK > .01) polyFill(silhouette(y0, y1), `rgba(${BG},${(.94 * fillK).toFixed(3)})`);
    const glow = st.g[i], pts = plates[i];
    const buckets = new Map();
    for (const p of pts) {
      let y = p.y === 1 ? y1 : y0 + p.y * T, x = p.x, z = p.z, k = 1;
      if (introU < 1) {             // the assemble: every speck flies in from a scattered cloud
        const q = clamp((introU - p.d) / .65); k = 1 - (1 - q) ** 3;
        x = lerp(p.sx, x, k); y = lerp(p.sy + y0 * .3, y, k); z = lerp(p.sz, z, k);
      }
      P(x, y, z, tmp);
      const tw = .82 + .18 * Math.sin(tm * .002 + p.x * 40 + p.z * 31);
      const a = clamp(p.a * (.35 + .75 * glow) * tw * (.2 + .8 * k));
      const key = p.c * 10 + Math.round(a * 9);
      let arr = buckets.get(key); if (!arr) buckets.set(key, (arr = []));
      arr.push(tmp[0], tmp[1], p.s);
    }
    for (const [key, arr] of buckets) {
      const c = Math.floor(key / 10), a = (key % 10) / 9, col = c === 0 ? WHITE : c === 1 ? ZEC : XMR;
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(2)})`;
      for (let k = 0; k < arr.length; k += 3) ctx.fillRect(arr[k], arr[k + 1], arr[k + 2] * 1.1, arr[k + 2] * 1.1);
    }
    if (i === 2 && fillK > .01) {   // the keyhole: a dark cut
      const kp = KH.map(([x, z]) => P(x, y1, z, [0, 0]));
      polyFill(kp, `rgba(6,5,4,${(.96 * fillK).toFixed(3)})`);
    }
    return { y0, y1 };
  }
  // ---------- flows
  function spawn(kind, st) {
    const top = plateY(2, st) + T;
    if (kind === 'trail') parts.push({ k: 'trail', t: 0, life: 2.6 + R() * 1.5, y: R() * .6 - .2, off: R() * .3 });
    if (kind === 'bead') parts.push({ k: 'bead', t: 0, life: 3.2 });
    if (kind === 'exit') parts.push({ k: 'exit', t: 0, life: 1.6 + R() * 1.6, c: R() < .5 ? ZEC : XMR, dir: R() * .9 - .2, sp: .5 + R() * .7 });
    if (kind === 'coin') parts.push({ k: 'coin', t: 0, life: 3.4, rot: R() * 6 });
    if (kind === 'leak') parts.push({ k: 'leak', t: 0, life: 2 + R() * 2, dx: R() - .5, dz: R() - .5 });
  }
  const acc = { trail: 0, bead: 0, exit: 0, coin: 0, leak: 0 };
  function flows(st, dt, tm, layerY) {
    const rate = { trail: 9 * st.trail, bead: .5 * st.bead, exit: 34 * st.exit, coin: .5 * st.coin, leak: 12 * st.leak };
    for (const k in rate) { acc[k] += rate[k] * dt; while (acc[k] >= 1) { acc[k] -= 1; spawn(k, st); } }
    const keep = [];
    const top = plateY(2, st) + T, bot = plateY(0, st);
    let prev = null;
    ctx.lineWidth = 1;
    for (const p of parts) {
      p.t += dt; const u = p.t / p.life; if (u >= 1) continue; keep.push(p);
      if (p.k === 'trail') {          // public trail: hops from the left edge into the bottom plate, joined by thin lines
        const x = lerp(-1.9, -.48, ease(u)), y = lerp(p.y + .2, bot + .07, ease(u)), z = .5 + p.off;
        P(x, y, z, tmp); const a = Math.sin(Math.PI * u) * .9;
        ctx.fillStyle = `rgba(244,238,228,${a.toFixed(2)})`; ctx.fillRect(tmp[0] - 1.5, tmp[1] - 1.5, 3, 3);
        if (prev && Math.abs(prev[0] - tmp[0]) < L * .5) { ctx.strokeStyle = `rgba(244,238,228,${(a * .25).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(tmp[0], tmp[1]); ctx.stroke(); }
        prev = [tmp[0], tmp[1]];
      } else if (p.k === 'bead') {    // one payment going up through the hop, white turning into the two colours
        const y = lerp(bot - .25, top + .5, ease(u)); P(-.05, y, -.05, tmp);
        const mixT = clamp((y - (plateY(1, st))) / (top - plateY(1, st))), c = [lerp(244, ZEC[0], mixT), lerp(238, lerp(ZEC[1], XMR[1], u), mixT), lerp(228, ZEC[2], mixT)];
        const a = Math.sin(Math.PI * u);
        for (let k = 0; k < 7; k++) { P(-.05, y - k * .03, -.05, tmp); ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(a * (1 - k / 7)).toFixed(2)})`; ctx.fillRect(tmp[0] - 2.5 + k * .2, tmp[1] - 2.5, 5 - k * .5, 5 - k * .5); }
      } else if (p.k === 'exit') {    // dust leaving the privacy layer and dissolving
        const d = ease(u) * 1.5 * p.sp; P(.32 + d * .72, top + .03 + p.dir * d * .35 + Math.sin(u * 6 + p.dir * 9) * .02, -.32 - d * .72 + p.dir * .22, tmp);
        const a = (1 - u) ** 1.4 * .9; ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a.toFixed(2)})`; ctx.fillRect(tmp[0], tmp[1], 2, 2);
      } else if (p.k === 'coin') {    // a coin rising out of the keyhole
        P(-.05, top + .05 + ease(u) * 1.1, -.05, tmp); const r = L * .085, sq = Math.abs(Math.cos(p.rot + u * 5));
        const a = Math.sin(Math.PI * u);
        const rx = r * Math.max(.1, sq);
        const tail = P(-.05, top + .05, -.05, [0, 0]);
        const gr = ctx.createLinearGradient(tmp[0], tmp[1], tail[0], tail[1]); gr.addColorStop(0, `rgba(244,183,40,${(a * .35).toFixed(2)})`); gr.addColorStop(1, 'rgba(244,183,40,0)');
        ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tmp[0], tmp[1] + r * .6); ctx.lineTo(tail[0], tail[1]); ctx.stroke(); ctx.lineWidth = 1;
        ctx.fillStyle = `rgba(150,92,14,${a.toFixed(2)})`; ctx.beginPath(); ctx.ellipse(tmp[0] + rx * .18, tmp[1], rx, r, 0, 0, Math.PI * 2); ctx.fill();   // the edge
        ctx.fillStyle = `rgba(244,183,40,${a.toFixed(2)})`; ctx.beginPath(); ctx.ellipse(tmp[0], tmp[1], rx, r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255,232,170,${(a * .8).toFixed(2)})`; ctx.beginPath(); ctx.ellipse(tmp[0], tmp[1], rx * .72, r * .72, 0, 0, Math.PI * 2); ctx.stroke();
        if (sq > .35) { ctx.fillStyle = `rgba(20,14,6,${(a * .85).toFixed(2)})`; ctx.beginPath(); ctx.arc(tmp[0], tmp[1] - r * .12, r * .16 * sq, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(tmp[0] - r * .07 * sq, tmp[1] - r * .05, r * .14 * sq, r * .36); }   // its keyhole
      } else if (p.k === 'leak') {    // limits: a few white specks escaping, the ways people still get found
        P(-.05 + p.dx * u * 1.3, top + u * .7, -.05 + p.dz * u * 1.3, tmp); ctx.fillStyle = `rgba(244,238,228,${((1 - u) * .8).toFixed(2)})`; ctx.fillRect(tmp[0], tmp[1], 2, 2);
      }
    }
    parts = keep.slice(-900);
  }
  function orbit(st, tm, part) {
    if (st.orbit < .02) return;
    const rings = [[1.02, .34, ZEC, .9], [.95, .3, XMR, -1.1], [1.1, .4, WHITE, .5]];
    for (const [rx, tilt, col, sp] of rings) {
      const head = tm * .0006 * sp, n = 160;
      for (let k = 0; k < n; k++) {
        const th = head - (k / n) * 4.2;
        const x = Math.cos(th) * rx, z = Math.sin(th) * rx, y = plateY(1, st) + .1 + Math.sin(th + tilt * 4) * tilt * .5;
        if ((part === 'back') !== (x * sinY + z * cosY < 0)) continue;
        P(x, y, z, tmp); const a = (1 - k / n) ** 1.6 * st.orbit;
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(2)})`; ctx.fillRect(tmp[0], tmp[1], 2.2, 2.2);
      }
    }
  }
  function floor(st, tm) {
    const y = plateY(0, st) - .28, step = .25;
    for (let gx = -2.5; gx <= 2.51; gx += step) for (let gz = -2.5; gz <= 2.51; gz += step) {
      const r = Math.hypot(gx, gz); if (r > 2.5) continue;
      P(gx, y, gz, tmp); const a = (1 - r / 2.5) ** 1.8 * .35;
      ctx.fillStyle = `rgba(214,204,192,${a.toFixed(2)})`; ctx.fillRect(tmp[0], tmp[1], 1.4, 1.4);
    }
  }
  // ---------- per-layer scenes (screen-relative where they must stay inside the canvas)
  const S2 = (u, w) => [cx + u * L, cy + w * L];
  const GN = [[-.88, .6, 'funder'], [-.96, .02, ''], [-.8, -.55, 'same block'], [-.42, -1.02, ''], [.28, -1.12, 'same amount'], [.84, -.74, ''], [.94, .18, 'counterparty'], [.62, 1.0, ''], [-.22, 1.1, '']];
  const GE = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0], [1, 3], [5, 7]];
  const INTO = [[0, [-.6, .42]], [2, [-.55, -.25]], [6, [.62, .1]], [8, [0, .78]]];
  let graphPts = null;
  function graphLabels(st) {
    if (st.graph < .02 || mobile || !graphPts) return;
    ctx.font = '500 9.5px M, ui-monospace, monospace'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
    for (let k = 0; k < GN.length; k++) { const lab = GN[k][2]; if (!lab) continue; ctx.fillStyle = `rgba(214,204,192,${(.75 * st.graph).toFixed(2)})`; ctx.fillText(lab.toUpperCase(), graphPts[k][0], graphPts[k][1] - 10); }
    ctx.textAlign = 'start'; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  function graph(st, tm) {           // L0: the wallets around yours, every link drawn, one pulse walking the edges
    if (st.graph < .02) return;
    const w = st.graph, pts = GN.map(([u, v]) => S2(u + Math.sin(tm * .0004 + u * 5) * .01, v + Math.cos(tm * .0005 + v * 4) * .01));
    ctx.lineWidth = 1; ctx.strokeStyle = `rgba(244,238,228,${(.2 * w).toFixed(2)})`; ctx.beginPath();
    for (const [a, b] of GE) { ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); }
    ctx.stroke();
    ctx.setLineDash([2, 4]); ctx.strokeStyle = `rgba(244,183,40,${(.45 * w).toFixed(2)})`; ctx.beginPath();
    for (const [a, q] of INTO) { const e = S2(q[0], q[1]); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(e[0], e[1]); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '500 9.5px M, ui-monospace, monospace'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
    for (let k = 0; k < pts.length; k++) {
      const a = (.55 + .45 * Math.sin(tm * .003 + k * 1.7)) * w;
      ctx.fillStyle = `rgba(244,238,228,${a.toFixed(2)})`; ctx.fillRect(pts[k][0] - 2.5, pts[k][1] - 2.5, 5, 5);
    }
    ctx.textAlign = 'start'; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    graphPts = pts;
    const e = GE[Math.floor(tm / 700) % GE.length], u = (tm % 700) / 700, A = pts[e[0]], B = pts[e[1]];
    ctx.fillStyle = `rgba(244,183,40,${(.95 * w).toFixed(2)})`; ctx.fillRect(lerp(A[0], B[0], u) - 2, lerp(A[1], B[1], u) - 2, 4, 4);
  }
  function isoPlate(x, y, s, a, dash) {   // a small flat plate drawn in screen space: top diamond plus two side faces
    const h = s * .58, t = s * .2;
    const top = [[x, y - h], [x + s, y], [x, y + h], [x - s, y]];
    ctx.fillStyle = `rgba(${BG},.9)`; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y - h); ctx.lineTo(x + s, y); ctx.lineTo(x + s, y + t); ctx.lineTo(x, y + h + t); ctx.lineTo(x - s, y + t); ctx.closePath(); ctx.fill();
    if (dash) ctx.setLineDash([3, 4]);
    ctx.strokeStyle = `rgba(244,238,228,${a.toFixed(2)})`; ctx.lineWidth = 1; ctx.beginPath();
    top.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = `rgba(244,238,228,${(a * .45).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s, y + t); ctx.lineTo(x, y + h + t); ctx.lineTo(x + s, y + t); ctx.lineTo(x + s, y); ctx.moveTo(x, y + h); ctx.lineTo(x, y + h + t); ctx.stroke();
    ctx.setLineDash([]);
  }
  const GHOST = [.66, -1.0];
  function ghostPlate(st, tm) {     // a fresh plate floating free above the stack, with no line to anything
    if (st.ghost < .02) return;
    const [x, y] = S2(GHOST[0], GHOST[1] + Math.sin(tm * .0012) * .03);
    isoPlate(x, y, L * .2, .8 * st.ghost, true);
    if (!mobile && st.ghost > .5) {
      ctx.font = '500 9.5px M, ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
      ctx.fillStyle = `rgba(214,204,192,${(.7 * (st.ghost - .5) * 2).toFixed(2)})`; ctx.fillText(st.pay > .5 ? 'GHOST · PAID' : 'GHOST · 0 TX', x, y - L * .2);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'start';
    }
  }
  function link(st, tm) {            // L2: your wallet pays into the hop, the ghost is paid from the top, no line joins them
    if (st.link < .02) return;
    const w = st.link, me = S2(-.92, .34), inA = S2(-.64, .3), top = P(-.05, plateY(2, st) + T + .02, -.05, [0, 0]), gh = S2(GHOST[0], GHOST[1] + .14);
    ctx.setLineDash([2, 5]); ctx.lineWidth = 1; ctx.strokeStyle = `rgba(244,238,228,${(.55 * w).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(me[0], me[1]); ctx.lineTo(inA[0], inA[1]); ctx.moveTo(top[0], top[1]); ctx.lineTo(gh[0], gh[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = `rgba(244,238,228,${(.9 * w).toFixed(2)})`; ctx.fillRect(me[0] - 3, me[1] - 3, 6, 6);
    if (!mobile) {
      ctx.font = '500 9.5px M, ui-monospace, monospace'; ctx.textBaseline = 'middle'; if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
      ctx.fillStyle = `rgba(214,204,192,${(.75 * w).toFixed(2)})`; ctx.textAlign = 'center'; ctx.fillText('YOU', me[0], me[1] + 16);
      ctx.fillText('PAY A ONE-TIME ADDRESS', (me[0] + inA[0]) / 2 + 20, me[1] - 18); ctx.textAlign = 'start';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }
  }
  function pay(st, tm) {             // receive: a payer pays the ghost, then the ghost exits into the shielded pool
    if (st.pay < .02) return;
    const w = st.pay, payer = S2(-.9, -.78), gh = S2(GHOST[0], GHOST[1]), hole = P(-.05, plateY(2, st) + T + .02, -.05, [0, 0]);
    ctx.setLineDash([2, 5]); ctx.lineWidth = 1; ctx.strokeStyle = `rgba(244,238,228,${(.5 * w).toFixed(2)})`;
    ctx.beginPath(); ctx.moveTo(payer[0], payer[1]); ctx.lineTo(gh[0] - L * .2, gh[1]); ctx.stroke();
    ctx.strokeStyle = `rgba(244,183,40,${(.55 * w).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(gh[0], gh[1] + L * .14); ctx.lineTo(hole[0], hole[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = `rgba(244,238,228,${(.9 * w).toFixed(2)})`; ctx.fillRect(payer[0] - 3, payer[1] - 3, 6, 6);
    const u = (tm % 2600) / 2600, a = ease(clamp(u / .5)), b2 = ease(clamp((u - .5) / .5));
    if (u < .5) { const x = lerp(payer[0], gh[0] - L * .2, a), y = lerp(payer[1], gh[1], a); ctx.fillStyle = `rgba(244,238,228,${w.toFixed(2)})`; ctx.fillRect(x - 2.5, y - 2.5, 5, 5); }
    else { const x = lerp(gh[0], hole[0], b2), y = lerp(gh[1] + L * .14, hole[1], b2); ctx.fillStyle = `rgba(244,183,40,${w.toFixed(2)})`; ctx.fillRect(x - 2.5, y - 2.5, 5, 5); }
    if (!mobile) {
      ctx.font = '500 9.5px M, ui-monospace, monospace'; ctx.textBaseline = 'middle'; if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
      ctx.fillStyle = `rgba(214,204,192,${(.75 * w).toFixed(2)})`; ctx.textAlign = 'center';
      ctx.fillText('PAYER', payer[0], payer[1] + 16); ctx.fillText('EXIT TO ZCASH', (gh[0] + hole[0]) / 2 + L * .16, (gh[1] + hole[1]) / 2 + L * .02);
      ctx.textAlign = 'start'; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }
  }
  let ringReal = 3, ringAt = 0;
  function ring(st, tm, part) {      // L3: Monero's 16 ring members over the plate, one of them the real spend, reshuffled
    if (st.ring < .02) return;
    if (tm - ringAt > 2600) { ringAt = tm; ringReal = Math.floor(R() * 16); }
    const w = st.ring, y = plateY(2, st) + T + .4, r = .5, spin = tm * .00018;
    ctx.lineWidth = 1; ctx.strokeStyle = `rgba(244,238,228,${(.14 * w).toFixed(2)})`; ctx.beginPath();
    for (let k = 0; k <= 64; k++) {
      const th = k / 64 * Math.PI * 2, x = Math.cos(th) * r, z = Math.sin(th) * r;
      if ((part === 'back') !== (x * sinY + z * cosY < 0)) { ctx.moveTo(...P(x, y, z, [0, 0])); continue; }
      const q = P(x, y, z, [0, 0]); ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();
    for (let k = 0; k < 16; k++) {
      const th = spin + k / 16 * Math.PI * 2, x = Math.cos(th) * r, z = Math.sin(th) * r;
      if ((part === 'back') !== (x * sinY + z * cosY < 0)) continue;
      P(x, y, z, tmp);
      const real = k === ringReal, fl = real ? clamp(1 - (tm - ringAt) / 1200) : 0;
      if (real) { ctx.strokeStyle = `rgba(242,104,34,${(w * .6 * fl).toFixed(2)})`; ctx.beginPath(); ctx.arc(tmp[0], tmp[1], 6 + 10 * (1 - fl), 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = real ? `rgba(242,104,34,${w.toFixed(2)})` : `rgba(244,238,228,${(.7 * w).toFixed(2)})`;
      const sz = real ? 6 : 4; ctx.fillRect(tmp[0] - sz / 2, tmp[1] - sz / 2, sz, sz);
    }
    if (part === 'front') {          // and a Zcash note sinking into the keyhole, where it is no longer visible
      const u = (tm % 3200) / 3200, top = plateY(2, st) + T;
      P(-.05, top + .55 * (1 - ease(u)), -.05, tmp); const a = w * Math.sin(Math.PI * Math.min(1, u * 1.15));
      const s2 = L * .045; ctx.fillStyle = `rgba(244,183,40,${(a * .95).toFixed(2)})`;
      ctx.beginPath(); ctx.moveTo(tmp[0], tmp[1] - s2 * .55); ctx.lineTo(tmp[0] + s2, tmp[1]); ctx.lineTo(tmp[0], tmp[1] + s2 * .55); ctx.lineTo(tmp[0] - s2, tmp[1]); ctx.closePath(); ctx.fill();
      if (!mobile) {
        const e = P(r, y, 0, [0, 0]), n = P(-.05, top + .3, -.05, [0, 0]);
        ctx.font = '500 9.5px M, ui-monospace, monospace'; ctx.textBaseline = 'middle'; if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
        ctx.fillStyle = `rgba(214,204,192,${(.75 * w).toFixed(2)})`;
        ctx.textAlign = 'left'; ctx.fillText('1 REAL · 15 DECOYS', Math.max(e[0], cx + L * .52) + 12, e[1]);
        ctx.textAlign = 'right'; ctx.fillText('SHIELDED NOTE', n[0] - L * .12, n[1] - L * .3);
        ctx.textAlign = 'start'; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      }
    }
  }
  const TAGS = [['SPYx', ZEC, 1.02, .34, .9], ['OPENAI', XMR, .95, .3, -1.1], ['USDY', WHITE, 1.1, .4, .5]];
  function tags(st, tm) {            // L6: the three orbit heads carry what they are
    if (st.tags < .02) return;
    ctx.font = '600 10.5px M, ui-monospace, monospace'; ctx.textBaseline = 'middle';
    for (const [name, col, rx, tilt, sp] of TAGS) {
      const th = tm * .0006 * sp, x = Math.cos(th) * rx, z = Math.sin(th) * rx, y = plateY(1, st) + .1 + Math.sin(th + tilt * 4) * tilt * .5;
      P(x, y, z, tmp); const a = st.tags;
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(2)})`; ctx.fillRect(tmp[0] - 3, tmp[1] - 3, 6, 6);
      const flip = tmp[0] > cx + L * .5; ctx.textAlign = flip ? 'right' : 'left';
      ctx.fillStyle = `rgba(244,238,228,${(a * .85).toFixed(2)})`; ctx.fillText(name, tmp[0] + (flip ? -9 : 9), tmp[1]);
      ctx.textAlign = 'start';
    }
  }
  function caption(posS) {
    if (mobile) return;
    const k = Math.round(posS), a = clamp(1 - Math.abs(posS - k) * 2.4); if (a < .02) return;
    const text = CAP[ORDER[clamp(k, 0, ORDER.length - 1)]]; if (!text) return;
    ctx.font = '500 10.5px M, ui-monospace, monospace'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
    ctx.fillStyle = `rgba(214,204,192,${(.62 * a).toFixed(2)})`; ctx.fillText(text.toUpperCase(), cx, Math.min(H - 26, cy + L * 1.18));
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.textAlign = 'start';
  }
  function frame(now) {
    raf = 0;
    if (!visible) return;
    if (now - last < 24 && !reduced) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    posS += (pos - posS) * Math.min(1, dt * 4.5);
    mxs += (mx - mxs) * Math.min(1, dt * 3); mys += (my - mys) * Math.min(1, dt * 3);
    const st = blend(posS), tm = now - t0;
    if (introU < 1) { introU = clamp((tm - 120) / 2400); fillK = clamp((introU - .55) / .4); }
    const spin = (1 - ease(introU)) * 70;
    const yaw = (45 + st.yaw + spin + Math.sin(tm * .00022) * 7 + (mxs - .5) * 14) * Math.PI / 180;
    cosY = Math.cos(yaw); sinY = Math.sin(yaw);
    ctx.clearRect(0, 0, W, H);
    const xk = clamp((introU - .75) / .25);   // everything around the stack fades in once it has assembled
    ctx.globalAlpha = xk; floor(st, tm); graph(st, tm); orbit(st, tm, 'back'); ring(st, tm, 'back'); ghostPlate(st, tm); ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) drawPlate(i, st, tm);
    ctx.globalAlpha = xk;
    link(st, tm); pay(st, tm); graphLabels(st);
    orbit(st, tm, 'front'); ring(st, tm, 'front'); tags(st, tm);
    if (xk > .02) flows(st, dt, tm);
    caption(posS);
    ctx.globalAlpha = 1;
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  addEventListener('resize', () => { size(); kick(); });
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }, { passive: true });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  size(); kick();
  return {
    set(p) { pos = clamp(p, 0, ORDER.length - 1); if (reduced) { posS = pos; kick(); } },
    pulse() { for (let k = 0; k < 40; k++) spawn('exit', blend(posS)); },
    coin() { spawn('coin', blend(posS)); },
  };
}

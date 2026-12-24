// The trace, drawn: the traced wallet in the middle, its funding trail running in from the left, and the wallets it
// moved SOL with fanned out on the right. Nodes appear in order, edges draw themselves, then pulses run along them
// in the direction the SOL went. Tap a wallet to trace it.
const ZEC = '244,183,40', XMR = '242,104,34', INK = '242,237,230';
const short = a => a.slice(0, 4) + '…' + a.slice(-4);
const ease = t => 1 - (1 - t) ** 3;
export function drawTrace(cv, t, me, { onPick, reduced = false } = {}) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, raf = 0, alive = true, hover = -1, t0 = 0, last = 0, onScreen = false;   // the drawing starts the first time it is on screen
  const nodes = [], edges = [];
  function layout() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(280, r.width); H = Math.max(200, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nodes.length = 0; edges.length = 0;
    const narrow = W < 460, cx = W * (t.trail.length ? (narrow ? .58 : .56) : .4), cy = H * .5;
    nodes.push({ a: me, x: cx, y: cy, r: 9, kind: 'me', at: 0 });
    const n = Math.max(1, t.trail.length), span = cx - (narrow ? 26 : 40);
    t.trail.forEach((h, k) => {
      const x = cx - span * (k + 1) / n, y = cy + (k % 2 ? -1 : 1) * H * (narrow ? .14 : .17);
      nodes.push({ a: h.from, x, y, r: 6.5, kind: 'fund', at: .15 + k * .14 });
      edges.push({ from: nodes.length - 1, to: k === 0 ? 0 : nodes.length - 2, kind: 'fund', w: 1.6, label: `${(h.lamports / 1e9).toLocaleString('en-US', { maximumFractionDigits: 3 })} SOL`, at: .2 + k * .14 });
    });
    const peers = t.peers.slice(0, narrow ? 6 : 8), maxN = Math.max(1, ...peers.map(p => p.n));
    const R = Math.min(W - cx - 30, H * .4) * (narrow ? .95 : 1), a0 = -1.25, a1 = 1.25;
    peers.forEach((p, k) => {
      const th = peers.length > 1 ? a0 + (a1 - a0) * k / (peers.length - 1) : 0;
      const x = cx + Math.cos(th) * R, y = cy + Math.sin(th) * R * 1.05;
      nodes.push({ a: p.addr, x, y, r: 3.5 + 4 * p.n / maxN, kind: 'peer', at: .55 + k * .05, p });
      const net = (p.in || 0) - (p.out || 0);
      edges.push({ from: net > 0 ? nodes.length - 1 : 0, to: net > 0 ? 0 : nodes.length - 1, kind: 'peer', w: .6 + 2 * p.n / maxN, at: .6 + k * .05 });
    });
  }
  function frame(now) {
    raf = 0; if (!alive) return;
    if (!onScreen || document.hidden) return;
    if (now - last < 30 && !reduced) { raf = requestAnimationFrame(frame); return; }
    last = now; if (!t0) t0 = now;
    const u = reduced ? 9 : (now - t0) / 1000;      // seconds since the draw began
    ctx.clearRect(0, 0, W, H);
    // faint grid of dots, the ledger everyone can read
    ctx.fillStyle = `rgba(${INK},.05)`;
    for (let x = 12; x < W; x += 22) for (let y = 12; y < H; y += 22) ctx.fillRect(x, y, 1, 1);
    for (const e of edges) {
      const A = nodes[e.from], B = nodes[e.to], k = ease(Math.min(1, Math.max(0, (u - e.at) / .5)));
      if (k <= 0) continue;
      const col = e.kind === 'fund' ? ZEC : INK;
      ctx.strokeStyle = `rgba(${col},${e.kind === 'fund' ? .75 : .28})`; ctx.lineWidth = e.w;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (B.x - A.x) * k, A.y + (B.y - A.y) * k); ctx.stroke();
      if (k >= 1 && !reduced) {           // pulses in the direction the SOL moved
        const ph = ((now / 1000) * (e.kind === 'fund' ? .45 : .32) + e.at * 3) % 1;
        ctx.fillStyle = `rgba(${e.kind === 'fund' ? ZEC : XMR},${Math.sin(Math.PI * ph).toFixed(2)})`;
        ctx.fillRect(A.x + (B.x - A.x) * ph - 2, A.y + (B.y - A.y) * ph - 2, 4, 4);
      }
      if (e.label && k >= 1) {
        ctx.font = '500 10px M, ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(${ZEC},.9)`;
        ctx.fillText(e.label, A.x + (B.x - A.x) * .4, A.y + (B.y - A.y) * .4 - 9);
      }
    }
    nodes.forEach((n, i) => {
      const k = ease(Math.min(1, Math.max(0, (u - n.at) / .35))); if (k <= 0) return;
      const r = n.r * (k < 1 ? .4 + .6 * k + Math.sin(k * Math.PI) * .35 : 1) * (i === hover ? 1.25 : 1);
      ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      if (n.kind === 'me') { ctx.fillStyle = `rgb(${INK})`; ctx.fill(); ctx.strokeStyle = `rgba(${ZEC},.9)`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(n.x, n.y, r + 5 + Math.sin(now / 400) * 1.5, 0, Math.PI * 2); ctx.stroke(); }
      else if (n.kind === 'fund') { ctx.fillStyle = `rgb(${ZEC})`; ctx.fill(); }
      else { ctx.fillStyle = 'rgba(10,9,8,1)'; ctx.fill(); ctx.strokeStyle = `rgba(${INK},${i === hover ? 1 : .7})`; ctx.lineWidth = 1.2; ctx.stroke(); }
      ctx.font = `500 ${n.kind === 'me' ? 11 : 9.5}px M, ui-monospace, monospace`; ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(${INK},${(n.kind === 'me' ? .95 : .62) * k})`;
      ctx.fillText(n.kind === 'me' ? 'TRACED' : short(n.a), n.x, n.y + r + 14);
      if (n.kind === 'fund') { ctx.fillStyle = `rgba(${ZEC},${.8 * k})`; ctx.fillText(`FUNDER ${nodes.indexOf(n)}`, n.x, n.y - r - 8); }
    });
    if (hover >= 0) {                        // the full address of the wallet under the pointer
      const n = nodes[hover];
      ctx.font = '500 10.5px M, ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = `rgba(${INK},.85)`;
      ctx.fillText(n.kind === 'me' ? n.a : `${n.a}${n.p ? ` · ${n.p.n} tx` : ''}`, 12, H - 12);
    }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  const pick = e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, bd = 26 * 26;
    nodes.forEach((n, i) => { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; best = i; } });
    return best;
  };
  const onMove = e => { const h = pick(e); if (h !== hover) { hover = h; cv.style.cursor = h > 0 ? 'pointer' : 'default'; kick(); } };
  const onClick = e => { const h = pick(e); if (h > 0 && onPick) onPick(nodes[h].a); };
  const kick = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver(es => { onScreen = es[0].isIntersecting; if (onScreen) kick(); });
  io.observe(cv);
  const onResize = () => { layout(); kick(); };
  cv.addEventListener('pointermove', onMove); cv.addEventListener('click', onClick); addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', kick);
  layout(); kick();
  return { destroy() { alive = false; io.disconnect(); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('click', onClick); removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', kick); } };
}

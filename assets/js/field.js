// The background: dust drifting up, and now and then a public trace, a few wallets joined by thin lines, that draws
// itself and then dissolves. About 24 frames a second, paused when the tab is hidden, still under reduced motion.
export function startField(cv, { reduced = false } = {}) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, dust = [], traces = [], raf = 0, last = 0, visible = true, nextTrace = 0;
  const R = Math.random;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((W * H) / (innerWidth <= 700 ? 9000 : 6500));
    dust = Array.from({ length: n }, () => ({ x: R() * W, y: R() * H, v: .04 + R() * .22, a: .05 + R() * .32, s: R() < .12 ? 2 : 1, c: R() < .06 ? (R() < .5 ? 1 : 2) : 0, ph: R() * 6 }));
  }
  function trace(now) {
    // on wide screens the traces stay out of the reading column, so they never cross text
    const m = innerWidth > 1080 && document.querySelector('main'), left = m ? m.getBoundingClientRect().right + 24 : W * .04;
    const n = 3 + Math.floor(R() * 4), x0 = left + R() * Math.max(40, W - left - 220), y0 = H * (.12 + R() * .76), pts = [];
    let x = x0, y = y0;
    for (let i = 0; i < n; i++) { pts.push([x, y]); x = Math.max(left, Math.min(W - 8, x + (R() - .4) * 160)); y += (R() - .5) * 120; }
    traces.push({ pts, t0: now, life: 5200 + R() * 2600, soft: !m });
  }
  const COL = ['244,238,228', '244,183,40', '242,104,34'];
  function frame(now) {
    raf = 0; if (!visible) return;
    if (now - last < 40) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(80, now - last); last = now;
    ctx.clearRect(0, 0, W, H);
    for (const d of dust) {
      d.y -= d.v * dt * .02; d.x += Math.sin(now * .0003 + d.ph) * .05;
      if (d.y < -4) { d.y = H + 4; d.x = R() * W; }
      const a = d.a * (.7 + .3 * Math.sin(now * .001 + d.ph * 3));
      ctx.fillStyle = `rgba(${COL[d.c]},${a.toFixed(3)})`; ctx.fillRect(d.x, d.y, d.s, d.s);
    }
    if (now > nextTrace) { trace(now); nextTrace = now + 1600 + R() * 2200; }
    traces = traces.filter(t => now - t.t0 < t.life);
    ctx.lineWidth = 1;
    for (const t of traces) {
      const u = (now - t.t0) / t.life, draw = Math.min(1, u * 3), fade = u < .7 ? 1 : 1 - (u - .7) / .3;
      const seg = (t.pts.length - 1) * draw;
      const k = t.soft ? .45 : 1; ctx.strokeStyle = `rgba(244,238,228,${(.16 * fade * k).toFixed(3)})`; ctx.beginPath();
      for (let i = 0; i <= Math.floor(seg) && i < t.pts.length; i++) (i ? ctx.lineTo(t.pts[i][0], t.pts[i][1]) : ctx.moveTo(t.pts[i][0], t.pts[i][1]));
      const i0 = Math.floor(seg), f = seg - i0;
      if (i0 < t.pts.length - 1) { const a = t.pts[i0], b = t.pts[i0 + 1]; ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); }
      ctx.stroke();
      for (let i = 0; i <= Math.min(t.pts.length - 1, Math.floor(seg)); i++) {
        ctx.fillStyle = `rgba(244,238,228,${(.42 * fade * k).toFixed(3)})`; ctx.beginPath(); ctx.arc(t.pts[i][0], t.pts[i][1], 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible) { last = performance.now() - 50; raf = requestAnimationFrame(frame); } };
  addEventListener('resize', () => { size(); kick(); });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  size(); kick();
}

// L2P page: the layer rail, the pinned stack, live chain data, and the working tools (trace, ghost wallets, hops
// through NEAR Intents and Zcash, launches through PumpPortal, trades and earn through Jupiter).
import * as Sol from './sol.js?v=5';
import * as WS from './connect.js?v=5';
import { startStack } from './stack.js?v=5';
import { startField } from './field.js?v=5';
import { drawTrace } from './graph.js?v=5';

// The coin's address and links. Empty until $L2P exists; set ca here and in the pinned post at the same moment.
const CONFIG = { ca: '8y8ho7RP2UyYGL27zVwiYZHdV4WCEwQdYzDaBTLBpump', x: '', keeper: '' };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const usd = v => (v == null || !isFinite(v) ? '—' : v >= 1000 ? '$' + num(v, 0) : v >= 1 ? '$' + num(v, 2) : '$' + Number(v).toPrecision(3));
const cmp = v => (v == null || !isFinite(v) ? '—' : Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(v));
const sol = lam => (Number(lam) / 1e9).toLocaleString('en-US', { maximumFractionDigits: 4 });
let toastT = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
async function copy(text, label = 'Copied') { try { await navigator.clipboard.writeText(text); toast(label); } catch { toast('Copy failed'); } }
async function api(a, { q = '', body = null } = {}) {
  const r = await fetch(`/api/l2p?a=${a}${q}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error((j && j.error) || `Request failed (${r.status})`);
  return j;
}
function renderCA() {
  if (!CONFIG.ca) return;
  const h = document.querySelector('#heroCA');
  if (h) { h.hidden = false; h.querySelector('code').textContent = CONFIG.ca; h.addEventListener('click', () => copy(CONFIG.ca, 'Contract address copied')); }
  const box = document.querySelector('#caBox'), ca = box && box.closest('.ca'); if (!ca) return;
  ca.classList.add('set');
  ca.innerHTML = `<div><b>$L2P contract address</b><br><span>This address, and no other, is L2P.</span></div><code>${esc(CONFIG.ca)}</code><div class="cab"><button class="btn sm" type="button" id="caCopy">Copy</button><a class="btn sm" href="https://pump.fun/coin/${esc(CONFIG.ca)}" target="_blank" rel="noopener">pump.fun</a><a class="btn sm" href="https://solscan.io/token/${esc(CONFIG.ca)}" target="_blank" rel="noopener">Solscan</a></div>`;
  document.querySelector('#caCopy').addEventListener('click', () => copy(CONFIG.ca, 'Contract address copied'));
}
renderCA();
const say = (el, text, kind = '') => { el.textContent = text || ''; el.className = 'msg' + (kind ? ' ' + kind : ''); };
const pInt = v => { const n = Number(String(v || '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };

// ---------------------------------------------------------------- motion: field, stack, reveals, smooth scroll
const ORDER_IDS = ['H', ...[...document.querySelectorAll('section.layer')].map(s => s.id), 'E'];
const field = startField($('#field'), { reduced, order: ORDER_IDS });
const stack = startStack($('#stack'), { reduced, order: ORDER_IDS });

function split(el) {
  let i = 0; const out = [];
  const words = (text, wrap) => text.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { out.push(' '); return; } out.push(`<span class="w"><span style="--i:${i++}">${wrap ? `<em>${esc(w)}</em>` : esc(w)}</span></span>`); });
  el.childNodes.forEach(n => (n.nodeType === 3 ? words(n.textContent, false) : words(n.textContent, true)));
  el.innerHTML = out.join('');
}
$$('[data-split]').forEach(split);
// mono labels decrypt into place: every letter cycles through random glyphs, left to right, then settles
const GLYPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=<>/';
function scramble(el) {
  if (reduced || !el || el.__scr || el.id) return; el.__scr = 1;
  const nodes = []; const walk = n => n.childNodes.forEach(c => (c.nodeType === 3 ? c.textContent.trim() && nodes.push([c, c.textContent]) : walk(c))); walk(el);
  const total = nodes.reduce((a, [, s]) => a + s.length, 0) || 1, t0 = performance.now(), dur = 450 + total * 16;
  const step = now => {
    const u = Math.min(1, (now - t0) / dur); let k = 0;
    for (const [n, s] of nodes) { let o = ''; for (const ch of s) { const at = (k++ / total) * .7; o += ch === ' ' || ch === '·' || u >= at + .3 ? ch : GLYPH[(Math.random() * GLYPH.length) | 0]; } n.textContent = o; }
    if (u < 1) requestAnimationFrame(step); else nodes.forEach(([n, s]) => (n.textContent = s));
  };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('vis'); io.unobserve(e.target);
  if (e.target.matches('.lh')) e.target.querySelectorAll('.lt,.lk').forEach(scramble);
  if (e.target.matches('.tool')) scramble(e.target.querySelector('.th span'));
}), { rootMargin: '0px 0px -8% 0px' });
$$('.rv, [data-split]').forEach(el => io.observe(el));
// a sweep, so anchor jumps never leave anything hidden
const sweep = () => $$('.rv:not(.vis), [data-split]:not(.vis)').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight * .95) el.classList.add('vis'); });

// cascade indices for groups, so their items arrive one after another
$$('.tape,.basket,.flow,.faq').forEach(g => [...g.children].forEach((c, k) => c.style.setProperty('--k', Math.min(k, 12))));
$$('.words').forEach(g => [...g.children].forEach((c, k) => c.style.setProperty('--k', Math.min(k >> 1, 14))));
$$('.pts').forEach(g => [...g.children].forEach((c, k) => c.style.setProperty('--d', (k % 4) * 90 + 'ms')));
$$('.limits').forEach(g => [...g.children].forEach((c, k) => { c.style.setProperty('--k', k); c.style.setProperty('--d', (k % 2) * 90 + 'ms'); }));
$$('.duo .coin').forEach((c, k) => c.style.setProperty('--d', k * 120 + 'ms'));
const stagger = el => { if (el) [...el.children].forEach((c, k) => c.style.setProperty('--k', Math.min(k, 14))); };
// a scan line passes down each layer the first time it comes into view
const scanIo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('scan'); scanIo.unobserve(e.target); } }), { threshold: .12 });
if (!reduced) $$('section.layer').forEach(s => scanIo.observe(s));
// the hop flow lights its steps in turn while it is on screen
const flowEl = $('.flow'); let flowK = -1, flowT = 0, flowOn = false;
if (flowEl && !reduced) {
  new IntersectionObserver(es => { flowOn = es[0].isIntersecting; }).observe(flowEl);
  flowT = setInterval(() => { if (!flowOn || document.hidden) return; const items = [...flowEl.children]; flowK = (flowK + 1) % items.length; items.forEach((c, k) => c.classList.toggle('on', k === flowK)); }, 1900);
}
const sections = [$('#top'), ...$$('section.layer'), $('#end')];
const railLinks = $$('#depth a');
const names = ['Layer to Privacy', ...railLinks.map(a => a.querySelector('b').textContent), 'Layer to Privacy'];
let lastIdx = -2;
function spy() {
  const mid = innerHeight * .45;
  let idx = 0, frac = 0;
  for (let i = 0; i < sections.length; i++) {
    const r = sections[i].getBoundingClientRect();
    if (r.top <= mid) { idx = i; frac = Math.min(1, Math.max(0, (mid - r.top) / Math.max(1, r.height))); }
  }
  const sp = idx + Math.min(.999, Math.max(0, (frac - .5) / .5));   // each layer's scene holds while you read it, then morphs
  stack.set(sp); if (field && field.set) field.set(sp);
  if (idx !== lastIdx) {
    lastIdx = idx;
    railLinks.forEach((a, k) => a.classList.toggle('on', k === idx - 1));
    $('#mLayer').textContent = idx >= 1 && idx <= railLinks.length ? `${railLinks[idx - 1].querySelector('span').textContent} · ${names[idx]}` : 'Layer to Privacy';
  }
  const doc = document.documentElement, p = Math.min(1, scrollY / Math.max(1, doc.scrollHeight - innerHeight));
  const d = $('#depth'); $('#depthBar').style.height = (p * (d.clientHeight - 12)) + 'px';
  if (!reduced) for (const s of sections) {           // the big layer numbers drift slower than the page
    const b = s.__big !== undefined ? s.__big : (s.__big = s.querySelector(':scope > .bignum'));
    if (!b) continue; const r = s.getBoundingClientRect(); if (r.bottom < -300 || r.top > innerHeight + 300) continue;
    b.style.setProperty('--py', (r.top * -.18).toFixed(1) + 'px');
  }
  sweep();
}
if (matchMedia('(pointer: fine)').matches) document.addEventListener('pointermove', e => {
  const t = e.target.closest && e.target.closest('.tool'); if (!t) return;
  const r = t.getBoundingClientRect(); t.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); t.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
}, { passive: true });
let lenis = null;
if (!reduced && matchMedia('(pointer: fine)').matches) {
  import('./vendor/lenis.mjs').then(({ default: Lenis }) => {
    lenis = new Lenis({ autoRaf: true, lerp: .085, smoothWheel: true });
    lenis.on('scroll', spy);
    document.documentElement.classList.add('lenis');
  }).catch(() => {});
}
addEventListener('scroll', spy, { passive: true });
addEventListener('resize', spy);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = document.querySelector(a.getAttribute('href')); if (!el) return;
  e.preventDefault(); closeMenu();
  if (lenis) lenis.scrollTo(el, { offset: -10, duration: 1.4 }); else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  history.replaceState(null, '', a.getAttribute('href'));
});
// mobile menu
const menu = $('#menu');
menu.innerHTML = railLinks.map(a => `<a href="${a.getAttribute('href')}"><span>${a.querySelector('span').textContent}</span>${a.querySelector('b').textContent}</a>`).join('') + '<a href="/docs"><span>↗</span>Docs</a>';
const closeMenu = () => { menu.hidden = true; };
$('#mhead').addEventListener('click', () => { menu.hidden = !menu.hidden; });
requestAnimationFrame(() => { $('#top').classList.add('vis'); $$('#top .rv').forEach(el => el.classList.add('vis')); spy(); scramble($('#top .kick')); });

// ---------------------------------------------------------------- live chains
function tick(el, to, fmt) {
  if (!el || to == null || !isFinite(to)) return;
  const from = Number(el.dataset.v || 0), t0 = performance.now(), d = from ? 600 : 900;
  if (from && from !== to && el.parentElement && !reduced) { const c = el.parentElement; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1100); }
  el.dataset.v = to;
  const step = now => { const u = Math.min(1, (now - t0) / d), e = 1 - (1 - u) ** 3; el.innerHTML = fmt(from + (to - from) * e); if (u < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const chg = c => (c == null ? '' : `<small class="${c < 0 ? 'dn' : ''}">${c > 0 ? '+' : ''}${c.toFixed(1)}%</small>`);
let NET = null;
const BLK = { z: { t: null, h: null, target: 75 }, x: { t: null, h: null, target: 120 } };
const ago = s => (s < 60 ? `${Math.round(s)} s ago` : s < 3600 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s ago` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min ago`);
function blkTick() {
  for (const k of ['z', 'x']) {
    const b = BLK[k], el = $(`#${k}Ago`), box = $(`#${k}Blk`); if (!el || !box) continue;
    if (!b.t) { el.textContent = '—'; box.style.setProperty('--off', '100'); continue; }
    const s = Math.max(0, Date.now() / 1000 - b.t), f = Math.min(1, s / b.target);
    el.textContent = `mined ${ago(s)}`; box.style.setProperty('--off', String(100 - f * 100)); box.classList.toggle('late', s > b.target);
  }
}
setInterval(() => { if (!document.hidden) blkTick(); }, 1000);
function marquee(n) {
  const it = [];
  const px = (k, v) => v && v.usd != null && it.push(`<span><i></i>${k} <b>${usd(v.usd)}</b>${v.ch != null ? ` <em class="${v.ch < 0 ? 'dn' : ''}">${v.ch > 0 ? '+' : ''}${v.ch.toFixed(1)}%</em>` : ''}</span>`);
  px('ZEC', n.zec); px('XMR', n.xmr); px('SOL', n.sol);
  if (n.zcash && n.zcash.height) it.push(`<span><i></i>Zcash block <b>${num(n.zcash.height)}</b></span>`);
  if (n.zcash && n.zcash.tx24) it.push(`<span><i></i>Zcash 24h tx <b>${num(n.zcash.tx24)}</b></span>`);
  if (n.monero && n.monero.height) it.push(`<span><i class="x"></i>Monero block <b>${num(n.monero.height)}</b></span>`);
  if (n.monero && n.monero.tx24) it.push(`<span><i class="x"></i>Monero 24h tx <b>${num(n.monero.tx24)}</b></span>`);
  if (n.solana && n.solana.slot) it.push(`<span><i class="s"></i>Solana slot <b>${num(n.solana.slot)}</b></span>`);
  if (n.solana && n.solana.tps) it.push(`<span><i class="s"></i>Solana <b>${num(n.solana.tps)} TPS</b>${n.solana.nonVote != null && n.solana.nonVote < n.solana.tps ? ` · ${num(n.solana.nonVote)} non-vote` : ''}</span>`);
  it.push('<span><i class="x"></i>Ring size <b>16</b></span>', '<span><i></i>Zcash target <b>75 s</b></span>', '<span><i class="x"></i>Monero target <b>120 s</b></span>');
  $('#mLive').innerHTML = it.join('') + it.join('');
}
async function loadNet() {
  try {
    const n = NET = await api('net');
    tick($('#tZec'), n.zec && n.zec.usd, v => usd(v) + chg(n.zec.ch));
    tick($('#tXmr'), n.xmr && n.xmr.usd, v => usd(v) + chg(n.xmr.ch));
    tick($('#tSol'), n.sol && n.sol.usd, v => usd(v) + chg(n.sol.ch));
    tick($('#tZh'), n.zcash && n.zcash.height, v => num(v));
    tick($('#tXh'), n.monero && n.monero.height, v => num(v));
    const nv = n.solana && n.solana.nonVote != null && n.solana.nonVote < n.solana.tps ? n.solana.nonVote : null;   // some RPCs report one number for both
    tick($('#tTps'), n.solana && n.solana.tps, v => num(v) + (nv != null ? `<small class="nv">${num(nv)} non-vote</small>` : ''));
    if (n.zcash) { BLK.z.t = n.zcash.time || null; BLK.z.h = n.zcash.height; if (n.zcash.height) $('#zH').textContent = num(n.zcash.height); if (n.zcash.tx24 != null) $('#zTx').textContent = num(n.zcash.tx24); if (n.zcash.mempool != null) $('#zMp').textContent = num(n.zcash.mempool) + ' tx'; }
    if (n.monero) { BLK.x.t = n.monero.time || null; BLK.x.h = n.monero.height; if (n.monero.height) $('#xH').textContent = num(n.monero.height); if (n.monero.tx24 != null) $('#xTx').textContent = num(n.monero.tx24); if (n.monero.mempool != null) $('#xMp').textContent = num(n.monero.mempool) + ' tx'; }
    if (n.zec && n.zec.usd) $('#zP').textContent = usd(n.zec.usd);
    if (n.xmr && n.xmr.usd) $('#xP').textContent = usd(n.xmr.usd);
    blkTick(); marquee(n);
    const rows = [['Zcash', n.zcash && n.zcash.height], ['Monero', n.monero && n.monero.height], ['Solana', n.solana && n.solana.slot]];
    $('#railLive').innerHTML = rows.map(([k, v]) => `<div class="${v ? 'ok' : ''}"><i></i><span>${k}</span><b>${v ? num(v) : '—'}</b></div>`).join('');
  } catch {
    $('#railLive').innerHTML = '<div><i></i><span>Chains</span><b>offline</b></div>';
    $('#mLive').innerHTML = '<span><i></i>Chains offline · retrying</span>'.repeat(8);
  }
}
loadNet(); setInterval(() => { if (!document.hidden) loadNet(); }, 30000);

// ---------------------------------------------------------------- ghost wallets
const KEY = 'l2p:ghosts';
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { toast('This browser will not store keys'); } } };
let ghosts = store.get();
const bal = new Map();
const GHOST_ICON = '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3 21 8l-9 5-9-5 9-5Z" fill="#f4b728"/><path d="m3 12 9 5 9-5" stroke="#f2ede6" stroke-width="1.4"/><path d="m3 16 9 5 9-5" stroke="#f2ede6" stroke-opacity=".5" stroke-width="1.4"/></svg>';
function ghostOpts(sel, withEmpty = true) {
  const el = $(sel); if (!el) return;
  const cur = el.value;
  el.innerHTML = ghosts.length ? ghosts.map(g => `<option value="${g.pub}">${esc(g.name)} · ${Sol.short(g.pub)}${bal.has(g.pub) ? ' · ' + sol(bal.get(g.pub)) + ' SOL' : ''}</option>`).join('') : (withEmpty ? '<option value="">Make a ghost wallet first (L1)</option>' : '');
  if (cur && ghosts.some(g => g.pub === cur)) el.value = cur;
}
function renderGhosts() {
  const list = $('#ghostList');
  $('#ghostCount').textContent = ghosts.length ? `${ghosts.length} in this browser` : 'In this browser';
  list.innerHTML = ghosts.length ? ghosts.map((g, i) => `
    <div class="ghost" data-i="${i}">
      <div class="gi">${GHOST_ICON}</div>
      <div><div class="gn">${esc(g.name)}</div><div class="ga">${g.pub}</div></div>
      <div class="gb">${bal.has(g.pub) ? sol(bal.get(g.pub)) + ' SOL' : '—'}</div>
      <div class="gx">
        <button class="btn sm" data-act="copy">Copy address</button>
        <button class="btn sm" data-act="key">Key file</button>
        <button class="btn sm" data-act="send">Send</button>
        <a class="btn sm" href="${Sol.solscan(g.pub, 'account')}" target="_blank" rel="noopener">Explorer</a>
        <button class="btn sm" data-act="del">${g._del ? 'Delete for good?' : 'Delete'}</button>
      </div>
    </div>`).join('') : '<div class="empty">No ghosts yet. Make one; it takes a millisecond and never leaves this browser.</div>';
  ['#hopGhost', '#lGhost', '#tGhost', '#eGhost', '#rGhost'].forEach(s => ghostOpts(s));
  setTimeout(() => coinPreview(), 0);   // after the module has finished loading
}
async function refreshBalances() {
  await Promise.all(ghosts.map(async g => { try { bal.set(g.pub, await Sol.balance(g.pub)); } catch {} }));
  renderGhosts();
}
const ghostNames = ['Launch', 'Buyer', 'Holder', 'Shelf', 'Quiet', 'Night', 'Second', 'Spare'];
$('#ghostNew').addEventListener('click', () => {
  const k = Sol.newKey();
  ghosts.push({ name: `Ghost ${ghosts.length + 1} · ${ghostNames[ghosts.length % ghostNames.length]}`, pub: k.pub, secret: k.secret, t: Date.now() });
  store.set(ghosts); bal.set(k.pub, 0); renderGhosts(); stack.pulse();
  say($('#ghostMsg'), `New ghost ${Sol.short(k.pub)}. Download its key file before you fund it.`, 'ok');
});
$('#ghostFile').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try {
    const arr = JSON.parse(await f.text()); const k = Sol.keyFromSecret(Array.isArray(arr) ? arr : arr.secretKey || []);
    if (ghosts.some(g => g.pub === k.pub)) throw new Error('That ghost is already here');
    ghosts.push({ name: f.name.replace(/\.json$/i, '').slice(0, 28) || 'Imported', pub: k.pub, secret: k.secret, t: Date.now() });
    store.set(ghosts); renderGhosts(); refreshBalances(); say($('#ghostMsg'), `Imported ${Sol.short(k.pub)}.`, 'ok');
  } catch (err) { say($('#ghostMsg'), err.message || 'Not a key file', 'warn'); }
  e.target.value = '';
});
let sendIdx = -1;
$('#ghostList').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const i = Number(b.closest('.ghost').dataset.i), g = ghosts[i];
  const act = b.dataset.act;
  if (act === 'copy') copy(g.pub, 'Address copied');
  if (act === 'key') {
    const blob = new Blob([JSON.stringify(g.secret)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `l2p-ghost-${g.pub.slice(0, 6)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Key file saved. Keep it offline.');
  }
  if (act === 'send') { sendIdx = i; $('#sendBox').hidden = false; $('#sendFrom').textContent = g.name; $('#sendTo').focus(); }
  if (act === 'del') {
    if (!g._del) { g._del = true; renderGhosts(); setTimeout(() => { if (ghosts[i] === g) { delete g._del; renderGhosts(); } }, 4000); return; }
    ghosts.splice(i, 1); store.set(ghosts.map(({ _del, ...x }) => x)); renderGhosts(); say($('#ghostMsg'), 'Deleted from this browser.', '');
  }
});
$('#sendX').addEventListener('click', () => { $('#sendBox').hidden = true; sendIdx = -1; });
$('#sendGo').addEventListener('click', async () => {
  const g = ghosts[sendIdx], to = $('#sendTo').value.trim(), amt = pInt($('#sendAmt').value), m = $('#ghostMsg');
  if (!g) return; if (!Sol.isAddr(to)) return say(m, 'That is not a Solana address.', 'warn'); if (!amt) return say(m, 'Enter an amount.', 'warn');
  try {
    say(m, 'Signing in this browser…');
    const tx = Sol.signedTransfer(g, to, Math.round(amt * 1e9), await Sol.blockhash());
    const sig = await Sol.send(tx); say(m, 'Sent. Confirming…'); await Sol.confirm(sig);
    m.innerHTML = `Confirmed. <a href="${Sol.solscan(sig)}" target="_blank" rel="noopener">View on Solscan</a>`; m.className = 'msg ok';
    $('#sendBox').hidden = true; refreshBalances();
  } catch (err) { say(m, err.message, 'warn'); }
});
renderGhosts(); if (ghosts.length) refreshBalances();
const ghostBy = pub => ghosts.find(g => g.pub === pub);

// ---------------------------------------------------------------- trace
$('#traceForm').addEventListener('submit', async e => {
  e.preventDefault();
  const w = $('#traceIn').value.trim(), m = $('#traceMsg');
  if (!Sol.isAddr(w)) return say(m, 'Paste a Solana address.', 'warn');
  say(m, 'Reading the chain…'); $('#traceOut').hidden = true;
  try {
    const t = await api('trace', { q: '&w=' + encodeURIComponent(w) });
    say(m, '');
    const when = s => (s ? new Date(s * 1000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '—');
    $('#traceKv').innerHTML = `
      <dt>Transactions read</dt><dd>${num(t.sigs)}${t.more ? '+' : ''}</dd>
      <dt>First seen</dt><dd>${t.more ? 'before ' : ''}${when(t.first)}</dd>
      <dt>Last active</dt><dd>${when(t.last)}</dd>
      <dt>Wallets linked by SOL moves</dt><dd>${num(t.peers.length)}</dd>
      <dt>Funding hops found</dt><dd>${num(t.trail.length)}</dd>`;
    $('#traceTrail').innerHTML = [`<div class="hop me"><i>0</i><div class="w">${esc(w)}<small>The wallet you traced</small></div><div class="v"></div></div>`,
      ...t.trail.map((h, k) => `<div class="hop"><i>${k + 1}</i><div class="w"><a href="${Sol.solscan(h.from, 'account')}" target="_blank" rel="noopener">${esc(h.from)}</a><small>sent ${sol(h.lamports)} SOL to ${Sol.short(h.to)} · ${when(h.t)}</small></div><div class="v"><a href="${Sol.solscan(h.sig)}" target="_blank" rel="noopener">tx</a></div></div>`)].join('')
      + (t.trail.length ? '' : `<p class="small" style="margin-top:12px">${t.more ? 'The first funding lies further back than the newest 1,000 transactions.' : 'No incoming SOL transfer found in what was read.'}</p>`);
    $('#tracePeers').innerHTML = t.peers.length ? t.peers.slice(0, 8).map(p => `<div class="hop"><i>${p.n}</i><div class="w"><a href="${Sol.solscan(p.addr, 'account')}" target="_blank" rel="noopener">${esc(p.addr)}</a><small>${p.in ? sol(p.in) + ' SOL in' : ''}${p.in && p.out ? ' · ' : ''}${p.out ? sol(p.out) + ' SOL out' : ''}</small></div><div class="v">${p.n} tx</div></div>`).join('') : '<p class="small" style="margin-top:12px">No plain SOL transfers in the transactions read.</p>';
    $('#traceOut').hidden = false; stack.pulse(); stagger($('#traceTrail')); stagger($('#tracePeers'));
    if (graphCtl) graphCtl.destroy();
    graphCtl = drawTrace($('#traceGraph'), t, w, { reduced, onPick: a => { $('#traceIn').value = a; $('#traceForm').requestSubmit(); } });
  } catch (err) { say(m, err.message, 'warn'); }
});
let graphCtl = null;

// ---------------------------------------------------------------- link check (two wallets, read like a terminal would)
function linkSvg(r, a, b) {
  const W = 560, H = 210, A = [48, 105], B = [W - 48, 105], out = [];
  const node = (x, y, cls, label, sub) => `<g class="n ${cls}"><circle cx="${x}" cy="${y}" r="${cls === 'end' ? 9 : 6}"/><text x="${x}" y="${y + (cls === 'end' ? 26 : -12)}">${label}</text>${sub ? `<text class="s" x="${x}" y="${y + (cls === 'end' ? 39 : -24)}">${sub}</text>` : ''}</g>`;
  let k = 0; const path = (d, cls) => out.push(`<path class="${cls}" d="${d}" style="--k:${k++}"/>`);
  if (r.direct) path(`M${A[0]},${A[1]} L${B[0]},${B[1]}`, 'dir');
  const fs = r.sharedFunders.slice(0, 3), ps = r.sharedPeers.slice(0, 4);
  fs.forEach((f, i) => { const x = W / 2 + (i - (fs.length - 1) / 2) * 120, y = 34; path(`M${A[0]},${A[1]} Q${(A[0] + x) / 2},${y} ${x},${y}`, 'fun'); path(`M${B[0]},${B[1]} Q${(B[0] + x) / 2},${y} ${x},${y}`, 'fun'); });
  ps.forEach((q, i) => { const x = W / 2 + (i - (ps.length - 1) / 2) * 96, y = 176; path(`M${A[0]},${A[1]} Q${(A[0] + x) / 2},${y} ${x},${y}`, 'peer'); path(`M${B[0]},${B[1]} Q${(B[0] + x) / 2},${y} ${x},${y}`, 'peer'); });
  if (!r.direct && !fs.length && !ps.length) out.push(`<path class="none" d="M${A[0] + 14},${A[1]} L${B[0] - 14},${B[1]}"/><g class="cut"><path d="M${W / 2 - 8},${A[1] - 8} L${W / 2 + 8},${A[1] + 8} M${W / 2 + 8},${A[1] - 8} L${W / 2 - 8},${A[1] + 8}"/></g>`);
  fs.forEach((f, i) => out.push(node(W / 2 + (i - (fs.length - 1) / 2) * 120, 34, 'fun', Sol.short(f), 'shared funder')));
  ps.forEach((q, i) => out.push(node(W / 2 + (i - (ps.length - 1) / 2) * 96, 176, 'peer', Sol.short(q.addr), '')));
  out.push(node(A[0], A[1], 'end', 'A', Sol.short(a)), node(B[0], B[1], 'end', 'B', Sol.short(b)));
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Links found between wallet A and wallet B">${out.join('')}</svg>`;
}
$('#linkForm').addEventListener('submit', async e => {
  e.preventDefault();
  const a = $('#linkA').value.trim(), b = $('#linkB').value.trim(), m = $('#linkMsg');
  if (!Sol.isAddr(a) || !Sol.isAddr(b)) return say(m, 'Paste two Solana addresses.', 'warn');
  if (a === b) return say(m, 'Those are the same wallet.', 'warn');
  say(m, 'Reading both wallets…'); $('#linkOut').hidden = true;
  try {
    const r = await api('link', { q: `&w1=${encodeURIComponent(a)}&w2=${encodeURIComponent(b)}` });
    say(m, '');
    const V = { linked: ['bad', 'Linked', 'There is a direct trail between these wallets. Anyone reading the chain can join them.'],
      funder: ['bad', 'Linked through a funder', 'Both trails lead back to the same wallet. That is how terminals cluster dev wallets.'],
      overlap: ['mid', 'They share counterparties', 'Both moved SOL with the same wallets. If one of those is an exchange or a busy service this means little; if it is a person, it is a link.'],
      none: ['ok', 'No link found', 'No direct transfer, no shared funder and no shared counterparty in what was read. A good sign, not a proof.'] }[r.verdict] || ['mid', 'Read', ''];
    $('#linkVerdict').className = 'verdict ' + V[0];
    $('#linkVerdict').innerHTML = `<i></i><div><b>${V[1]}</b><span>${V[2]}</span></div>`;
    $('#linkPair').innerHTML = linkSvg(r, a, b);
    const rows = [];
    if (r.direct) rows.push(`<div class="hop"><i>⇄</i><div class="w">A and B moved SOL between them<small>${r.direct.n} transfer${r.direct.n === 1 ? '' : 's'} · ${sol(r.direct.lamports)} SOL in total</small></div><div class="v"></div></div>`);
    if (r.fundedBy) rows.push(`<div class="hop"><i>↳</i><div class="w">${r.fundedBy === 'a' ? 'A funded B' : 'B funded A'}<small>It sits in the funding trail</small></div><div class="v"></div></div>`);
    r.sharedFunders.forEach(f => rows.push(`<div class="hop"><i>F</i><div class="w"><a href="${Sol.solscan(f, 'account')}" target="_blank" rel="noopener">${esc(f)}</a><small>In both funding trails</small></div><div class="v"></div></div>`));
    r.sharedPeers.forEach(q => rows.push(`<div class="hop"><i>${q.a + q.b}</i><div class="w"><a href="${Sol.solscan(q.addr, 'account')}" target="_blank" rel="noopener">${esc(q.addr)}</a><small>${q.a} tx with A · ${q.b} tx with B</small></div><div class="v"></div></div>`));
    $('#linkList').innerHTML = rows.join('') + `<p class="small" style="margin-top:12px">Read: ${num(r.a.sigs)}${r.a.more ? '+' : ''} transactions of A, ${num(r.b.sigs)}${r.b.more ? '+' : ''} of B; the newest 40 of each in full, and three funding hops back.</p>`;
    $('#linkOut').hidden = false; stack.pulse(); stagger($('#linkList'));
  } catch (err) { say(m, err.message, 'warn'); }
});
$('#linkMine').addEventListener('click', () => {
  if (ghosts.length < 2) return say($('#linkMsg'), 'Make two ghosts first (L1).', 'warn');
  $('#linkA').value = ghosts[ghosts.length - 2].pub; $('#linkB').value = ghosts[ghosts.length - 1].pub; $('#linkForm').requestSubmit();
});

// ---------------------------------------------------------------- hop builder (NEAR Intents 1Click)
let route = 'direct', hopQ = null, hopBusy = false;
$('#routes').addEventListener('click', e => {
  const b = e.target.closest('.route'); if (!b) return;
  route = b.dataset.r; $$('#routes .route').forEach(x => x.classList.toggle('on', x === b));
  const mon = route === 'monero';
  $('#hopForm').hidden = mon; $('#moneroNote').hidden = !mon;
  $('#zField').hidden = !(route === 'zcash' || route === 'exit');
  $('#hopGhostL').textContent = route === 'exit' ? 'From ghost' : 'To ghost';
  hopQ = null; $('#hopStart').disabled = true; $('#hopOut').innerHTML = ''; $('#hopSteps').innerHTML = ''; hopMap(null); say($('#hopMsg'), '');
});
const zecOk = a => /^(t1|t3)[1-9A-HJ-NP-Za-km-z]{33}$/.test(a) || /^u1[02-9ac-hj-np-z]{100,300}$/.test(a) || /^zs1[02-9ac-hj-np-z]{60,}$/.test(a);
function hopInputs() {
  const amt = pInt($('#hopAmt').value), ghost = $('#hopGhost').value, zec = $('#hopZec').value.trim();
  if (!amt) throw new Error('Enter an amount in SOL.');
  if (!ghost) throw new Error('Make a ghost wallet first (L1).');
  if ((route === 'zcash' || route === 'exit') && !zecOk(zec)) throw new Error('Paste a Zcash address: u1… (shielded) or t1… from your Zcash wallet.');
  return { amt, ghost, zec };
}
function quoteBody({ amt, ghost, zec }, dry, refundTo) {
  if (route === 'direct') return { pair: 'sol-sol', amount: String(Math.round(amt * 1e9)), recipient: ghost, refundTo: refundTo || ghost, dry };
  if (route === 'zcash') return { pair: 'sol-zec', amount: String(Math.round(amt * 1e9)), recipient: zec, refundTo: refundTo || ghost, dry };
  return { pair: 'sol-zec', amount: String(Math.round(amt * 1e9)), recipient: zec, refundTo: ghost, dry };   // exit: from the ghost
}
function hopMap(q) {
  const box = $('#hopMap'); if (!q) { box.hidden = true; box.innerHTML = ''; return; }
  const secs = `about ${num(q.timeEstimate)} s`;
  const N = route === 'direct' ? [['You', `${q.amountInFormatted} SOL`], ['Deposit address', 'one-time'], ['Solver', secs], ['Ghost', `${Number(q.amountOutFormatted).toFixed(4)} SOL`]]
    : route === 'zcash' ? [['You', `${q.amountInFormatted} SOL`], ['Deposit address', 'one-time'], ['Shielded ZEC', `${Number(q.amountOutFormatted).toFixed(4)} ZEC`], ['Leg two', 'when you choose'], ['Ghost', 'SOL']]
    : [['Ghost', `${q.amountInFormatted} SOL`], ['Deposit address', 'one-time'], ['Solver', secs], ['Shielded ZEC', `${Number(q.amountOutFormatted).toFixed(4)} ZEC`]];
  const n = N.length - 1, T = 1.1 * n;
  box.innerHTML = N.map(([b, s], k) => `<div class="rn${k === 0 ? ' lit' : ''}" data-k="${k}"><i></i><b>${b}</b><span>${esc(s)}</span></div>` + (k < n ? `<div class="rl${route === 'zcash' && k === 2 ? ' wait' : ''}" style="--T:${T}s;--dl:${(T * k / n).toFixed(2)}s;--an:rm${n}"></div>` : '')).join('');
  box.hidden = false;
}
const hopMapLit = done => $$('#hopMap .rn').forEach((el, k) => el.classList.toggle('lit', k < Math.max(1, done)));
const showQuote = (q, label) => {
  $('#hopOut').innerHTML = `<dl class="kv">
    <dt>${label || 'You send'}</dt><dd>${esc(q.amountInFormatted)} ${q.inSym} · ${usd(Number(q.amountInUsd))}</dd>
    <dt>Arrives</dt><dd>${esc(q.amountOutFormatted)} ${q.outSym} · ${usd(Number(q.amountOutUsd))}</dd>
    <dt>Route cost</dt><dd>${Number(q.amountInUsd) ? ((1 - Number(q.amountOutUsd) / Number(q.amountInUsd)) * 100).toFixed(2) + '%' : '—'}</dd>
    <dt>Time estimate</dt><dd>about ${num(q.timeEstimate)} s</dd>
    ${q.depositAddress ? `<dt>Deposit address</dt><dd>${esc(q.depositAddress)}</dd>` : ''}</dl>`;
};
$('#hopQuote').addEventListener('click', async () => {
  const m = $('#hopMsg');
  try {
    const inp = hopInputs(); say(m, 'Asking NEAR Intents for a live quote…');
    const q = await api('quote', { body: quoteBody(inp, true) });
    hopQ = q; showQuote(q); hopMap(q); $('#hopStart').disabled = false;
    say(m, route === 'zcash' ? 'This is leg one. Leg two starts after the ZEC lands in your Zcash wallet.' : 'Quotes move with the market; starting asks for a fresh one.', '');
  } catch (err) { say(m, err.message, 'warn'); }
});
function steps(list, state) {
  $('#hopSteps').innerHTML = list.map((s, k) => `<li class="${k < state.done ? 'done' : k === state.done ? (state.bad ? 'bad' : 'now') : ''}"><i></i><span>${s}</span></li>`).join('');
  hopMapLit(state.done);
}
async function pollHop(dep, list, at, onDone) {
  const t0 = Date.now();
  for (;;) {
    let s; try { s = await api('status', { q: '&d=' + encodeURIComponent(dep) }); } catch { s = null; }
    const st = s && s.status;
    if (st === 'SUCCESS') { steps(list, { done: list.length }); onDone && onDone(s); return s; }
    if (st === 'REFUNDED' || st === 'FAILED') { steps(list, { done: at + 1, bad: true }); say($('#hopMsg'), `NEAR Intents says ${st.toLowerCase()}. ${st === 'REFUNDED' ? 'The deposit went back to the refund address.' : ''}`, 'warn'); return s; }
    steps(list, { done: st === 'PROCESSING' || st === 'KNOWN_DEPOSIT_TX' ? at + 1 : at });
    if (Date.now() - t0 > 30 * 60e3) { say($('#hopMsg'), 'Still waiting after 30 minutes. The status keeps updating at NEAR Intents.', 'warn'); return s; }
    await new Promise(r => setTimeout(r, 5000));
  }
}
function pickWallet() {
  return new Promise((resolve, reject) => {
    const ws = WS.list();
    const sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = `<div class="box"><h4>Pay from your main wallet</h4><p class="small">It only signs one SOL transfer to the deposit address.</p><div class="wl">${ws.length ? ws.map(w => `<button type="button" data-n="${esc(w.name)}"><img src="${esc(w.icon || '')}" alt="">${esc(w.name)}</button>`).join('') : '<p class="small">No Solana wallet found in this browser. Install Phantom, Solflare or Backpack and reload.</p>'}</div><button class="btn sm" type="button" data-x>Cancel</button></div>`;
    document.body.append(sh);
    sh.addEventListener('click', async e => {
      if (e.target === sh || e.target.closest('[data-x]')) { sh.remove(); reject(new Error('No wallet picked')); return; }
      const b = e.target.closest('[data-n]'); if (!b) return;
      try { const c = await WS.connect(b.dataset.n); sh.remove(); resolve(c); } catch (err) { sh.remove(); reject(err); }
    });
  });
}
$('#hopStart').addEventListener('click', async () => {
  if (hopBusy) return; const m = $('#hopMsg');
  try {
    hopBusy = true; const inp = hopInputs();
    if (route === 'exit') {
      const g = ghostBy(inp.ghost); if (!g) throw new Error('Pick a ghost.');
      const list = ['Fresh quote and deposit address', 'The ghost pays the deposit address', 'NEAR Intents swaps SOL into ZEC', 'ZEC arrives at your Zcash address'];
      steps(list, { done: 0 }); const q = await api('quote', { body: quoteBody(inp, false) }); showQuote(q, 'The ghost sends'); hopMap(q);
      steps(list, { done: 1 });
      const tx = Sol.signedTransfer(g, q.depositAddress, Number(q.amountIn), await Sol.blockhash());
      const sig = await Sol.send(tx); api('submit', { body: { txHash: sig, depositAddress: q.depositAddress } }).catch(() => {});
      steps(list, { done: 2 }); stack.pulse();
      await pollHop(q.depositAddress, list, 2, () => say(m, 'Done. The trail ends in the shielded pool.', 'ok'));
      return;
    }
    const w = WS.connected() || await pickWallet(); wRender();
    const list = route === 'direct'
      ? ['Fresh quote and deposit address', 'Your wallet pays the deposit address', 'A solver fills the swap', 'SOL lands in the ghost']
      : ['Fresh quote for leg one', 'Your wallet pays the deposit address', 'NEAR Intents swaps SOL into ZEC', 'ZEC lands in your Zcash wallet', 'Leg two: send the ZEC on to the ghost'];
    steps(list, { done: 0 }); say(m, 'Getting a fresh quote…');
    const q = await api('quote', { body: quoteBody(inp, false, w.address) }); showQuote(q); hopMap(q);
    steps(list, { done: 1 }); say(m, 'Approve one SOL transfer in your wallet.');
    const raw = Sol.unsignedTransfer(w.address, q.depositAddress, Number(q.amountIn), await Sol.blockhash());
    const sig = await WS.signAndSend(raw, Sol.b58e);
    api('submit', { body: { txHash: sig, depositAddress: q.depositAddress } }).catch(() => {});
    steps(list, { done: 2 }); say(m, 'Paid. Waiting for NEAR Intents…'); stack.pulse();
    await pollHop(q.depositAddress, list, 2, async s => {
      if (route === 'direct') { say(m, 'Done. The ghost was paid by a solver, not by you.', 'ok'); refreshBalances(); return; }
      steps(list, { done: 4 });
      $('#hopOut').insertAdjacentHTML('beforeend', `<div class="note" id="leg2"><b>Leg one is done.</b> Let the ZEC rest shielded for a while, then send part of it on. <div class="row" style="margin-top:10px"><input class="in" id="leg2Amt" inputmode="decimal" placeholder="ZEC to send on"><button class="btn pri" type="button" id="leg2Go">Make the leg two address</button></div></div>`);
      $('#leg2Go').addEventListener('click', async () => {
        try {
          const z = pInt($('#leg2Amt').value); if (!z) throw new Error('Enter how much ZEC to send on.');
          const q2 = await api('quote', { body: { pair: 'zec-sol', amount: String(Math.round(z * 1e8)), recipient: inp.ghost, refundTo: inp.zec, dry: false } });
          $('#leg2').innerHTML = `<b>Send exactly ${esc(q2.amountInFormatted)} ZEC</b> from your shielded wallet to<br><span class="addr">${esc(q2.depositAddress)}</span> <button class="copy" type="button" id="leg2Copy">Copy</button><br><span class="small">About ${esc(q2.amountOutFormatted)} SOL lands in the ghost, roughly ${num(q2.timeEstimate)} s after the ZEC confirms.</span>`;
          $('#leg2Copy').addEventListener('click', () => copy(q2.depositAddress, 'Deposit address copied'));
          const l2 = ['You send ZEC to the deposit address', 'NEAR Intents swaps ZEC into SOL', 'SOL lands in the ghost'];
          await pollHop(q2.depositAddress, l2, 0, () => { say(m, 'Both legs done. The ghost was funded through the shielded pool.', 'ok'); refreshBalances(); });
        } catch (err) { say(m, err.message, 'warn'); }
      });
    });
  } catch (err) { say(m, err.message, 'warn'); }
  finally { hopBusy = false; }
});

// ---------------------------------------------------------------- launch (pump.fun through PumpPortal, signed here)
function metaUri(name, sym, desc, img) {
  const base = `${location.origin}/api/l2p?a=m&n=${encodeURIComponent(name)}&s=${encodeURIComponent(sym)}`;
  let uri = base + (img ? `&i=${encodeURIComponent(img)}` : '');
  if (uri.length > 200) throw new Error('The image URL is too long for pump.fun metadata. Use a shorter one or leave it empty.');
  if (desc) { let d = desc; while (d && (uri + '&d=' + encodeURIComponent(d)).length > 200) d = d.slice(0, -1); if (d) uri += '&d=' + encodeURIComponent(d); }
  return uri;
}
$('#launchForm').addEventListener('submit', async e => {
  e.preventDefault(); const m = $('#launchMsg'), out = $('#launchOut');
  try {
    const name = $('#lName').value.trim(), sym = $('#lSym').value.trim().toUpperCase(), desc = $('#lDesc').value.trim(), img = $('#lImg').value.trim(), buy = Number(String($('#lBuy').value || '0').replace(',', '.')) || 0;
    if (!name || !sym) throw new Error('Name and ticker first.');
    if (img && !/^https:\/\/\S+$/.test(img)) throw new Error('The image URL has to start with https://');
    const g = ghostBy($('#lGhost').value); if (!g) throw new Error('Pick a ghost to be the creator (L1).');
    const b = bal.get(g.pub) ?? await Sol.balance(g.pub);
    if (b < Math.round((buy + .02) * 1e9)) throw new Error(`The ghost needs about ${(buy + .02).toFixed(3)} SOL for the launch; it holds ${sol(b)}. Hop some in first (L2).`);
    const mint = Sol.newKey(), uri = metaUri(name, sym, desc, img);
    say(m, 'PumpPortal is building the launch…');
    const r = await api('trade', { body: { action: 'create', publicKey: g.pub, mint: mint.pub, tokenMetadata: { name, symbol: sym, uri }, denominatedInSol: 'true', amount: buy, slippage: 10, priorityFee: .0005, pool: 'pump' } });
    const { tx } = Sol.signSerialized(Sol.b64d(r.tx), [g, mint]);
    say(m, 'Signed by the ghost and the new mint. Sending…');
    const sig = await Sol.send(tx); await Sol.confirm(sig, 90000);
    say(m, 'Launched.', 'ok'); stack.coin(); refreshBalances();
    out.innerHTML = `<dl class="kv"><dt>Mint</dt><dd>${mint.pub}</dd><dt>Creator</dt><dd>${g.pub}</dd></dl><div class="row" style="margin-top:12px"><a class="btn sm" target="_blank" rel="noopener" href="https://pump.fun/coin/${mint.pub}">pump.fun</a><a class="btn sm" target="_blank" rel="noopener" href="${Sol.solscan(sig)}">Transaction</a></div>`;
  } catch (err) { say(m, err.message, 'warn'); }
});

// ---------------------------------------------------------------- trade (Jupiter, PumpPortal for curve coins)
const SOLM = 'So11111111111111111111111111111111111111112';
let tok = null, side = 'buy', tq = null;
$('#tokForm').addEventListener('submit', async e => {
  e.preventDefault(); const q = $('#tokIn').value.trim(), m = $('#tradeMsg');
  if (!q) return;
  try {
    say(m, 'Looking it up…');
    const r = await api('search', { q: '&q=' + encodeURIComponent(q) });
    tok = r.tokens && r.tokens[0]; if (!tok) throw new Error('Nothing found for that.');
    say(m, '');
    $('#tokOut').innerHTML = `<div class="asset on" style="cursor:default"><b>${tok.icon ? `<img src="/api/l2p?a=icon&u=${encodeURIComponent(tok.icon)}" alt="" style="width:20px;height:20px;border-radius:50%;vertical-align:-4px;margin-right:8px">` : ''}${esc(tok.symbol)} <span class="small">${esc(tok.name)}</span></b><span class="p">${usd(tok.price)}</span><small>${esc(Sol.short(tok.id))}${tok.launchpad ? ' · ' + esc(tok.launchpad) : ''}${tok.verified ? ' · verified' : ''}</small><span class="l">${tok.mcap ? 'mcap ' + usd(tok.mcap) : ''}${tok.liq ? ' · liq ' + usd(tok.liq) : ''}</span></div>`;
    $('#tradeBox').hidden = false; tq = null; $('#tGo').disabled = true; $('#tQOut').innerHTML = '';
  } catch (err) { say(m, err.message, 'warn'); }
});
$('#tradeBox').addEventListener('click', e => {
  const c = e.target.closest('[data-side]'); if (!c) return;
  side = c.dataset.side; $$('#tradeBox [data-side]').forEach(x => x.classList.toggle('on', x === c));
  $('#tAmtL').textContent = side === 'buy' ? 'Spend (SOL)' : 'Sell (% of the ghost’s balance)'; $('#tAmt').placeholder = side === 'buy' ? '0.1' : '100';
  tq = null; $('#tGo').disabled = true; $('#tQOut').innerHTML = '';
});
async function tokenBalance(owner, mint) {
  const r = await Sol.rpc('getTokenAccountsByOwner', [owner, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }]);
  return (r.value || []).reduce((a, x) => a + BigInt(x.account.data.parsed.info.tokenAmount.amount), 0n);
}
async function jupQuote(inputMint, outputMint, amount) { return api('jq', { q: `&in=${inputMint}&out=${outputMint}&amt=${amount}&bps=150` }); }
async function jupSwap(quote, key) {
  const r = await api('jswap', { body: { quoteResponse: quote, userPublicKey: key.pub } });
  const { tx } = Sol.signSerialized(Sol.b64d(r.tx), [key]);
  const sig = await Sol.send(tx); await Sol.confirm(sig, 90000); return sig;
}
$('#tQuote').addEventListener('click', async () => {
  const m = $('#tradeMsg');
  try {
    if (!tok) throw new Error('Look a token up first.');
    const g = ghostBy($('#tGhost').value); if (!g) throw new Error('Pick a ghost (L1).');
    let amount;
    if (side === 'buy') { const a = pInt($('#tAmt').value); if (!a) throw new Error('Enter how much SOL to spend.'); amount = BigInt(Math.round(a * 1e9)); }
    else { const pct = Math.min(100, pInt($('#tAmt').value) || 100); const have = await tokenBalance(g.pub, tok.id); if (!have) throw new Error('This ghost holds none of it.'); amount = (have * BigInt(Math.round(pct * 100))) / 10000n; }
    say(m, 'Quoting on Jupiter…');
    try {
      const q = await jupQuote(side === 'buy' ? SOLM : tok.id, side === 'buy' ? tok.id : SOLM, amount.toString());
      tq = { kind: 'jup', q, g };
      const outDec = side === 'buy' ? tok.decimals : 9, outAmt = Number(q.outAmount) / 10 ** outDec;
      $('#tQOut').innerHTML = `<dl class="kv"><dt>You get about</dt><dd>${num(outAmt, outAmt < 1 ? 6 : 2)} ${side === 'buy' ? esc(tok.symbol) : 'SOL'}</dd><dt>Price impact</dt><dd>${(Number(q.priceImpactPct || 0) * 100).toFixed(2)}%</dd><dt>Route</dt><dd>${esc((q.routePlan || []).map(r => r.swapInfo && r.swapInfo.label).filter(Boolean).join(' → ') || 'Jupiter')}</dd></dl>`;
    } catch {
      tq = { kind: 'pump', g, amount };      // a coin Jupiter cannot route yet: PumpPortal trades the pump.fun curve
      $('#tQOut').innerHTML = `<p class="small">Jupiter has no route yet; this trade goes through PumpPortal on the pump.fun curve, with 10% slippage allowed.</p>`;
    }
    say(m, ''); $('#tGo').disabled = false;
  } catch (err) { say(m, err.message, 'warn'); }
});
$('#tGo').addEventListener('click', async () => {
  const m = $('#tradeMsg'); if (!tq) return;
  try {
    say(m, 'Signing in this browser…'); let sig;
    if (tq.kind === 'jup') sig = await jupSwap(tq.q, tq.g);
    else {
      const body = side === 'buy' ? { action: 'buy', publicKey: tq.g.pub, mint: tok.id, denominatedInSol: 'true', amount: Number(tq.amount) / 1e9, slippage: 10, priorityFee: .0002, pool: 'auto' }
        : { action: 'sell', publicKey: tq.g.pub, mint: tok.id, denominatedInSol: 'false', amount: `${Math.min(100, pInt($('#tAmt').value) || 100)}%`, slippage: 10, priorityFee: .0002, pool: 'auto' };
      const r = await api('trade', { body }); const { tx } = Sol.signSerialized(Sol.b64d(r.tx), [tq.g]);
      sig = await Sol.send(tx); await Sol.confirm(sig, 90000);
    }
    m.innerHTML = `Done. <a href="${Sol.solscan(sig)}" target="_blank" rel="noopener">View on Solscan</a>`; m.className = 'msg ok';
    tq = null; $('#tGo').disabled = true; refreshBalances(); stack.pulse();
  } catch (err) { say(m, err.message, 'warn'); }
});

// ---------------------------------------------------------------- earn (live board from Jupiter)
let ASSETS = [], earnKind = 'stock', pick = null, eq = null;
function renderAssets() {
  const list = ASSETS.filter(a => a.k === earnKind);
  $('#assets').innerHTML = list.length ? list.map((a, k) => `<div class="asset${pick && pick.id === a.id ? ' on' : ''}" data-id="${a.id}" style="--d:${k * 50}ms"><b>${esc(a.label)}</b><span class="p">${usd(a.price)}${a.ch != null ? `<i class="${a.ch < 0 ? 'dn' : ''}">${a.ch > 0 ? '+' : ''}${Number(a.ch).toFixed(2)}%</i>` : ''}</span><small>${esc(a.sym)} · ${esc(a.note)}</small><span class="l">${a.liq ? 'liq $' + cmp(a.liq) : '—'}${a.holders ? ' · ' + cmp(a.holders) + ' holders' : ''}</span></div>`).join('') : '<div class="empty">The board could not be read just now.</div>';
}
async function loadAssets() {
  try {
    const r = await api('assets'); ASSETS = r.assets || [];
    $('#earnState').textContent = 'Live from Jupiter';
    const f = id => ASSETS.find(a => a.id === id);
    const spy = f('XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W'), oai = f('PreweJYECqtQwBtpxHL171nL2K6umo692gTm7Q3rpgF'), usdy = f('A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6');
    if (spy) $('#bSpy').textContent = usd(spy.price); if (oai) $('#bOai').textContent = usd(oai.price); if (usdy) $('#bUsdy').textContent = usd(usdy.price);
  } catch { $('#earnState').textContent = 'Board offline'; }
  renderAssets();
}
loadAssets(); setInterval(() => { if (!document.hidden) loadAssets(); }, 90000);
$('#earnTabs').addEventListener('click', e => { const c = e.target.closest('[data-k]'); if (!c) return; earnKind = c.dataset.k; $$('#earnTabs .chip').forEach(x => x.classList.toggle('on', x === c)); renderAssets(); });
$('#assets').addEventListener('click', e => {
  const a = e.target.closest('.asset'); if (!a) return;
  pick = ASSETS.find(x => x.id === a.dataset.id); renderAssets();
  $('#earnBuy').hidden = false; $('#eName').textContent = pick.label; eq = null; $('#eGo').disabled = true; $('#eOut').innerHTML = '';
});
$('#eQuote').addEventListener('click', async () => {
  const m = $('#earnMsg');
  try {
    if (!pick) throw new Error('Pick an asset.'); const g = ghostBy($('#eGhost').value); if (!g) throw new Error('Pick a ghost (L1).');
    const a = pInt($('#eAmt').value); if (!a) throw new Error('Enter how much SOL to spend.');
    say(m, 'Quoting on Jupiter…');
    const q = await jupQuote(SOLM, pick.id, String(Math.round(a * 1e9))); eq = { q, g };
    const out = Number(q.outAmount) / 10 ** pick.dec;
    $('#eOut').innerHTML = `<dl class="kv"><dt>You get about</dt><dd>${num(out, out < 1 ? 6 : 4)} ${esc(pick.sym)}</dd><dt>Worth about</dt><dd>${usd(out * (pick.price || 0))}</dd><dt>Price impact</dt><dd>${(Number(q.priceImpactPct || 0) * 100).toFixed(2)}%</dd></dl>`;
    say(m, ''); $('#eGo').disabled = false;
  } catch (err) { say(m, err.message, 'warn'); }
});
$('#eGo').addEventListener('click', async () => {
  const m = $('#earnMsg'); if (!eq) return;
  try { say(m, 'Signing in this browser…'); const sig = await jupSwap(eq.q, eq.g); m.innerHTML = `Bought. <a href="${Sol.solscan(sig)}" target="_blank" rel="noopener">View on Solscan</a>`; m.className = 'msg ok'; eq = null; $('#eGo').disabled = true; refreshBalances(); }
  catch (err) { say(m, err.message, 'warn'); }
});


// ---------------------------------------------------------------- wallet chip (Wallet Standard), top right
const wBtn = $('#wConnect'), wMenu = $('#wMenu');
async function wRender() {
  const c = WS.connected();
  if (!c) { wBtn.innerHTML = '<span class="dot"></span>Connect wallet'; wBtn.classList.remove('on'); wMenu.hidden = true; return; }
  wBtn.classList.add('on');
  wBtn.innerHTML = `${c.icon ? `<img src="${esc(c.icon)}" alt="">` : '<span class="dot"></span>'}<span>${Sol.short(c.address)}</span><small id="wBal">…</small>`;
  try { const b = await Sol.balance(c.address), el = $('#wBal'); if (el) el.textContent = sol(b) + ' SOL'; } catch { const el = $('#wBal'); if (el) el.textContent = ''; }
}
wBtn.addEventListener('click', async e => {
  e.stopPropagation();
  if (!WS.connected()) { try { await pickWallet(); await wRender(); toast('Connected. Here it only ever pays hop deposit addresses.'); } catch {} return; }
  wMenu.hidden = !wMenu.hidden;
  if (!wMenu.hidden) wMenu.innerHTML = `<div class="wa">${esc(WS.connected().name)}<b>${esc(WS.connected().address)}</b></div><button type="button" data-w="trace">Trace this wallet</button><button type="button" data-w="link">Is it linked to my newest ghost?</button><button type="button" data-w="copy">Copy address</button><button type="button" data-w="off">Disconnect</button>`;
});
wMenu.addEventListener('click', async e => {
  const b = e.target.closest('[data-w]'); if (!b) return; const c = WS.connected(); wMenu.hidden = true; if (!c) return;
  const go = id => { const el = $(id); if (lenis) lenis.scrollTo(el, { offset: -10, duration: 1.2 }); else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
  if (b.dataset.w === 'copy') copy(c.address, 'Address copied');
  if (b.dataset.w === 'trace') { $('#traceIn').value = c.address; go('#toolTrace'); $('#traceForm').requestSubmit(); }
  if (b.dataset.w === 'link') { if (!ghosts.length) { toast('Make a ghost first'); go('#ghost'); return; } $('#linkA').value = c.address; $('#linkB').value = ghosts[ghosts.length - 1].pub; go('#toolLink'); $('#linkForm').requestSubmit(); }
  if (b.dataset.w === 'off') { await WS.disconnect(); wRender(); toast('Disconnected'); }
});
document.addEventListener('click', e => { if (!e.target.closest('#wchip')) wMenu.hidden = true; });

// ---------------------------------------------------------------- find the real spend (a simulated Monero ring)
// Ages are drawn the way Monero's wallet picks decoys: x ~ Gamma(shape 19.28, scale 1/1.61), age = e^x seconds,
// never younger than the 10-block lock. The real spend comes from the same curve, which is the point.
const normal = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
function gamma(k) { const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = normal(); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = Math.random(); if (u < 1 - .0331 * x ** 4 || Math.log(u) < .5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
const RINGCT_AGE = Date.now() / 1000 - Date.UTC(2017, 0, 10) / 1000;   // ring members are RingCT outputs, so none is older than January 2017
const ringAge = () => { for (;;) { const a = Math.exp(gamma(19.28) / 1.61); if (a <= RINGCT_AGE) return Math.max(1200, a); } };
const fmtAge = s => (s < 3600 ? `${Math.round(s / 60)} min` : s < 86400 ? `${(s / 3600).toFixed(s < 36000 ? 1 : 0)} h` : s < 86400 * 60 ? `${(s / 86400).toFixed(s < 864000 ? 1 : 0)} d` : s < 86400 * 730 ? `${Math.round(s / 86400 / 30.4)} mo` : `${(s / 86400 / 365.25).toFixed(1)} y`);
const RING = { real: 0, picked: false, n: 0, hits: 0 };
function newRing() {
  RING.real = Math.floor(Math.random() * 16); RING.picked = false;
  const ages = Array.from({ length: 16 }, ringAge);
  const board = $('#ringBoard');
  board.querySelectorAll('.rt').forEach(el => el.remove());
  ages.forEach((a, k) => board.insertAdjacentHTML('beforeend', `<button class="rt" type="button" data-k="${k}" style="--a:${(k / 16 * 360).toFixed(1)}deg;--i:${k}"><b>#${String(k + 1).padStart(2, '0')}</b><span>${fmtAge(a)}</span></button>`));
  $('#ringC').textContent = '1 of 16'; $('#ringT').textContent = 'is real · pick it';
  board.classList.remove('done'); void board.offsetWidth; board.classList.add('deal');
}
$('#ringBoard').addEventListener('click', e => {
  const b = e.target.closest('.rt'); if (!b || RING.picked) return;
  RING.picked = true; RING.n++; const k = Number(b.dataset.k), hit = k === RING.real; if (hit) RING.hits++;
  b.classList.add('pick'); $(`#ringBoard .rt[data-k="${RING.real}"]`).classList.add('real'); $('#ringBoard').classList.add('done');
  $('#ringC').textContent = hit ? 'Found it' : 'Missed'; $('#ringT').textContent = hit ? 'lucky: 1 in 16' : `it was #${String(RING.real + 1).padStart(2, '0')}`;
  $('#ringScore').innerHTML = `Found <b>${RING.hits}</b> of <b>${RING.n}</b> · ${(RING.hits / RING.n * 100).toFixed(1)}% · chance alone 6.25%`;
  if (!hit) stack.pulse();
  setTimeout(() => { if (RING.picked) newRing(); }, 2200);
});
$('#ringNew').addEventListener('click', newRing);
newRing();

// ---------------------------------------------------------------- launch: a live card of the coin as you type it
let cpT = 0, cpHistFor = '';
function coinPreview() {
  if (!$('#coinPrev')) return;
  const name = $('#lName').value.trim(), sym = $('#lSym').value.trim().toUpperCase(), desc = $('#lDesc').value.trim(), img = $('#lImg').value.trim();
  $('#cpName').textContent = name || 'Your coin'; $('#cpSym').textContent = '$' + (sym || 'TICKER');
  $('#cpDesc').textContent = desc || 'The description shows here as you type.';
  $('#coinPrev').classList.toggle('live', !!(name || sym));
  clearTimeout(cpT);
  cpT = setTimeout(() => {
    const im = $('#cpImg'), src = /^https:\/\/\S{6,}$/.test(img) ? `/api/l2p?a=icon&u=${encodeURIComponent(img)}` : sym ? `/api/l2p?a=img&s=${encodeURIComponent(sym)}` : '';
    if (!src) { im.hidden = true; $('#cpGlyph').hidden = false; return; }
    if (im.getAttribute('src') !== src) { im.onload = () => { im.hidden = false; $('#cpGlyph').hidden = true; }; im.onerror = () => { im.hidden = true; $('#cpGlyph').hidden = false; }; im.src = src; }
  }, 350);
  const g = ghostBy($('#lGhost').value);
  $('#cpCre').textContent = g ? `${g.name} · ${Sol.short(g.pub)}${bal.has(g.pub) ? ' · ' + sol(bal.get(g.pub)) + ' SOL' : ''}` : 'Pick a ghost below';
  if (g && cpHistFor !== g.pub) {
    cpHistFor = g.pub; $('#cpHist').textContent = 'reading…'; $('#cpStamp').hidden = true;
    Sol.rpc('getSignaturesForAddress', [g.pub, { limit: 20 }]).then(r => {
      if (cpHistFor !== g.pub) return; const n = (r || []).length;
      $('#cpHist').textContent = n ? `${n >= 20 ? '20+' : n} transaction${n === 1 ? '' : 's'}` : '0 transactions';
      const st = $('#cpStamp'); st.hidden = false; st.textContent = n <= 1 ? 'No past' : 'Has a past'; st.classList.toggle('bad', n > 1);
    }).catch(() => { if (cpHistFor === g.pub) $('#cpHist').textContent = '—'; });
  }
  if (!g) { cpHistFor = ''; $('#cpHist').textContent = '—'; $('#cpStamp').hidden = true; }
}
['#lName', '#lSym', '#lDesc', '#lImg'].forEach(s => $(s).addEventListener('input', coinPreview));
$('#lGhost').addEventListener('change', coinPreview);
coinPreview();

// ---------------------------------------------------------------- receive: a Solana Pay request into a ghost
let qrLib = null, recv = null;
async function drawQr(text) {
  if (!qrLib) qrLib = (await import('./vendor/qrcode.mjs')).default;
  const q = qrLib(0, 'Q'); q.addData(text); q.make();
  const cv = $('#rQr'), ctx = cv.getContext('2d'), n = q.getModuleCount(), quiet = 2, cell = Math.floor(cv.width / (n + quiet * 2)), off = Math.floor((cv.width - cell * n) / 2);
  ctx.fillStyle = '#f2ede6'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#0a0908';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(off + c * cell, off + r * cell, cell, cell);
  // the layer mark in the middle, on a light square (quartile error correction carries it)
  const s = cell * 7, x = (cv.width - s) / 2, y = (cv.height - s) / 2;
  ctx.fillStyle = '#f2ede6'; ctx.fillRect(x - cell, y - cell, s + cell * 2, s + cell * 2);
  const ctr = [x + s / 2, y + s / 2], h = s * .24, w = s * .42;
  [[.34, '#0a0908'], [.12, '#0a0908'], [-.12, '#f4b728']].forEach(([dy, col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ctr[0], ctr[1] + dy * s - h / 2); ctx.lineTo(ctr[0] + w, ctr[1] + dy * s); ctx.lineTo(ctr[0], ctr[1] + dy * s + h / 2); ctx.lineTo(ctr[0] - w, ctr[1] + dy * s); ctx.closePath(); ctx.fill(); });
}
function stopRecv() { if (recv && recv.timer) clearInterval(recv.timer); recv = null; }
$('#rMake').addEventListener('click', async () => {
  const m = $('#rMsg');
  try {
    const g = ghostBy($('#rGhost').value); if (!g) throw new Error('Make a ghost wallet first (L1).');
    const rawAmt = $('#rAmt').value.trim(), amt = rawAmt ? pInt(rawAmt) : 0; if (rawAmt && !amt) throw new Error('That amount is not a number.');
    const label = $('#rLabel').value.trim().slice(0, 40);
    stopRecv();
    const ref = Sol.newKey().pub;                       // a random key the wallet adds to the payment, so this page can find it
    const qs = [amt ? `amount=${encodeURIComponent(String(+amt.toFixed(9)))}` : '', `reference=${ref}`, label ? `label=${encodeURIComponent(label)}` : ''].filter(Boolean).join('&');
    const url = `solana:${g.pub}?${qs}`;
    await drawQr(url);
    $('#rKv').innerHTML = `<dt>Into</dt><dd>${Sol.short(g.pub)}</dd><dt>Amount</dt><dd>${amt ? num(amt, 4) + ' SOL' : 'the payer chooses'}</dd><dt>Reference</dt><dd>${Sol.short(ref)}</dd>${label ? `<dt>Label</dt><dd>${esc(label)}</dd>` : ''}`;
    $('#rOpen').href = url; $('#rOut').hidden = false; $('#rNext').hidden = true;
    const wait = $('#rWait'); wait.className = 'wait'; $('#rWaitT').textContent = 'Waiting for the payment · checking every 5 s';
    say(m, '');
    recv = { url, ref, ghost: g.pub, start: Date.now(), timer: 0 };
    const check = async () => {
      const r0 = recv; if (!r0 || document.hidden) return;
      if (Date.now() - r0.start > 30 * 60e3) { stopRecv(); $('#rWaitT').textContent = 'Stopped watching after 30 minutes. Make a new request to watch again.'; return; }
      try {
        const s = await Sol.rpc('getSignaturesForAddress', [r0.ref, { limit: 5 }]);
        if (recv !== r0 || !s || !s.length) return;
        const sig = s[s.length - 1].signature; stopRecv();
        wait.className = 'wait paid'; $('#rWaitT').innerHTML = `Paid. <a href="${Sol.solscan(sig)}" target="_blank" rel="noopener">See the payment</a>`;
        $('#rNext').hidden = false; $('#rExit').dataset.g = r0.ghost; stack.coin(); stack.pulse(); refreshBalances(); toast('Payment landed in the ghost');
      } catch {}
    };
    recv.timer = setInterval(check, 5000); setTimeout(check, 1200);
  } catch (err) { say(m, err.message, 'warn'); }
});
$('#rCopy').addEventListener('click', () => recv ? copy(recv.url, 'Payment link copied') : copy($('#rOpen').href, 'Payment link copied'));
$('#rCopyA').addEventListener('click', () => { const g = ghostBy($('#rGhost').value); if (g) copy(g.pub, 'Ghost address copied'); });
$('#rExit').addEventListener('click', () => {
  const pub = $('#rExit').dataset.g;
  setTimeout(() => { $('#routes [data-r="exit"]').click(); if (pub) $('#hopGhost').value = pub; }, 60);
});

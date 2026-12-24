// L2P docs: the living background, the contents highlight, and Try buttons that call the real API.
import { startField } from './field.js?v=5';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
startField($('#field'), { reduced });

const links = $$('.dnav a[href^="#"]'), secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
function spy() {
  let k = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .35) k = i; });
  links.forEach((a, i) => a.classList.toggle('on', i === k));
}
addEventListener('scroll', spy, { passive: true }); spy();

const out = $('#tryOut'), pre = $('#tryPre'), img = $('#tryImg');
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-try]'); if (!b) return;
  const q = b.dataset.try, url = `/api/l2p?a=${q}`, t0 = performance.now();
  out.hidden = false; $('#tryName').textContent = 'GET ' + url; $('#tryMs').textContent = '…'; pre.textContent = ''; img.hidden = true; pre.hidden = false;
  try {
    const r = await fetch(url, { cache: 'no-store' }), ms = Math.round(performance.now() - t0);
    $('#tryMs').textContent = `${r.status} · ${ms} ms`;
    if (b.hasAttribute('data-img')) { const bl = await r.blob(); img.src = URL.createObjectURL(bl); img.hidden = false; pre.hidden = true; }
    else { const j = await r.json(); const s = JSON.stringify(j, null, 2); pre.textContent = s.length > 4000 ? s.slice(0, 4000) + '\n…' : s; }
  } catch (err) { $('#tryMs').textContent = 'failed'; pre.textContent = String(err.message || err); }
  out.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
});

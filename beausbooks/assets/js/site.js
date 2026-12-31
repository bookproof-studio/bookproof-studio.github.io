/* ============================================================
   BeausBooks.com settings: everything the site owner may want
   to change lives here.
   ============================================================ */
const BEAU = {
  email: 'info@BeausBooks.com',
  // Form service address (for sign-ups and contact forms). Leave empty to
  // open the visitor's mail app with the message filled in instead.
  formEndpoint: '',
  // Amazon links for each format (paste the product page links here)
  amazon: {
    kindle: '',
    paperback: '',
    hardcover: '',
    search: 'https://www.amazon.com/s?k=Which+Way+Beau+Rebecca+Ann+Stewart'
  },
  // Signed copies sold on this site (prices in US dollars)
  signed: {
    paperback: { name: 'Signed Paperback', price: 17.99, square: '' },
    hardcover: { name: 'Signed Hardcover', price: 27.99, square: '' }
  },
  shipping: [
    { id: 'us', name: 'USA · Standard (5–8 business days)', price: 4.99 },
    { id: 'usp', name: 'USA · Priority (2–3 business days)', price: 9.99 },
    { id: 'intl', name: 'International (10–20 business days)', price: 19.99 }
  ],
  // Free US shipping when this many copies (or more) are in one order. 0 = off
  freeShipFrom: 3,
  // Book 2 release date for the countdown (YYYY-MM-DD). Empty = hide countdown
  book2Date: ''
};

/* ------------------------------------------------------------ */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => '$' + n.toFixed(2);
let toastT;
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3800); }
function confetti() {
  const cols = ['#E8792B', '#D7322B', '#F2B134', '#1E3F7A', '#5C9E3C'];
  for (let i = 0; i < 70; i++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[i % 5]; d.style.animationDelay = Math.random() * .6 + 's'; d.style.borderRadius = Math.random() > .5 ? '50%' : '2px'; document.body.appendChild(d); setTimeout(() => d.remove(), 3400); }
}

/* nav */
$('.menu')?.addEventListener('click', e => { const n = $('.nav'); n.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', n.classList.contains('open')); });
$$('.nav .more>button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded', b.parentElement.classList.contains('open')); }));
document.addEventListener('click', () => $$('.nav .more').forEach(m => m.classList.remove('open')));

/* falling leaves */
$$('.leafy').forEach(h => {
  const cols = ['#E8792B', '#D7322B', '#F2B134', '#8E3B8C'];
  for (let k = 0; k < 9; k++) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('aria-hidden', 'true'); s.classList.add('leaf'); s.style.cssText = `width:${14 + Math.random() * 16}px;left:${Math.random() * 100}%;top:-30px;animation-delay:${-Math.random() * 14}s;animation-duration:${10 + Math.random() * 8}s`; s.innerHTML = `<path d="M10 1C15 5 17 11 10 19 3 11 5 5 10 1Z" fill="${cols[k % 4]}"/>`; h.appendChild(s); }
});

/* lightbox */
const lb = $('#lb');
if (lb) {
  $$('[data-zoom]').forEach(i => i.addEventListener('click', () => { lb.querySelector('img').src = i.dataset.zoom || i.src; lb.querySelector('img').alt = i.alt || ''; lb.classList.add('on'); }));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('x')) lb.classList.remove('on'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('on'); });
}

/* Amazon buttons */
$$('[data-amazon]').forEach(a => { const u = BEAU.amazon[a.dataset.amazon] || BEAU.amazon.search; a.href = u; a.target = '_blank'; a.rel = 'noopener'; });
$$('[data-mail]').forEach(a => { a.href = 'mailto:' + BEAU.email; a.textContent = a.textContent || BEAU.email; });

/* video */
$$('.vbox').forEach(v => { const vid = v.querySelector('video'); v.querySelector('.play')?.addEventListener('click', () => { v.classList.add('on'); vid.controls = true; vid.play(); }); });

/* forms: sign-up, contact, school quote */
async function sendForm(f) {
  const data = Object.fromEntries(new FormData(f).entries());
  data._subject = f.dataset.subject || 'BeausBooks.com message';
  if (BEAU.formEndpoint) {
    try { const r = await fetch(BEAU.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) }); return r.ok; } catch (e) { return false; }
  }
  const body = Object.entries(data).filter(([k]) => k !== '_subject').map(([k, v]) => `${k}: ${v}`).join('\n');
  location.href = `mailto:${BEAU.email}?subject=${encodeURIComponent(data._subject)}&body=${encodeURIComponent(body)}`;
  return true;
}
$$('form[data-subject]').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault(); const ok = await sendForm(f);
  const box = f.parentElement.querySelector('.ok');
  if (ok && box) { f.style.display = 'none'; box.classList.add('on'); if (f.dataset.confetti) confetti(); }
  else if (!ok) toast('Something went wrong. Please try again, or write to ' + BEAU.email);
}));

/* flipbook */
$$('.flip').forEach(fb => {
  const pages = fb.dataset.pages.split(','), L = $('.L', fb), R = $('.R', fb), cnt = $('.count', fb);
  let i = 0; const single = () => matchMedia('(max-width:600px)').matches;
  function show() {
    const step = single() ? 1 : 2;
    i = Math.max(0, Math.min(i, pages.length - 1)); if (!single() && i % 2) i--;
    L.style.opacity = R.style.opacity = 0;
    setTimeout(() => { L.src = `assets/img/pages/p${pages[i]}.jpg`; R.src = pages[i + 1] ? `assets/img/pages/p${pages[i + 1]}.jpg` : 'assets/img/back.jpg'; L.dataset.zoom = L.src; R.dataset.zoom = R.src; L.style.opacity = R.style.opacity = 1; }, 180);
    cnt.textContent = single() ? `Page ${i + 1} of ${pages.length}` : `Pages ${i + 1}–${Math.min(i + 2, pages.length)} of ${pages.length}`;
  }
  $('.prev', fb).addEventListener('click', () => { i -= single() ? 1 : 2; show(); });
  $('.next', fb).addEventListener('click', () => { i += single() ? 1 : 2; if (i >= pages.length) i = 0; show(); });
  [L, R].forEach(im => im.addEventListener('click', () => { if (lb) { lb.querySelector('img').src = im.src; lb.classList.add('on'); } }));
  let sx = 0; fb.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
  fb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) { i += (dx < 0 ? 1 : -1) * (single() ? 1 : 2); if (i >= pages.length) i = 0; show(); } });
  addEventListener('resize', show); show();
});

/* shop */
const shop = $('#shop');
if (shop) {
  const st = { fmt: 'paperback', qty: 1, ship: BEAU.shipping[0].id };
  $$('[data-price]', shop).forEach(el => el.textContent = money(BEAU.signed[el.dataset.price].price));
  const shipBox = $('#shipopts');
  shipBox.innerHTML = BEAU.shipping.map((s, k) => `<label><span><input type="radio" name="ship" value="${s.id}" ${k ? '' : 'checked'}> ${s.name}</span><b data-ship="${s.id}">${money(s.price)}</b></label>`).join('');
  function calc() {
    const p = BEAU.signed[st.fmt]; const sub = p.price * st.qty;
    const s = BEAU.shipping.find(x => x.id === st.ship); let sh = s.price;
    const free = BEAU.freeShipFrom && st.qty >= BEAU.freeShipFrom && st.ship === 'us';
    if (free) sh = 0;
    $('#s-item').textContent = `${st.qty} × ${p.name}`; $('#s-sub').textContent = money(sub);
    $('#s-ship').textContent = free ? 'FREE' : money(sh); $('#s-tot').textContent = money(sub + sh);
    $('#s-free').textContent = BEAU.freeShipFrom ? (free ? '🎉 Free US standard shipping applied!' : `Free US standard shipping on ${BEAU.freeShipFrom}+ signed copies.`) : '';
    $$('.prod', shop).forEach(x => x.classList.toggle('sel', x.dataset.fmt === st.fmt));
  }
  $$('.prod', shop).forEach(x => x.addEventListener('click', () => { st.fmt = x.dataset.fmt; x.querySelector('input').checked = true; calc(); }));
  const q = $('#qty'); $('#minus').onclick = () => { q.value = Math.max(1, +q.value - 1); q.dispatchEvent(new Event('input')); };
  $('#plus').onclick = () => { q.value = Math.min(25, +q.value + 1); q.dispatchEvent(new Event('input')); };
  q.addEventListener('input', () => { st.qty = Math.max(1, Math.min(25, parseInt(q.value) || 1)); calc(); });
  shipBox.addEventListener('change', e => { st.ship = e.target.value; calc(); });
  $('#checkout').addEventListener('click', () => {
    const p = BEAU.signed[st.fmt]; const ded = $('#dedname').value.trim(), msg = $('#dedmsg').value.trim();
    const note = `Signed ${st.fmt} x${st.qty}${ded ? ' · Sign to: ' + ded : ''}${msg ? ' · Note: ' + msg : ''}`;
    try { navigator.clipboard && navigator.clipboard.writeText(note); } catch (e) { }
    if (p.square) { toast('Opening secure Square checkout… Your signing details are copied, paste them in the note box.'); setTimeout(() => window.open(p.square, '_blank', 'noopener'), 900); }
    else toast('Secure Square checkout opens here once the shop goes live.');
  });
  calc();
}

/* map */
const mapEl = $('#svmap');
if (mapEl) {
  const localStorageSafe = (op, v) => { try { return op === 'get' ? localStorage.getItem('sv-found') : localStorage.setItem('sv-found', v); } catch (e) { return null; } };
  const P = JSON.parse($('#spots').textContent), found = new Set(JSON.parse(localStorageSafe('get') || '[]'));
  const panel = $('#panel');
  P.forEach((s, k) => {
    const b = document.createElement('button'); b.className = 'spot'; b.style.left = s.x + '%'; b.style.top = s.y + '%'; b.innerHTML = s.icon; b.setAttribute('aria-label', s.name);
    if (found.has(k)) b.classList.add('found');
    b.addEventListener('click', () => {
      $$('.spot', mapEl).forEach(x => x.classList.remove('act')); b.classList.add('act', 'found'); found.add(k); localStorageSafe('set', JSON.stringify([...found]));
      panel.querySelector('.pt').textContent = s.name; panel.querySelector('.pd').textContent = s.text;
      panel.querySelector('.pf').innerHTML = s.fact ? '🐾 <b>Ranger tip:</b> ' + s.fact : '';
      const im = panel.querySelector('.pimg'); im.innerHTML = s.img ? `<img src="assets/img/chars/${s.img}.png" alt="">` : `<div class="ic" style="width:120px;height:120px;font-size:64px;border-radius:30px">${s.icon}</div>`;
      upd(); if (matchMedia('(max-width:920px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    mapEl.appendChild(b);
  });
  function upd() {
    const n = found.size, t = P.length; $('#prog').style.width = (n / t * 100) + '%'; $('#progtxt').textContent = `${n} of ${t} places explored`;
    if (n === t && !$('#win').classList.contains('on')) { $('#win').classList.add('on'); confetti(); }
  }
  $('#resetmap')?.addEventListener('click', () => { found.clear(); localStorageSafe('set', '[]'); $$('.spot', mapEl).forEach(x => x.classList.remove('found', 'act')); $('#win').classList.remove('on'); upd(); });
  upd();
}

/* quiz: which SAR Valley friend are you */
const quiz = $('#quiz');
if (quiz) {
  const R = JSON.parse($('#quizres').textContent); const score = {}; let qi = 0; const qs = $$('.q', quiz), bars = $$('.qbar i', quiz);
  function go() { qs.forEach((q, k) => q.classList.toggle('on', k === qi)); bars.forEach((b, k) => b.classList.toggle('on', k <= qi)); }
  qs.forEach(q => $$('button', q).forEach(b => b.addEventListener('click', () => {
    b.dataset.v.split(' ').forEach(v => score[v] = (score[v] || 0) + 1); qi++;
    if (qi < qs.length) go(); else {
      const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0][0], r = R[best];
      qs.forEach(q => q.classList.remove('on')); $('.qbar', quiz).style.display = 'none';
      const res = $('.result', quiz); res.querySelector('img').src = `assets/img/chars/${best}.png`; res.querySelector('img').alt = r.name;
      res.querySelector('h3').textContent = `You're ${r.name}!`; res.querySelector('p').textContent = r.text; res.classList.add('on'); confetti();
    }
  })));
  $('#again')?.addEventListener('click', () => { qi = 0; for (const k in score) delete score[k]; $('.result', quiz).classList.remove('on'); $('.qbar', quiz).style.display = 'flex'; go(); });
  go();
}

/* activity filter */
$$('.chips').forEach(ch => ch.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; $$('button', ch).forEach(x => x.classList.toggle('on', x === b));
  const f = b.dataset.f; $$('[data-cat]').forEach(c => c.style.display = (f === 'all' || c.dataset.cat.includes(f)) ? '' : 'none');
}));

/* countdown */
const cd = $('#countdown');
if (cd) {
  if (!BEAU.book2Date) cd.style.display = 'none';
  else { const end = new Date(BEAU.book2Date + 'T00:00:00'); const tick = () => { let s = Math.max(0, (end - new Date()) / 1000); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); cd.innerHTML = `<div><b>${d}</b>days</div><div><b>${h}</b>hours</div><div><b>${m}</b>minutes</div>`; }; tick(); setInterval(tick, 30000); }
}

/* share */
$$('[data-share]').forEach(b => b.addEventListener('click', async () => {
  const d = { title: document.title, text: b.dataset.share, url: location.origin + location.pathname };
  if (navigator.share) { try { await navigator.share(d); } catch (e) { } } else { try { await navigator.clipboard.writeText(d.url); toast('Link copied! Share it with a friend.'); } catch (e) { toast(d.url); } }
}));
$('#year') && ($('#year').textContent = new Date().getFullYear());

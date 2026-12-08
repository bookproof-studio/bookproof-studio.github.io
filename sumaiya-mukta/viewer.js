/* Book preview: flip-book, full wrap cover and eBook screens. Data: window.SP_WORK */
(() => {
  const W = window.SP_WORK || [];
  const dlg = document.getElementById('viewer');
  if (!dlg) return;
  const $ = s => dlg.querySelector(s);
  const stage = $('.vstage'), tabs = $('.vtabs'), nav = $('.vnav'), cnt = $('#vc');
  let book = null, pf = null, tab = 'flip', rz;

  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const img = (p, alt) => { const i = new Image(); i.src = p.src; i.width = p.w; i.height = p.h; i.alt = alt; i.decoding = 'async'; return i; };

  function killFlip() { if (pf) { try { pf.destroy(); } catch (_) {} pf = null; } }

  function flip() {
    killFlip(); stage.innerHTML = '';
    const w = book, first = w.pages[0] || { w: w.cw, h: w.ch }, ratio = first.w / first.h;
    const box = stage.getBoundingClientRect(), narrow = box.width < 700;
    let ph = box.height - 8, pw = ph * ratio;
    const maxW = narrow ? box.width - 8 : (box.width - 16) / 2;
    if (pw > maxW) { pw = maxW; ph = pw / ratio; }
    pw = Math.floor(pw); ph = Math.floor(ph);
    const holder = el('div', 'flipwrap'); stage.appendChild(holder);
    const host = el('div'); holder.appendChild(host);
    const pages = [];
    const pg = (child, cls) => { const d = el('div', 'fpage ' + (cls || '')); d.appendChild(child); pages.push(d); return d; };
    const cov = pg(img({ src: w.cover, w: w.cw, h: w.ch }, 'Cover of ' + w.title), 'hard');
    cov.dataset.density = 'hard';
    // Real book order: cover alone on the right, inside cover on the left, odd pages on the right, even pages on the left.
    const gap = t => el('div', 'fgap', t ? '<span>' + t + '</span>' : '');
    if (!narrow) pg(gap(''), 'inside');
    let prev = 0;
    w.pages.forEach((p, i) => {
      const m = /p(\d+)\.\w+$/.exec(p.src), n = m ? +m[1] : prev + 1;
      if (!narrow) {
        const wantRight = n % 2 === 1, isRight = pages.length % 2 === 0;
        if (wantRight !== isRight) pg(gap(n - prev > 1 && prev ? '\u2026 pages skipped in this sample \u2026' : ''), 'filler');
      }
      pg(img(p, 'Page ' + n + ' of ' + w.title));
      prev = n;
    });
    const end = el('div', 'fend', '<b>End of sample</b><span>' + w.pages.length + ' sample pages shown. The full book belongs to its author.</span>');
    pg(end, 'endpg');
    if (!narrow && pages.length % 2 === 0) pg(gap(''), 'inside');
    let bk;
    if (w.wrap) { bk = el('div', 'fbackimg'); bk.style.backgroundImage = 'url(' + w.wrap.src + ')'; bk.setAttribute('role', 'img'); bk.setAttribute('aria-label', 'Back cover of ' + w.title); }
    else bk = el('div', 'fend', '<b>' + w.title.replace(/</g, '&lt;') + '</b><span>' + (w.formats || []).join(' \u00b7 ') + '</span>');
    const back = pg(bk, 'hard backc');
    back.dataset.density = 'hard';
    if (!window.St || !St.PageFlip) { // library not loaded: simple fallback
      holder.className = 'flipfallback'; pages.forEach(p => holder.appendChild(p)); host.remove(); nav.hidden = true; return;
    }
    pf = new St.PageFlip(host, { width: pw, height: ph, size: 'fixed', showCover: true, usePortrait: narrow, autoSize: false,
      maxShadowOpacity: .45, mobileScrollSupport: false, flippingTime: 700, startZIndex: 2 });
    pf.loadFromHTML(pages);
    const upd = () => { const i = pf.getCurrentPageIndex(), n = pf.getPageCount(); cnt.textContent = (i === 0 ? 'Cover' : (i + 1) + ' / ' + n); };
    pf.on('flip', upd); upd(); nav.hidden = false;
  }

  function wrap() {
    killFlip(); stage.innerHTML = ''; nav.hidden = true;
    const f = el('figure', 'wrapfig');
    const im = img(book.wrap, 'Full wrap cover of ' + book.title + ': back, spine and front'), cap = el('figcaption', '', '<span>Back cover</span><span>Spine</span><span>Front cover</span>');
    const fit = () => { cap.style.width = im.clientWidth + 'px'; };
    im.onload = fit; f.appendChild(im); f.appendChild(cap); setTimeout(fit, 60);
    stage.appendChild(f);
  }

  function ebook() {
    killFlip(); stage.innerHTML = ''; nav.hidden = true;
    const e = book.ebook, row = el('div', 'erow' + (e.fixed ? ' fixed' : ''));
    e.pages.forEach((p, i) => { const ph = el('div', 'phone'), sc = el('div', 'scr'); sc.appendChild(img(p, 'eBook screen ' + (i + 1) + ' of ' + book.title)); ph.appendChild(sc); row.appendChild(ph); });
    stage.appendChild(row);
    stage.appendChild(el('p', 'enote', e.fixed ? 'Fixed-layout Kindle eBook: every page keeps its artwork and text placement.' : 'Reflowable Kindle / EPUB eBook, shown on a phone screen. Text resizes on any device.'));
  }

  function show(t) {
    tab = t; tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
    ({ flip, wrap, ebook })[t]();
  }

  function open(slug) {
    const w = W.find(x => x.slug === slug); if (!w) return;
    book = w;
    $('#vt').textContent = w.title; $('#vs').textContent = w.kind + ' · ' + w.spec;
    $('#vchips').innerHTML = (w.formats || []).concat(w.platforms || []).map(x => '<span>' + x + '</span>').join('');
    const T = [['flip', 'Flip the book']].concat(w.wrap ? [['wrap', 'Full cover']] : []).concat(w.ebook ? [['ebook', 'eBook']] : []);
    tabs.innerHTML = T.map(([k, n]) => '<button role="tab" data-t="' + k + '">' + n + '</button>').join('');
    tabs.hidden = T.length < 2;
    tabs.querySelectorAll('button').forEach(b => b.onclick = () => show(b.dataset.t));
    if (!dlg.open) dlg.showModal();
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => show('flip'));
    history.replaceState(null, '', '#' + slug);
  }

  nav.querySelector('[data-d="-1"]').onclick = () => pf && pf.flipPrev();
  nav.querySelector('[data-d="1"]').onclick = () => pf && pf.flipNext();
  dlg.addEventListener('keydown', e => { if (!pf) return; if (e.key === 'ArrowRight') pf.flipNext(); if (e.key === 'ArrowLeft') pf.flipPrev(); });
  $('.vx').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { killFlip(); stage.innerHTML = ''; document.documentElement.style.overflow = ''; history.replaceState(null, '', location.pathname + location.search); });
  addEventListener('resize', () => { if (!dlg.open || tab !== 'flip') return; clearTimeout(rz); rz = setTimeout(flip, 200); });
  document.querySelectorAll('[data-book]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); open(a.dataset.book); }));
  const start = () => { if (location.hash && W.some(x => x.slug === location.hash.slice(1))) open(location.hash.slice(1)); };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();

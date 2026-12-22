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

  /* Page-turn sound, made in the browser (no audio file). The choice is remembered on this device. */
  const plat = w => { const p = w.platforms || []; return p.includes('KDP') ? 'Amazon KDP' + (p.includes('IngramSpark') ? ' and IngramSpark' : p.includes('Lulu') ? ' and Lulu' : '') : p.includes('IngramSpark') ? 'IngramSpark' : p.includes('Lulu') ? 'Lulu' : 'print'; };
  let snd = true, ac = null, buf = null;
  try { snd = localStorage.getItem('flipSound') !== 'off'; } catch (_) {}
  const wake = () => { if (!snd) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (_) {} };
  function rustle(hard) {
    if (!snd) return; wake(); if (!ac) return;
    const sr = ac.sampleRate, t = ac.currentTime + .01, len = hard ? .34 : .46;
    if (!buf) { buf = ac.createBuffer(1, sr, sr); const d = buf.getChannelData(0); let g = 1; for (let i = 0; i < d.length; i++) { if (i % 90 === 0) g = .35 + Math.random() * .65; d[i] = (Math.random() * 2 - 1) * g; } }
    const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), v = ac.createGain();
    n.buffer = buf; n.playbackRate.value = .85 + Math.random() * .3;
    hp.type = 'highpass'; hp.frequency.value = hard ? 250 : 700;
    bp.type = 'bandpass'; bp.Q.value = .7; bp.frequency.setValueAtTime(hard ? 900 : 1700, t); bp.frequency.linearRampToValueAtTime(hard ? 1500 : 4200, t + len * .5); bp.frequency.linearRampToValueAtTime(hard ? 500 : 1500, t + len);
    v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(.16, t + len * .22); v.gain.linearRampToValueAtTime(.09, t + len * .55); v.gain.linearRampToValueAtTime(.2, t + len * .72); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    n.connect(hp); hp.connect(bp); bp.connect(v); v.connect(ac.destination); n.start(t, Math.random() * .4, len + .05);
    const o = ac.createOscillator(), og = ac.createGain(), e = t + len * .74; // soft landing of the page
    o.frequency.setValueAtTime(hard ? 120 : 170, e); o.frequency.exponentialRampToValueAtTime(60, e + .09);
    og.gain.setValueAtTime(.0001, e); og.gain.linearRampToValueAtTime(hard ? .16 : .05, e + .008); og.gain.exponentialRampToValueAtTime(.0001, e + .11);
    o.connect(og); og.connect(ac.destination); o.start(e); o.stop(e + .13);
  }
  const sb = el('button', 'vsnd'); sb.type = 'button';
  const paintS = () => { sb.setAttribute('aria-pressed', snd); sb.setAttribute('aria-label', snd ? 'Page sound on. Turn off' : 'Page sound off. Turn on'); sb.title = snd ? 'Sound on' : 'Sound off';
    sb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>' + (snd ? '<path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a7.8 7.8 0 010 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>') + '</svg>'; };
  paintS(); nav.appendChild(sb);
  sb.onclick = () => { snd = !snd; try { localStorage.setItem('flipSound', snd ? 'on' : 'off'); } catch (_) {} paintS(); rustle(); };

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
      pg(img(p, 'Page ' + n + ' of ' + w.title + ', ' + w.kind.toLowerCase() + ' interior formatted for ' + plat(w)));
      prev = n;
    });
    const end = el('div', 'fend', '<b>End of sample</b><span>' + w.pages.length + ' sample pages shown. The full book belongs to its author.</span>');
    pg(end, 'endpg');
    if (!narrow && pages.length % 2 === 0) pg(gap(''), 'inside');
    let bk;
    const bw = w.wrap || w.wraphc;
    if (bw) { bk = el('div', 'fbackimg'); bk.style.backgroundImage = 'url(' + bw.src + ')'; bk.setAttribute('role', 'img'); bk.setAttribute('aria-label', 'Back cover of ' + w.title); }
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
    pf.on('changeState', e => { if (e.data === 'flipping') { const i = pf.getCurrentPageIndex(); rustle(i === 0 || i >= pf.getPageCount() - 2); } });
    pf.on('flip', upd); upd(); nav.hidden = false;
  }

  function wrap(key) {
    const W0 = book[key || 'wrap'];
    killFlip(); stage.innerHTML = ''; nav.hidden = true;
    const f = el('figure', 'wrapfig');
    const im = img(W0, 'Full wrap cover of ' + book.title + ': back, spine and front'), cap = el('figcaption', '', '<span>Back cover</span><span>Spine</span><span>Front cover</span>');
    const slim = stage.clientWidth < 700 && stage.clientHeight > stage.clientWidth;
    const fit = () => { cap.style.width = im.clientWidth + 'px'; if (slim) f.scrollLeft = f.scrollWidth; };
    im.onload = fit; f.appendChild(im); f.appendChild(cap); setTimeout(fit, 60);
    stage.appendChild(f);
    if (slim) { im.style.height = Math.floor(Math.min(stage.clientHeight - 44, (stage.clientWidth - 20) * 2 * W0.h / W0.w)) + 'px'; f.classList.add('slide'); f.scrollLeft = f.scrollWidth; stage.appendChild(el('p', 'enote', 'Front cover shown first. Swipe right to see the spine and back.')); }
  }

  function ebook() {
    killFlip(); stage.innerHTML = ''; nav.hidden = true;
    const e = book.ebook, row = el('div', 'erow' + (e.fixed ? ' fixed' : ''));
    const lead = !book.pages.length && !book.nocover ? [{ src: book.cover, w: book.cw, h: book.ch, cov: 1 }] : [];
    lead.concat(e.pages).slice(0, 3).forEach((p, i) => { const ph = el('div', 'phone'), sc = el('div', p.cov ? 'scr scov' : 'scr'); sc.appendChild(img(p, p.cov ? 'eBook cover of ' + book.title : 'Kindle eBook screen of ' + book.title + ', formatted as a ' + (e.fixed ? 'fixed-layout' : 'reflowable') + ' EPUB')); ph.appendChild(sc); row.appendChild(ph); });
    stage.appendChild(row);
    stage.appendChild(el('p', 'enote', e.fixed ? 'Fixed-layout Kindle eBook: every page keeps its artwork and text placement.' : 'Reflowable Kindle / EPUB eBook, shown on a phone screen. Text resizes on any device.'));
  }

  function show(t) {
    tab = t; tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
    ({ flip, wrap: () => wrap('wrap'), wraphc: () => wrap('wraphc'), ebook })[t]();
  }

  function open(slug) {
    const w = W.find(x => x.slug === slug); if (!w) return; wake();
    book = w;
    $('#vt').textContent = w.title; $('#vs').textContent = w.kind + ' · ' + w.spec;
    $('#vchips').innerHTML = (w.formats || []).concat(w.platforms || []).map(x => '<span>' + x + '</span>').join('') + (w.amz || []).map(l => '<a href="' + l.url + '" target="_blank" rel="noopener">' + l.label + ' on Amazon</a>').join('');
    const T = (w.pages.length ? [['flip', 'Flip the book']] : []).concat(w.wrap ? [['wrap', w.wraphc ? 'Paperback cover' : 'Full cover']] : []).concat(w.wraphc ? [['wraphc', w.wrap ? 'Hardcover' : 'Full cover']] : []).concat(w.ebook ? [['ebook', 'eBook']] : []);
    tabs.innerHTML = T.map(([k, n]) => '<button role="tab" data-t="' + k + '">' + n + '</button>').join('');
    tabs.hidden = T.length < 2;
    tabs.querySelectorAll('button').forEach(b => b.onclick = () => show(b.dataset.t));
    if (!dlg.open) dlg.showModal();
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => show(T[0][0]));
    history.replaceState(null, '', '#' + slug);
  }

  nav.querySelector('[data-d="-1"]').onclick = () => pf && pf.flipPrev();
  nav.querySelector('[data-d="1"]').onclick = () => pf && pf.flipNext();
  dlg.addEventListener('keydown', e => { if (!pf) return; if (e.key === 'ArrowRight') pf.flipNext(); if (e.key === 'ArrowLeft') pf.flipPrev(); });
  $('.vx').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { killFlip(); stage.innerHTML = ''; document.documentElement.style.overflow = ''; history.replaceState(null, '', location.pathname + location.search); });
  let lw = innerWidth, lh = innerHeight;
  addEventListener('resize', () => { if (!dlg.open || tab === 'ebook') return; if (innerWidth === lw && Math.abs(innerHeight - lh) < 90) return; // ignore the phone address bar sliding away
    clearTimeout(rz); rz = setTimeout(() => { lw = innerWidth; lh = innerHeight; show(tab); }, 200); });
  document.querySelectorAll('[data-book]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); open(a.dataset.book); }));
  const start = () => { if (location.hash && W.some(x => x.slug === location.hash.slice(1))) open(location.hash.slice(1)); };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();

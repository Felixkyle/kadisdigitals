/* KADIS packages page logic. Replaces the inline block from "// ===== PACKAGES" to "loadPkgs();" in packages.html */
(function () {
  const SUPABASE_URL = 'https://xjaieymgmhberbkbucrh.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
  const LEVELS = ['Essential', 'Standard', 'Premium', 'Professional', 'Enterprise'];
  const OTHER = { slug: '__other', label: 'Other packages', icon: 'fa-box', blurb: '' };
  const WA = 'https://wa.me/2348061379390?text=';
  let CATEGORIES = [
    { slug: 'cctv', label: 'CCTV & Surveillance', icon: 'fa-video', blurb: 'Camera kits supplied, installed and configured for remote viewing.' },
    { slug: 'networking', label: 'Networking & Wi-Fi', icon: 'fa-wifi', blurb: 'Dependable coverage for offices, schools, compounds and event grounds.' },
    { slug: 'solar', label: 'Solar & Power', icon: 'fa-solar-panel', blurb: 'Backup power assessed, sourced and installed by our engineers.' }
  ];
  let PKGS = [], LV = '', QUERY = new URLSearchParams(location.search).get('q') || '', firstRender = true;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = s => Number(String(s || '').replace(/[^\d.]/g, '')) || 0;
  const arr = v => Array.isArray(v) ? v.filter(Boolean) : [];
  const $ = id => document.getElementById(id);

  /* ---- styles for the new parts ---- */
  const st = document.createElement('style');
  st.textContent = `
  .p-lv{display:flex;gap:8px;flex-wrap:wrap;padding:26px 0 0}
  .p-lv button{background:var(--bg-2);border:1px solid var(--line-bright);color:var(--ink-dim);border-radius:100px;padding:8px 16px;font-size:13px;font-weight:700;cursor:pointer;transition:all .2s}
  .p-lv button:hover,.p-lv button.on{border-color:var(--amber);color:var(--ink);background:rgba(217,119,46,.1)}
  .p-lvl{position:absolute;top:12px;left:12px;font-family:'Space Mono';font-size:10.5px;font-weight:700;padding:5px 10px;border-radius:7px;background:var(--moss);color:#12140A}
  .p-feat{display:inline-block;font-size:11.5px;font-weight:800;color:var(--amber-soft);margin-bottom:8px}
  .p-price .from{color:var(--ink-dim);font-size:13px;font-weight:700}
  .p-price .new.q{font-size:20px}
  .p-actions{grid-template-columns:1fr 1.4fr}
  .d-sec{margin-top:18px}.d-sec h4{font-size:12px;font-family:'Space Mono';letter-spacing:.06em;color:var(--amber-soft);text-transform:uppercase;margin-bottom:8px}
  .d-sec p,.d-sec li{font-size:13.5px;color:var(--ink-dim);line-height:1.6}
  .d-sec ul{list-style:disc;padding-left:20px}
  .d-tbl{width:100%;border-collapse:collapse;font-size:12.5px;display:block;overflow-x:auto}
  .d-tbl th{text-align:left;color:var(--ink-dimmer);font-weight:700;padding:6px 10px 6px 0;border-bottom:1px solid var(--line-bright);white-space:nowrap}
  .d-tbl td{color:var(--ink-dim);padding:7px 10px 7px 0;border-bottom:1px solid var(--line)}
  .d-meta{display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;font-size:13px;color:var(--ink-dim)}.d-meta b{color:var(--ink)}
  #dModal .modal{max-width:620px;text-align:left}#dModal .modal h3{text-align:left;padding-right:36px}
  .p-tabs .tab-arrow{position:absolute;top:0;bottom:0;width:56px;border:0;margin:0;padding:0;cursor:pointer;z-index:5;display:flex;align-items:center;color:var(--amber-soft);font-size:15px;opacity:0;pointer-events:none;transition:opacity .2s}
  .p-tabs .tab-arrow.show{opacity:1;pointer-events:auto}
  .p-tabs .tab-arrow.left{left:0;justify-content:flex-start;padding-left:8px;background:linear-gradient(90deg,#0B0C0F 35%,rgba(11,12,15,0))}
  .p-tabs .tab-arrow.right{right:0;justify-content:flex-end;padding-right:8px;background:linear-gradient(270deg,#0B0C0F 35%,rgba(11,12,15,0))}
  .p-tabs .tab-arrow span{width:30px;height:30px;border-radius:50%;background:var(--bg-3);border:1px solid var(--amber);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.5)}
  .p-tabs .tab-arrow.right span{animation:tabPulse 1.8s ease-in-out infinite}
  @keyframes tabPulse{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}
  @media (prefers-reduced-motion:reduce){.p-tabs .tab-arrow.right span{animation:none}}`;
  document.head.appendChild(st);

  /* ---- details popup + level chips (injected) ---- */
  document.body.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="dModal"><div class="modal"><button class="modal-close" aria-label="Close" data-x>✕</button><div id="dBody"></div></div></div>`);
  $('dModal').addEventListener('click', e => { if (e.target === $('dModal') || e.target.hasAttribute('data-x')) closeDetails(); });
  const main = $('root');
  main.insertAdjacentHTML('beforebegin', '<div class="wrap p-lv" id="lv"></div>');

  /* ---- data ---- */
  async function sbGet(path) {
    const r = await fetch(SUPABASE_URL + '/rest/v1/' + path, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY } });
    if (!r.ok) throw 0; return r.json();
  }
  async function loadPkgs() {
    try {
      const c = await sbGet('package_categories?active=eq.true&order=sort_order.asc,id.asc');
      if (c.length) CATEGORIES = c.map(x => ({ slug: x.slug, label: x.label, icon: x.icon || 'fa-box', blurb: x.blurb || '' }));
    } catch (e) { }
    try {
      const d = await sbGet('install_packages?active=eq.true&order=sort_order.asc,id.asc');
      const rank = p => { const i = LEVELS.indexOf(p.level); return i < 0 ? 99 : i; };
      PKGS = d.map((p, n) => ({ p, n })).sort((a, b) => (!!b.p.featured - !!a.p.featured) || (rank(a.p) - rank(b.p)) || (a.n - b.n)).map(x => x.p);
    } catch (e) { PKGS = []; }
    renderPkgs();
  }

  /* ---- search + level filter ---- */
  function matches(p) {
    if (LV && p.level !== LV) return false;
    if (!QUERY.trim()) return true;
    const cat = (CATEGORIES.find(c => c.slug === p.category) || {}).label || '';
    const eq = arr(p.equipment).map(e => [e.name, e.brand, e.model].join(' ')).join(' ');
    const hay = [p.title, p.description, p.full_description, p.target_customers, p.level, cat, arr(p.features).join(' '), eq, arr(p.tags).join(' ')].join(' ').toLowerCase();
    return QUERY.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w));
  }
  function renderChips() {
    const have = new Set(PKGS.map(p => p.level));
    if (!LEVELS.some(l => have.has(l))) { $('lv').innerHTML = ''; return; }
    $('lv').innerHTML = ['All levels'].concat(LEVELS.filter(l => have.has(l))).map((l, i) => `<button class="${(i === 0 && !LV) || l === LV ? 'on' : ''}" data-l="${i ? l : ''}">${l}</button>`).join('');
    $('lv').querySelectorAll('button').forEach(b => b.onclick = () => { LV = b.dataset.l; renderPkgs(); });
  }

  /* ---- pricing rules ---- */
  const mode = p => (p.pricing_mode === 'from' || p.pricing_mode === 'contact') ? p.pricing_mode : 'fixed';
  const hasPrice = p => !!String(p.price || '').trim();
  const canOrder = p => mode(p) === 'fixed' && hasPrice(p);
  function priceHTML(p) {
    if (mode(p) === 'contact' || !hasPrice(p)) return '<span class="new q">Contact for price</span>';
    if (mode(p) === 'from') return `<span class="from">Starting from</span><span class="new">${esc(p.price)}</span>`;
    return (p.old_price ? `<span class="old">${esc(p.old_price)}</span>` : '') + `<span class="new">${esc(p.price)}</span>`;
  }
  const label = p => p.title || 'Installation package';

  function card(p) {
    const f = arr(p.features), i = PKGS.indexOf(p);
    const save = canOrder(p) ? num(p.old_price) - num(p.price) : 0;
    return `<article class="p-card reveal">
      <div class="p-img">${p.level ? `<span class="p-lvl">${esc(p.level.toUpperCase())}</span>` : (save > 0 ? `<span class="p-badge">SAVE ₦${save.toLocaleString('en-NG')}</span>` : '')}<span class="p-incl">+ INSTALL</span>
        ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(label(p))}" loading="lazy">` : ''}</div>
      <div class="p-body">${p.featured ? '<span class="p-feat">★ Featured package</span>' : ''}
        ${p.title ? `<h3>${esc(p.title)}</h3>` : ''}${p.description ? `<p class="d">${esc(p.description)}</p>` : ''}
        ${f.length ? `<ul>${f.slice(0, 6).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <div class="p-price">${priceHTML(p)}</div>
        <div class="p-actions"><button class="btn-ghost" onclick="pkgDetails(${i})">View details</button>
          ${canOrder(p) ? `<button class="btn-primary" onclick="openPkg(${i})">Order package</button>` : `<button class="btn-primary" onclick="quotePkg(${i})">Request quote</button>`}</div>
      </div></article>`;
  }

  function renderPkgs() {
    const known = new Set(CATEGORIES.map(c => c.slug));
    const cats = CATEGORIES.concat(PKGS.some(p => !known.has(p.category)) ? [OTHER] : []);
    const searching = QUERY.trim().length > 0 || !!LV;
    renderChips();
    $('tabs').innerHTML = cats.map(c => `<a href="#${esc(c.slug)}" data-t="${esc(c.slug)}"><i class="fa-solid ${esc(c.icon)}"></i>${esc(c.label)}</a>`).join('');
    let shown = 0;
    let html = cats.map((c, n) => {
      const items = PKGS.filter(p => (p.category === c.slug || (c === OTHER && !known.has(p.category))) && matches(p));
      if (searching && !items.length) return '';
      shown += items.length;
      return `<section class="p-cat" id="${esc(c.slug)}"><div class="p-cat-head"><div><span class="num">${String(n + 1).padStart(2, '0')} / ${String(cats.length).padStart(2, '0')}</span><h2><i class="fa-solid ${esc(c.icon)}"></i>${esc(c.label)}</h2></div><p>${esc(c.blurb)}</p></div>` +
        (items.length ? `<div class="p-grid">${items.map(card).join('')}</div>` : `<div class="p-empty">New packages coming soon — <a href="https://wa.me/2348061379390" style="color:var(--amber-soft);font-weight:700">ask us on WhatsApp</a>.</div>`) + `</section>`;
    }).join('');
    if (searching && !shown) html = `<div class="p-empty" style="margin-top:40px">No packages match your search. <a href="${WA}${encodeURIComponent('Hello Kadis, I am looking for: ' + (QUERY || LV))}" style="color:var(--amber-soft);font-weight:700">Ask us on WhatsApp</a>.</div>`;
    main.innerHTML = html;
    main.querySelectorAll('.reveal').forEach((el, i) => { el.dataset.idx = i % 3; io.observe(el); });
    main.querySelectorAll('.p-cat').forEach(s => spy.observe(s));
    if (firstRender) {
      firstRender = false;
      if (location.hash) { try { const t = document.querySelector(location.hash); t && setTimeout(() => t.scrollIntoView(), 50); } catch (e) { } }
    }
  }

  /* ---- actions ---- */
  window.openPkg = function (i) {
    const p = PKGS[i];
    $('modalItem').innerHTML = 'You\'re ordering <b style="color:var(--ink)">' + esc(label(p)) + '</b> at <b style="color:var(--amber-soft)">' + esc(p.price) + '</b>. Please transfer to our official account below.';
    $('waLink').href = WA + encodeURIComponent("Hello Kadis, I'd like to order: " + label(p) + " (" + p.price + "). I'm ready to make payment and send the receipt.");
    $('askLink').href = WA + encodeURIComponent('Hello Kadis, I have a question about: ' + label(p));
    closeDetails(); $('payModal').classList.add('open'); document.body.style.overflow = 'hidden';
  };
  window.quotePkg = function (i) {
    const p = PKGS[i];
    window.open(WA + encodeURIComponent('Hello Kadis, I would like a quote for: ' + label(p) + (p.level ? ' (' + p.level + ')' : '') + '. Please advise on site assessment and price.'), '_blank', 'noopener');
  };
  window.askPkg = i => window.open(WA + encodeURIComponent('Hello Kadis, I have a question about: ' + label(PKGS[i])), '_blank', 'noopener');
  window.pkgDetails = function (i) {
    const p = PKGS[i], eq = arr(p.equipment), sec = (h, body) => body ? `<div class="d-sec"><h4>${h}</h4>${body}</div>` : '';
    const list = a => a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const table = eq.length ? `<table class="d-tbl"><tr><th>Item</th><th>Brand</th><th>Model / spec</th><th>Qty</th></tr>${eq.map(e => `<tr><td>${esc(e.name)}</td><td>${esc(e.brand)}</td><td>${esc(e.model)}</td><td>${esc([e.qty, e.unit].filter(Boolean).join(' '))}</td></tr>`).join('')}</table>` : '';
    $('dBody').innerHTML = `<h3>${esc(label(p))}</h3>
      <div class="d-meta">${p.level ? `<span>Level: <b>${esc(p.level)}</b></span>` : ''}<span>Price: <b>${mode(p) === 'from' && hasPrice(p) ? 'From ' + esc(p.price) : (canOrder(p) ? esc(p.price) : 'Contact for price')}</b></span>${p.warranty ? `<span>Warranty: <b>${esc(p.warranty)}</b></span>` : ''}${p.duration ? `<span>Installation: <b>${esc(p.duration)}</b></span>` : ''}</div>
      ${sec('About this package', p.full_description ? `<p>${esc(p.full_description)}</p>` : (p.description ? `<p>${esc(p.description)}</p>` : ''))}
      ${sec('Best for', p.target_customers ? `<p>${esc(p.target_customers)}</p>` : '')}
      ${sec('Equipment', table)}${sec('What\'s included', list(arr(p.features)))}${sec('Optional add-ons', list(arr(p.addons)))}${sec('Not included', list(arr(p.exclusions)))}
      <p class="hint" style="margin-top:18px;font-size:12px;color:var(--ink-dimmer)">Final quantities, cable lengths and price are confirmed after a site assessment.</p>
      <div class="p-actions" style="margin-top:18px">${canOrder(p) ? `<button class="btn-primary" onclick="openPkg(${i})">Order package</button>` : `<button class="btn-primary" onclick="quotePkg(${i})">Request quote</button>`}<button class="btn-ghost" onclick="askPkg(${i})">Ask a question</button></div>`;
    $('dModal').classList.add('open'); document.body.style.overflow = 'hidden';
  };
  function closeDetails() { $('dModal').classList.remove('open'); if (!$('payModal').classList.contains('open')) document.body.style.overflow = ''; }
  window.closePkg = function () { $('payModal').classList.remove('open'); document.body.style.overflow = ''; };
  window.copyAcct = function () {
    const b = $('copyBtn'), d = () => { b.textContent = 'Copied!'; setTimeout(() => b.textContent = 'Copy', 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText('0424528897').then(d); else d();
  };
  window.onSearch = v => { QUERY = v; renderPkgs(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { window.closePkg(); closeDetails(); } });

  /* ---- scroll reveal, tab highlight, fit guard ---- */
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.style.transitionDelay = Math.min(Number(en.target.dataset.idx || 0), 6) * 70 + 'ms'; en.target.classList.add('in-view'); io.unobserve(en.target); }
  }), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el, i) => { el.dataset.idx = i % 4; io.observe(el); });
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) document.querySelectorAll('.p-tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === en.target.id));
  }), { rootMargin: '-35% 0px -55% 0px' });
  function fitGuard() {
    const vw = document.documentElement.clientWidth;
    document.querySelectorAll('main *, .p-hero *, .p-steps *, .cta-band *, footer *, .topbar *, .search-row *').forEach(el => {
      if (el.closest('.p-tabs') || getComputedStyle(el).position === 'fixed') return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > vw + 1) { el.style.maxWidth = '100%'; el.style.boxSizing = 'border-box'; }
    });
  }
  addEventListener('load', () => { fitGuard(); setTimeout(fitGuard, 800); });
  addEventListener('resize', fitGuard);
  /* ---- scroll hint for the category tab bar: arrows, edge fade and one small nudge ---- */
  (function tabHint() {
    const bar = document.querySelector('.p-tabs'), strip = $('tabs');
    if (!bar || !strip) return;
    const mk = (side, text, icon) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tab-arrow ' + side; b.setAttribute('aria-label', text); b.innerHTML = '<span>' + icon + '</span>'; bar.appendChild(b); return b; };
    const left = mk('left', 'Scroll categories left', '‹'), right = mk('right', 'Scroll categories right', '›');
    const update = () => {
      const max = strip.scrollWidth - strip.clientWidth;
      left.classList.toggle('show', strip.scrollLeft > 6);
      right.classList.toggle('show', max > 6 && strip.scrollLeft < max - 6);
    };
    const go = d => strip.scrollBy({ left: d * strip.clientWidth * 0.7, behavior: 'smooth' });
    left.addEventListener('click', () => go(-1));
    right.addEventListener('click', () => go(1));
    strip.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    // keep the highlighted tab in view while the page scrolls
    new MutationObserver(() => {
      const on = strip.querySelector('a.on');
      if (on) strip.scrollTo({ left: on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
      update();
    }).observe(strip, { attributes: true, attributeFilter: ['class'], subtree: true });
    // tabs are drawn after the data loads: refresh the arrows, and nudge once so people see it scrolls
    let nudged = false;
    new MutationObserver(() => {
      update();
      if (!nudged && strip.children.length && strip.scrollWidth > strip.clientWidth + 6 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        nudged = true;
        setTimeout(() => { strip.scrollTo({ left: 70, behavior: 'smooth' }); setTimeout(() => strip.scrollTo({ left: 0, behavior: 'smooth' }), 700); }, 600);
      }
    }).observe(strip, { childList: true });
    update();
  })();
  loadPkgs();
})();
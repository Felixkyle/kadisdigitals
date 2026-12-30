/* =====================================================================
   nav.js  (KADIS site-wide script, load it on EVERY page before </body>)

   1. Menu: "Installation Packages" link + "Training & Staffing" dropdown,
      Installation Packages always placed BEFORE Training & Staffing,
      "Equipment Rentals" shown as "Rentals". Works on the main menu AND
      the phone menu built by responsive.js.
   2. Footer "Services" column: adds "Installation Packages".
   3. Hamburger for pages that hide .nav-links on small screens.
   4. "All Categories" mega menu filled with the live shop categories.
   5. Site-wide brand fixes:
        - E-Franky Global Services Limited  ->  KADIS Digitals Limited
        - "Powered by ..." -> "Powered by KADIS Digitals Limited"
        - old bank account -> GTBank 3006164605, KADIS DIGITALS LIMITED
        - RC number in the footer and in the About section
        - social icons: real brand logos + brand colours (Twitter -> X)
   6. Live product numbers (data-count, category cards, search placeholder).
   7. Homepage "Everything ICT, in one place" = live main categories.
   8. Footer "Latest Blog Updates" = newest 15 published blog posts.
   ===================================================================== */

/* ---------------------------------------------------------------------
   1 + 2. MENU + FOOTER SERVICES
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisNavDone) return;
  window.__kadisNavDone = true;

  var P = '.nav-dropdown.nav-dropdown';
  var CSS = [
    P + '{position:relative;display:inline-flex;align-items:center}',
    P + ' .dd-toggle{background:none;border:0;margin:0;color:inherit;font:inherit;cursor:pointer;padding:8px 0;display:inline-flex;align-items:center}',
    P + ' .dd-toggle:hover{color:#EDEEEC}',
    P + ' .dd-caret{font-size:.7em;margin-left:4px;display:inline-block;transition:transform .2s}',
    P + ' .dd-menu{position:absolute;top:100%;left:0;min-width:200px;display:flex;flex-direction:column;padding:8px 0;background:#0f1722;border:1px solid rgba(255,255,255,.12);border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.5);opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .2s,transform .2s,visibility .2s;z-index:1000}',
    P + ' .dd-menu a{display:block;margin:0;padding:10px 18px;white-space:nowrap;color:#fff;border:0}',
    P + ' .dd-menu a:hover{background:rgba(255,255,255,.08);color:#f08a24;border:0}',
    P + ':hover .dd-menu,' + P + ':focus-within .dd-menu,' + P + '.open .dd-menu{opacity:1;visibility:visible;transform:none}',
    P + ':hover .dd-caret,' + P + '.open .dd-caret{transform:rotate(180deg)}',
    '@media (min-width:901px){',
    '.nav-links.nav-links{gap:clamp(8px,1vw,16px);margin-left:10px}',
    '.nav-links.nav-links > a,.nav-links.nav-links .dd-toggle{white-space:nowrap}',
    '}',
    '@media (max-width:900px){',
    P + '{flex-direction:column;align-items:stretch}',
    P + ' .dd-menu{position:static;display:none;opacity:1;visibility:visible;transform:none;background:transparent;border:0;box-shadow:none;padding:0 0 0 14px}',
    P + '.open .dd-menu{display:flex}',
    '.kadis-mobile-drawer .nav-dropdown .dd-toggle{width:100%;justify-content:space-between;padding:15px 20px;font-size:15px;font-weight:600;color:#EDEEEC;border-bottom:1px solid rgba(255,255,255,.06)}',
    'nav.main-nav .nav-dropdown .dd-toggle{width:100%;justify-content:space-between;padding:14px 2px;font-size:1rem;border-bottom:1px solid var(--border)}',
    '}'
  ].join('');

  var DROPDOWN =
    '<button type="button" class="dd-toggle" aria-haspopup="true">Training &amp; Staffing<span class="dd-caret">▾</span></button>' +
    '<div class="dd-menu">' +
    '<a href="training.html">ICT Training</a>' +
    '<a href="staffing.html">ICT Staffing</a>' +
    '</div>';

  function wrapOf(a) { return a.parentNode && a.parentNode.tagName === 'LI' ? a.parentNode : a; }
  function asItem(node, like) {
    if (like.tagName === 'LI') { var li = document.createElement('li'); li.appendChild(node); return li; }
    return node;
  }
  function inFooter(el) { return el.closest('footer, .foot-col, .foot-links-line, .foot-topics, .dd-menu'); }

  // every menu on the page: the main one + the phone drawer + any other copy
  function findMenus() {
    var roots = [];
    function add(r) { if (r && roots.indexOf(r) < 0 && !inFooter(r)) roots.push(r); }
    add(document.querySelector('.nav-links'));
    add(document.querySelector('nav.main-nav ul'));
    add(document.querySelector('.main-nav'));
    add(document.querySelector('.kadis-mobile-drawer'));
    document.querySelectorAll('a[href="installation.html"], a[href="staffing.html"], a[href="training.html"]').forEach(function (a) {
      if (inFooter(a)) return;
      var r = a.closest('.nav-links, .kadis-mobile-drawer, ul, nav') || a.parentNode;
      if (roots.some(function (x) { return x.contains(r) || r.contains(x); })) return;
      add(r);
    });
    return roots;
  }

  function fix(nav) {
    // 1) Installation Packages link (added if missing, spelling fixed if it says "Installations")
    var have = nav.querySelector('a[href^="packages.html"]');
    if (have) {
      if (/^\s*installations\s+packages\s*$/i.test(have.textContent)) have.textContent = 'Installation Packages';
    } else {
      var pk = document.createElement('a');
      pk.href = 'packages.html';
      pk.textContent = 'Installation Packages';
      var eng = nav.querySelector('a[href="installation.html"]');
      if (eng) {
        var e = wrapOf(eng);
        e.parentNode.insertBefore(asItem(pk, e), e.nextSibling);
      } else {
        var existing = nav.querySelector('.nav-dropdown') ||
          nav.querySelector('a[href="staffing.html"]') ||
          nav.querySelector('a[href="training.html"]');
        if (existing) {
          var x = wrapOf(existing);
          x.parentNode.insertBefore(asItem(pk, x), x);
        }
      }
    }

    // 2) Training & Staffing dropdown (skipped if this menu already has it)
    if (!nav.querySelector('.nav-dropdown')) {
      var staff = nav.querySelector('a[href="staffing.html"]');
      var train = nav.querySelector('a[href="training.html"]');
      var first = staff || train;
      if (first) {
        var f = wrapOf(first);
        var dd = document.createElement('div');
        dd.className = 'nav-dropdown';
        dd.innerHTML = DROPDOWN;
        f.parentNode.insertBefore(asItem(dd, f), f);
        if (staff) wrapOf(staff).remove();
        if (train) wrapOf(train).remove();
      }
    }

    // 3) "Equipment Rentals" (or "Equipment Rental") menu link is shown as just "Rentals"
    nav.querySelectorAll('a').forEach(function (a) {
      if (!/^\s*equipment\s+rentals?\s*$/i.test(a.textContent)) return;
      var done = false;
      a.childNodes.forEach(function (n) {
        if (n.nodeType === 3 && n.nodeValue.trim()) {
          n.nodeValue = done ? '' : n.nodeValue.replace(/equipment\s+rentals?/i, 'Rentals');
          done = true;
        }
      });
      if (!done) a.textContent = 'Rentals';
    });

    // 4) the dropdown toggle must be a real <button>, never a link: responsive.js
    //    rewrites every empty/"#" link to WhatsApp, and ignores buttons
    nav.querySelectorAll('.nav-dropdown .dd-toggle').forEach(function (t) {
      if (t.tagName === 'BUTTON') { t.type = 'button'; return; }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = t.className;
      b.innerHTML = t.innerHTML;
      t.parentNode.replaceChild(b, t);
    });

    // 5) Installation Packages must always come BEFORE Training & Staffing
    var pkgLink = nav.querySelector('a[href^="packages.html"]');
    var ddBox = nav.querySelector('.nav-dropdown');
    if (pkgLink && ddBox) {
      var pw = wrapOf(pkgLink);
      var dw = (ddBox.parentNode && ddBox.parentNode.tagName === 'LI') ? ddBox.parentNode : ddBox;
      if (pw.parentNode === dw.parentNode && (dw.compareDocumentPosition(pw) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        dw.parentNode.insertBefore(pw, dw);
      }
    }
  }

  // footer "Services" column:
  //  - adds "Installation Packages" (once)
  //  - "Security Systems" listed twice -> the second one becomes "ICT Staffing"
  // (safe to run many times)
  function fixFooterServices() {
    document.querySelectorAll('footer .foot-col').forEach(function (col) {
      var h = col.querySelector('h5');
      if (!h || !/^\s*services\s*$/i.test(h.textContent)) return;

      if (!col.querySelector('a[href^="packages.html"]')) {
        var pa = document.createElement('a');
        pa.href = 'packages.html';
        pa.textContent = 'Installation Packages';
        var inst = col.querySelector('a[href="installation.html"]');
        if (inst) inst.parentNode.insertBefore(pa, inst.nextSibling); else col.appendChild(pa);
      }

      var sec = [].filter.call(col.querySelectorAll('a[href="security.html"]'), function (a) { return /security\s+systems/i.test(a.textContent); });
      if (sec.length < 2) return;
      var hasStaff = !!col.querySelector('a[href="staffing.html"]');
      sec.slice(1).forEach(function (a, i) {
        if (hasStaff || i > 0) { a.remove(); return; }
        a.setAttribute('href', 'staffing.html');
        a.textContent = 'ICT Staffing';
      });
    });
  }

  function init() {
    if (!document.getElementById('nav-dd-css')) {
      var st = document.createElement('style');
      st.id = 'nav-dd-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    findMenus().forEach(fix);
    fixFooterServices();
  }

  // one click handler for every dropdown: opens/closes it, closes it on outside clicks
  window.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.nav-dropdown .dd-toggle');
    if (t) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      t.parentElement.classList.toggle('open');
      return;
    }
    document.querySelectorAll('.nav-dropdown.open').forEach(function (d) {
      if (!d.contains(e.target)) d.classList.remove('open');
    });
  }, true);

  function start() {
    init();
    var tm;
    new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(init, 150); })
      .observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ---------------------------------------------------------------------
   3. Hamburger for pages that hide .nav-links on small screens
   (skipped automatically when the page already has one)
   --------------------------------------------------------------------- */
(function () {
  function addBurger() {
    var nav = document.querySelector('nav');
    var links = document.querySelector('nav .nav-links');
    if (!nav || !links) return;
    if (nav.querySelector('#menuToggle, .menu-toggle, [class*="burger"], [class*="hamburger"], [class*="nav-toggle"]')) return;
    if (document.getElementById('nav-burger')) return;

    var st = document.createElement('style');
    st.textContent =
      '#nav-burger{display:none;flex-direction:column;justify-content:center;gap:5px;width:40px;height:40px;background:transparent;border:1px solid rgba(255,255,255,.13);border-radius:10px;cursor:pointer;padding:0 10px;flex-shrink:0}' +
      '#nav-burger span{height:2px;background:#EDEEEC;border-radius:2px;display:block}' +
      '@media (max-width:900px){#nav-burger{display:flex}' +
      'nav .nav-links.mobile-open{display:flex!important;flex-direction:column;align-items:stretch;gap:0;position:absolute;top:100%;left:0;right:0;margin:0;padding:6px 20px 16px;background:#131519;border-bottom:1px solid rgba(255,255,255,.07);max-height:70vh;overflow-y:auto;white-space:normal;z-index:60}' +
      'nav .nav-links.mobile-open>a,nav .nav-links.mobile-open .nav-dropdown>.dd-toggle{padding:14px 2px;border-bottom:1px solid rgba(255,255,255,.07);font-size:15px}}';
    document.head.appendChild(st);

    var b = document.createElement('button');
    b.id = 'nav-burger';
    b.type = 'button';
    b.setAttribute('aria-label', 'Toggle menu');
    b.innerHTML = '<span></span><span></span><span></span>';
    var actions = nav.querySelector('.nav-actions');
    (actions || nav.querySelector('.nav-inner')).appendChild(b);
    b.addEventListener('click', function () { links.classList.toggle('mobile-open'); });
  }
  function start() { setTimeout(addBurger, 400); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ---------------------------------------------------------------------
   4. "All Categories" mega menu: filled with the SAME live categories
   + sub-categories as shop.html. If they cannot be loaded, the links
   already typed in the page stay as a fallback.
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisMegaLive) return;
  window.__kadisMegaLive = true;

  var URL_ = 'https://xjaieymgmhberbkbucrh.supabase.co', KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
  function api(p) {
    return fetch(URL_ + '/rest/v1/' + p, { headers: { apikey: KEY } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }



  function run() {
    var menu = document.getElementById('megaMenu');
    if (!menu || menu.getAttribute('data-live')) return;

    Promise.all([
      api('product_categories?select=id,parent_id,name,slug,sort_order,is_active&order=sort_order.asc&limit=5000'),
      api('products?select=category_ids&is_published=eq.true&limit=5000').catch(function () { return []; })
    ]).then(function (r) {
      var rows = r[0];
      if (!rows || !rows.length) return;

      var by = {}, roots = [], counts = {}, anyAssigned = false;
      rows.forEach(function (x) {
        by[x.id] = { id: x.id, parent_id: x.parent_id, name: x.name, slug: x.slug, o: x.sort_order || 0, on: x.is_active !== false, kids: [], parent: null };
      });
      Object.keys(by).forEach(function (id) {
        var n = by[id];
        if (n.parent_id && by[n.parent_id]) { n.parent = by[n.parent_id]; n.parent.kids.push(n); } else roots.push(n);
      });
      var cmp = function (a, b) { return (a.o - b.o) || a.name.localeCompare(b.name); };
      roots.sort(cmp);
      Object.keys(by).forEach(function (id) { by[id].kids.sort(cmp); });
      (r[1] || []).forEach(function (p) {
        (p.category_ids || []).forEach(function (id) { counts[id] = (counts[id] || 0) + 1; anyAssigned = true; });
      });

      function visible(n) {
        for (var x = n; x; x = x.parent) if (!x.on) return false;
        return !anyAssigned || (counts[n.id] || 0) > 0;
      }
      var link = function (n) { return 'shop.html?c=' + encodeURIComponent(n.slug); };

      var items = [];
      roots.filter(visible).forEach(function (root) {
        var kids = root.kids.filter(visible);
        (kids.length ? kids : [root]).forEach(function (n) { items.push(n); });
      });
      if (!items.length) return;
      var per = Math.ceil(items.length / 4), html = '';
      for (var i = 0; i < items.length; i += per) {
        html += '<div class="mega-col">' + items.slice(i, i + per).map(function (n) {
          return '<a href="' + link(n) + '">' + esc(n.name) + (anyAssigned ? '<small>' + (counts[n.id] || 0) + '</small>' : '') + '</a>';
        }).join('') + '</div>';
      }
      menu.innerHTML = html;
      menu.setAttribute('data-live', '1');
    }).catch(function () { /* keep the typed-in links */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* ---------------------------------------------------------------------
   5. SITE-WIDE BRAND FIXES (company name, bank account, RC, About, social)
   To change anything later, edit ONLY the settings and RULES below.
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisBrandFix) return;
  window.__kadisBrandFix = true;

  /* ===== SETTINGS ===== */
  var COMPANY = 'KADIS Digitals Limited';
  var RC = '9977968';
  var NEW_ACCOUNT = '3006164605';
  var NEW_ACCOUNT_NAME = 'KADIS DIGITALS LIMITED';

  /* ===== TEXT RULES (run top to bottom) ===== */
  var EF = 'E[\\s-]?Franky(?:\\s+Global\\s+Services?(?:\\s+Limit(?:ed)?)?)?';
  var RULES = [
    // bank line: "E-Franky Global Services Limited — GTBank" -> account name in capitals
    [/E[\s-]?Franky\s+Global\s+Services?\s+Limit(?:ed)?(\s*[—–-]\s*GTB)/gi, NEW_ACCOUNT_NAME + '$1'],
    // "Account name: E-Franky ..." -> account name in capitals
    [new RegExp('(Account\\s*Name\\s*[:\\-–]?\\s*)' + EF, 'gi'), '$1' + NEW_ACCOUNT_NAME],
    // old account number -> new (with or without spaces / dashes)
    [/0424[\s-]?528[\s-]?897/g, NEW_ACCOUNT],
    // every other mention (including "Powered by ...") -> KADIS Digitals Limited
    [new RegExp(EF, 'gi'), COMPANY]
  ];

  function applyRules(s) {
    RULES.forEach(function (r) { s = s.replace(r[0], r[1]); });
    return s;
  }

  var ATTRS = ['title', 'alt', 'aria-label', 'placeholder', 'content', 'value', 'data-copy', 'data-clipboard-text', 'data-account'];

  function fixText() {
    // visible text
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n, v;
    while ((n = w.nextNode())) {
      v = applyRules(n.nodeValue);
      if (v !== n.nodeValue) n.nodeValue = v;
    }

    // attributes (copy buttons, tooltips, meta tags ...)
    document.querySelectorAll('[title],[alt],[aria-label],[placeholder],[value],[data-copy],[data-clipboard-text],[data-account],meta[name="description"],meta[property^="og:"]').forEach(function (el) {
      ATTRS.forEach(function (a) {
        var val = el.getAttribute(a);
        if (val) { var nv = applyRules(val); if (nv !== val) el.setAttribute(a, nv); }
      });
    });

    // read-only boxes that hold the account details (people copy from them)
    document.querySelectorAll('input[readonly],textarea[readonly]').forEach(function (el) {
      var val = el.value;
      if (val) { var nv = applyRules(val); if (nv !== val) el.value = nv; }
    });

    // WhatsApp order links that carry the account number / company in their message
    document.querySelectorAll('a[href*="wa.me"][href*="text="]').forEach(function (a) {
      try {
        var h = a.getAttribute('href'), i = h.indexOf('text=');
        var msg = decodeURIComponent(h.slice(i + 5));
        var nm = applyRules(msg);
        if (nm !== msg) a.setAttribute('href', h.slice(0, i + 5) + encodeURIComponent(nm));
      } catch (e) { /* ignore badly encoded links */ }
    });

    var t = applyRules(document.title);
    if (t !== document.title) document.title = t;
  }

  // "Copy account number" buttons: whatever they copy goes through the same rules
  try {
    if (navigator.clipboard && navigator.clipboard.writeText && !navigator.clipboard.__kadis) {
      var _w = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = function (t) { return _w(applyRules(String(t))); };
      navigator.clipboard.__kadis = true;
    }
  } catch (e) { /* clipboard not patchable in this browser */ }

  /* ----- footer: full company name + RC number ----- */
  function fixFooterLegal() {
    document.querySelectorAll('footer .foot-bottom > span:first-child').forEach(function (s) {
      if (s.textContent.indexOf(RC) < 0) {
        s.textContent = s.textContent.replace(/\s*$/, '') + ' · ' + COMPANY + ' (RC ' + RC + ')';
      }
    });
  }

  /* ----- About section (index page): full name + RC ----- */
  function fixAbout() {
    var sec = document.getElementById('about') || document.querySelector('section[id*="about" i]');
    if (!sec || sec.querySelector('.kadis-legal')) return;
    var box = sec.querySelector('.wrap') || sec;
    var p = document.createElement('p');
    p.className = 'kadis-legal';
    p.style.cssText = 'margin-top:18px;font-family:"Space Mono",monospace;font-size:12.5px;letter-spacing:.04em;color:#E8A15E';
    p.textContent = COMPANY + ' · RC: ' + RC;
    box.appendChild(p);
  }

  /* ----- social icons: real brand logos in brand colours ----- */
  // [domain, name, Font Awesome icon, brand colour, hover text colour]
  var BRANDS = [
    ['facebook.com', 'facebook', 'fa-facebook-f', '#1877F2', '#fff'],
    ['instagram.com', 'instagram', 'fa-instagram', '#E4405F', '#fff'],
    ['youtube.com', 'youtube', 'fa-youtube', '#FF0000', '#fff'],
    ['tiktok.com', 'tiktok', 'fa-tiktok', '#FFFFFF', '#000'],
    ['twitter.com', 'x', 'fa-x-twitter', '#FFFFFF', '#000'],   // Twitter is now X
    ['x.com', 'x', 'fa-x-twitter', '#FFFFFF', '#000'],
    ['linkedin.com', 'linkedin', 'fa-linkedin-in', '#0A66C2', '#fff'],
    ['wa.me', 'whatsapp', 'fa-whatsapp', '#25D366', '#fff'],
    ['t.me', 'telegram', 'fa-telegram', '#26A5E4', '#fff']
  ];
  var LABEL = { x: 'X', facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube', tiktok: 'TikTok', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', telegram: 'Telegram' };

  function addSocialAssets() {
    if (!document.getElementById('kadis-fa') && !document.querySelector('link[href*="font-awesome"]')) {
      var l = document.createElement('link');
      l.id = 'kadis-fa'; l.rel = 'stylesheet';
      l.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
      document.head.appendChild(l);
    }
    if (!document.getElementById('kadis-social-css')) {
      var s = document.createElement('style');
      s.id = 'kadis-social-css';
      s.textContent =
        '.social-row a[data-brand]{color:var(--c);font-size:16px}' +
        '.social-row a[data-brand]:hover{background:var(--c);border-color:var(--c);color:var(--on)!important}' +
        '.social-row a[data-brand="instagram"]:hover{background:linear-gradient(45deg,#F58529,#DD2A7B,#8134AF);border-color:transparent}' +
        '.social-row a[data-brand="tiktok"] i{text-shadow:-1.5px -1.5px 0 #25F4EE,1.5px 1.5px 0 #FE2C55}' +
        '.social-row a[data-brand="tiktok"]:hover i{text-shadow:none}';
      document.head.appendChild(s);
    }
  }

  function fixSocial() {
    var links = document.querySelectorAll('.social-row a:not([data-brand])');
    if (!links.length) return;
    addSocialAssets();
    links.forEach(function (a) {
      var host = (a.hostname || '').replace(/^www\./, '').replace(/^web\./, '');
      var b = BRANDS.filter(function (x) { return host === x[0] || host.endsWith('.' + x[0]); })[0];
      if (!b) return;
      a.setAttribute('data-brand', b[1]);
      a.setAttribute('aria-label', LABEL[b[1]]);
      a.setAttribute('title', LABEL[b[1]]);
      a.style.setProperty('--c', b[3]);
      a.style.setProperty('--on', b[4]);
      a.innerHTML = '<i class="fa-brands ' + b[2] + '" aria-hidden="true"></i>';
    });
  }

  /* ----- footer: add X (Twitter) icon if missing ----- */
  var X_URL = 'https://x.com/kadisdigitals';   // <- put your real X link here

  function addX() {
    document.querySelectorAll('.social-row').forEach(function (row) {
      var has = [].some.call(row.querySelectorAll('a'), function (a) {
        return /^(www\.)?(x|twitter)\.com$/.test(a.hostname);
      });
      if (has) return;
      var a = document.createElement('a');
      a.href = X_URL;
      a.target = '_blank';
      a.rel = 'noopener';
      var first = row.querySelector('a');
      if (first) a.className = first.className;
      row.appendChild(a);
    });
  }

  function run() { fixText(); fixFooterLegal(); fixAbout(); addX(); fixSocial(); }

  function start() {
    run();
    var tm;
    new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(run, 200); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();


/* ---------------------------------------------------------------------
   6. LIVE PRODUCT NUMBERS
   - data-count="all" or a category slug  (add data-suffix="+" for "531+")
   - homepage .cat-card: matched by title to the category name
   - search box placeholder "Search 530+ products"
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisCounts) return;
  window.__kadisCounts = true;

  var URL_ = 'https://xjaieymgmhberbkbucrh.supabase.co', KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
  function api(p) {
    return fetch(URL_ + '/rest/v1/' + p, { headers: { apikey: KEY } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function norm(s) { return String(s).toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, ' ').trim(); }

  function run() {
    var els = document.querySelectorAll('[data-count]');
    var cards = document.querySelectorAll('.cat-card');
    var box = document.getElementById('siteSearch');
    if (!els.length && !cards.length && !box) return;

    Promise.all([
      api('product_categories?select=id,parent_id,name,slug&limit=5000'),
      api('products?select=category_ids&is_published=eq.true&limit=5000')
    ]).then(function (r) {
      var cats = r[0], prods = r[1], kids = {}, bySlug = {}, byName = {};
      cats.forEach(function (c) {
        bySlug[c.slug] = c;
        byName[norm(c.name)] = c;
        if (c.parent_id) (kids[c.parent_id] = kids[c.parent_id] || []).push(c.id);
      });
      function ids(id) {
        var out = [id];
        (kids[id] || []).forEach(function (k) { out = out.concat(ids(k)); });
        return out;
      }
      function count(c) {
        var set = ids(c.id);
        return prods.filter(function (p) {
          return (p.category_ids || []).some(function (id) { return set.indexOf(id) > -1; });
        }).length;
      }

      els.forEach(function (el) {
        var key = el.getAttribute('data-count'), n;
        if (key === 'all') n = prods.length;
        else { var c = bySlug[key]; if (!c) return; n = count(c); }
        el.textContent = n + (el.getAttribute('data-suffix') || '');
      });

      cards.forEach(function (card) {
        var h = card.querySelector('h4'), s = card.querySelector('span');
        var c = h && s && byName[norm(h.textContent)];
        if (c) s.textContent = count(c) + ' products';
      });

      if (box && box.placeholder) box.placeholder = box.placeholder.replace(/\d+\+?(?=\s*products)/i, prods.length + '+');
    }).catch(function () { /* keep the typed numbers */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* ---------------------------------------------------------------------
   7. HOMEPAGE "Everything ICT, in one place" cards, built from the live
   MAIN categories (same order as the admin / shop page).
   If loading fails, the typed cards stay.
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisCatCards) return;
  window.__kadisCatCards = true;

  var LIMIT = 100; // how many cards to show

  var URL_ = 'https://xjaieymgmhberbkbucrh.supabase.co', KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
  function api(p) {
    return fetch(URL_ + '/rest/v1/' + p, { headers: { apikey: KEY } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // icon by keyword in the category name
  var ICONS = [
    [/cctv|camera|surveil/i, 'fa-video'],
    [/secur|fenc|lock|intercom|alarm/i, 'fa-shield-halved'],
    [/computer|laptop|printer|keyboard/i, 'fa-laptop'],
    [/phone|gadget|earbud|bluetooth|flash/i, 'fa-mobile-screen'],
    [/wifi|network|router|signal|starlink/i, 'fa-wifi'],
    [/solar|inverter/i, 'fa-solar-panel'],
    [/batter|power|ups/i, 'fa-bolt'],
    [/tv|satellite|decoder/i, 'fa-satellite-dish'],
    [/cable|wire|adapter|convert/i, 'fa-plug'],
    [/smart|home|automat|gate/i, 'fa-house-signal'],
    [/game|console|playstation/i, 'fa-gamepad'],
    [/ring|light/i, 'fa-lightbulb'],
    [/tool|engineer/i, 'fa-screwdriver-wrench']
  ];
  function icon(name) {
    for (var i = 0; i < ICONS.length; i++) if (ICONS[i][0].test(name)) return ICONS[i][1];
    return 'fa-box';
  }

  function run() {
    var grid = document.querySelector('#categories .cat-grid');
    if (!grid || grid.getAttribute('data-live')) return;

    Promise.all([
      api('product_categories?select=id,parent_id,name,slug,sort_order,is_active&order=sort_order.asc&limit=5000'),
      api('products?select=category_ids&is_published=eq.true&limit=5000')
    ]).then(function (r) {
      var rows = r[0], prods = r[1];
      if (!rows || !rows.length || !prods || !prods.length) return;

      var by = {};
      rows.forEach(function (x) {
        by[x.id] = { id: x.id, parent_id: x.parent_id, name: x.name, slug: x.slug, o: x.sort_order || 0, on: x.is_active !== false, kids: [], parent: null };
      });
      var roots = [];
      Object.keys(by).forEach(function (id) {
        var n = by[id];
        if (n.parent_id && by[n.parent_id]) { n.parent = by[n.parent_id]; n.parent.kids.push(n); } else roots.push(n);
      });
      function ids(n) {
        var out = [n.id];
        n.kids.forEach(function (k) { out = out.concat(ids(k)); });
        return out;
      }
      function count(n) {
        var set = ids(n);
        return prods.filter(function (p) {
          return (p.category_ids || []).some(function (id) { return set.indexOf(id) > -1; });
        }).length;
      }
      function active(n) { for (var x = n; x; x = x.parent) if (!x.on) return false; return true; }

      // main (top-level) categories only, in admin order
      var items = roots.filter(active);
      items.sort(function (a, b) { return (a.o - b.o) || a.name.localeCompare(b.name); });
      items.forEach(function (n) { n.c = count(n); });
      items = items.filter(function (n) { return n.c > 0; }).slice(0, LIMIT);
      if (!items.length) return;

      grid.innerHTML = items.map(function (n) {
        return '<div class="cat-card reveal in-view" onclick="location.href=\'shop.html?c=' + encodeURIComponent(n.slug) + '\'">' +
          '<div class="glow"></div>' +
          '<div class="ic"><i class="fa-solid ' + icon(n.name) + '" style="color:var(--amber-soft);font-size:22px"></i></div>' +
          '<h4>' + esc(n.name) + '</h4><span>' + n.c + ' products</span>' +
          '<div class="arrow">→</div></div>';
      }).join('');
      grid.setAttribute('data-live', '1');
      var sa = document.querySelector('#categories .see-all');
      if (sa) sa.textContent = 'Browse all ' + items.length + ' categories →';
    }).catch(function () { /* keep the typed cards */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

/* ---------------------------------------------------------------------
   8. FOOTER: "Latest Blog Updates" = the newest published posts from the
   blog admin. Replaces the old typed tips on every page.
   Change HOW_MANY to show more or fewer posts.
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisTips) return;
  window.__kadisTips = true;

  var HOW_MANY = 20;

  var URL_ = 'https://xjaieymgmhberbkbucrh.supabase.co', KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function run() {
    var targets = [];
    document.querySelectorAll('.foot-topics').forEach(function (b) {
      var h = b.querySelector('h5');
      var row = b.querySelector('.foot-topics-row');
      if (h && row && /tips,\s*skills/i.test(h.textContent) && !row.getAttribute('data-live')) targets.push({ h: h, row: row });
    });
    if (!targets.length) return;

    fetch(URL_ + '/rest/v1/posts?select=slug,title&published=eq.true&order=created_at.desc&limit=' + HOW_MANY,
      { headers: { apikey: KEY } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (posts) {
        posts = (posts || []).filter(function (p) { return p && p.slug && p.title; });
        if (!posts.length) return;

        if (!document.getElementById('kadis-tips-css')) {
          var st = document.createElement('style');
          st.id = 'kadis-tips-css';
          st.textContent =
            '.foot-topics-row[data-live]{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px 16px}' +
            '.foot-topics-row[data-live] a{display:block;min-width:0;max-width:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
            '@media (max-width:900px){.foot-topics-row[data-live]{grid-template-columns:repeat(3,minmax(0,1fr))}}' +
            '@media (max-width:560px){.foot-topics-row[data-live]{grid-template-columns:repeat(2,minmax(0,1fr))}}';
          document.head.appendChild(st);
        }

        var html = posts.map(function (p) {
          return '<a href="post?slug=' + encodeURIComponent(p.slug) + '" title="' + esc(p.title) + '">' + esc(p.title) + '</a>';
        }).join('');
        targets.forEach(function (t) {
          t.h.textContent = 'Latest Blog Updates';
          t.row.innerHTML = html;
          t.row.setAttribute('data-live', '1');
        });
      })
      .catch(function () { /* keep the typed links if loading fails */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();


/* ---------------------------------------------------------------------
   9. FOOTER ORDER (every page):
   contact strip (or promo bar) -> Blog Categories -> Latest Blog Updates
   -> logo + Shop / Services / Contact columns
   Works even on pages that have NO .foot-contact strip and where the blog
   blocks sit inside .foot-grid / .foot-main. Safe to run many times.
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisFooterOrder) return;
  window.__kadisFooterOrder = true;

  function addCss() {
    if (document.getElementById('kadis-footer-order-css')) return;
    var st = document.createElement('style');
    st.id = 'kadis-footer-order-css';
    st.textContent =
      '.kadis-footer-topics .foot-topics:first-child{border-top:none}' +
      '.foot-main{border-top:1px solid var(--line,rgba(255,255,255,.07))}' +
      '.kadis-footer-topics + .wrap > .foot-grid{border-top:1px solid var(--line,rgba(255,255,255,.07));padding-top:36px}';
    document.head.appendChild(st);
  }

  // the direct child of <footer> that holds the logo + columns
  function columnsBlock(footer) {
    var grid = footer.querySelector('.foot-main') || footer.querySelector('.foot-grid');
    if (!grid) return null;
    var el = grid;
    while (el.parentNode && el.parentNode !== footer) el = el.parentNode;
    return el.parentNode === footer ? el : null;
  }

  function reorder() {
    var footer = document.querySelector('footer');
    if (!footer) return;

    var topics = [].slice.call(footer.querySelectorAll('.foot-topics'));
    if (!topics.length) return;

    var cols = columnsBlock(footer);
    if (!cols) return;

    var contact = footer.querySelector('.foot-contact');
    var promo = footer.querySelector('.foot-promo');
    // where the blog blocks must start: after the contact strip, else after the promo bar
    var anchor = contact || promo || null;
    while (anchor && anchor.parentNode !== footer) anchor = anchor.parentNode;

    // Blog Categories first, then Latest Blog Updates
    var wanted = topics.slice().sort(function (a, b) {
      var A = a.querySelector('[data-blog-cats]') ? 0 : 1;
      var B = b.querySelector('[data-blog-cats]') ? 0 : 1;
      return A - B;
    });

    var ok = topics.every(function (t, i) {
      if (t !== wanted[i]) return false;
      if (cols.contains(t)) return false;
      if (!(cols.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_PRECEDING)) return false;
      if (anchor && !(anchor.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
      return true;
    });
    if (ok) return;

    addCss();
    var box = footer.querySelector('.kadis-footer-topics');
    if (!box) {
      box = document.createElement('div');
      box.className = 'wrap kadis-footer-topics';
      if (anchor) footer.insertBefore(box, anchor.nextSibling);
      else footer.insertBefore(box, cols);
    }
    wanted.forEach(function (t) { box.appendChild(t); });
  }

  function start() {
    reorder();
    var tm;
    new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(reorder, 200); })
      .observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();


/* ---------------------------------------------------------------------
   10. FOOTER "Contact" column phone number (every page)
   Change PHONE_TEXT / PHONE_TEL below to change it later.
   --------------------------------------------------------------------- */
(function () {
  if (window.__kadisContactPhone) return;
  window.__kadisContactPhone = true;

  var PHONE_TEXT = '0806 137 9390';
  var PHONE_TEL = 'tel:08061379390';

  function fix() {
    document.querySelectorAll('footer .foot-col').forEach(function (col) {
      var h = col.querySelector('h5');
      if (!h || !/^\s*contact\s*$/i.test(h.textContent)) return;
      var a = col.querySelector('a[href^="tel:"]');
      if (!a) return;
      if (a.getAttribute('href') !== PHONE_TEL) a.setAttribute('href', PHONE_TEL);
      if (a.textContent.trim() !== PHONE_TEXT) a.textContent = PHONE_TEXT;
    });
  }

  function start() {
    fix();
    var tm;
    new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(fix, 200); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
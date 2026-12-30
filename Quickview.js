/* ============================================================
   KADIS Quick View — universal product preview modal
   Drop this ONE file's <script> tag into any page that has
   .prod-card product cards, and it just works — no other
   HTML or CSS needs to be copy-pasted per page.

   The description shown here is EXACTLY what the uploader typed
   in the admin (full description, or the short one if that is all
   they entered). Nothing is summarised, generated or added.

   Usage: add this before </body>:
     <script src="quickview.js"></script>
   ============================================================ */

(function () {
  'use strict';

  // ---------- 0. Clear out any old/leftover popup markup ----------
  document.querySelectorAll(
    '#quickViewOverlay, #qvOverlay, .qv-overlay, .quick-view-overlay, .product-modal, .product-overlay'
  ).forEach(el => el.remove());

  // ---------- 1. Inject modal CSS once ----------
  const style = document.createElement('style');
  style.textContent = `
    .qv-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.55);
      -webkit-backdrop-filter: blur(8px);
      backdrop-filter: blur(8px);
      z-index: 9999;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }
    .qv-overlay.active { display: flex; }
    .qv-modal {
      background: #131519;
      border: 1px solid rgba(255,255,255,0.1);
      color: #EDEEEC;
      padding: 26px;
      border-radius: 16px;
      max-width: 460px;
      width: 100%;
      position: relative;
      text-align: center;
      max-height: 90vh;
      overflow-y: auto;
      font-family: 'Manrope', sans-serif;
    }
    .qv-close {
      position: absolute;
      top: 12px;
      right: 14px;
      z-index: 10000;
      background: #0B0C0F;
      border: 2px solid #E8A15E;
      color: #ffffff;
      font-size: 26px;
      font-weight: 700;
      font-family: Arial, sans-serif;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      cursor: pointer;
      line-height: 1;
      pointer-events: auto;
      box-shadow: 0 2px 10px rgba(0,0,0,0.55);
    }
    .qv-close:hover { background: #D9772E; color: #0B0C0F; border-color: #D9772E; }
    .qv-img-wrap .ps-btn { display: none !important; }
    .qv-img-wrap {
      width: 100%;
      height: 220px;
      background: linear-gradient(150deg,#20232A,#1A1D22);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      margin-bottom: 16px;
    }
    .qv-img-wrap img { width: 100%; height: 100%; object-fit: contain; padding: 16px; }
    .qv-img-wrap svg { width: 90px; height: 90px; }
    .qv-cat {
      font-family: 'Space Mono', monospace;
      font-size: 11px;
      color: #E8A15E;
      text-transform: uppercase;
      letter-spacing: .06em;
      display: block;
      margin-bottom: 8px;
    }
    .qv-name { font-size: 19px; font-weight: 800; margin-bottom: 10px; font-family: 'Sora', sans-serif; }
    .qv-desc {
      font-size: 13.5px;
      color: #9A9FA8;
      line-height: 1.6;
      margin-bottom: 16px;
      text-align: left;
    }
    .qv-desc p { margin: 0 0 10px; }
    .qv-desc p.qv-intro { color: #C7CACF; }
    .qv-desc p.qv-heading { margin: 0 0 6px; font-weight: 700; color: #EDEEEC; font-size: 12.5px; text-transform: uppercase; letter-spacing: .04em; }
    .qv-desc ul { margin: 0 0 4px; padding-left: 18px; }
    .qv-desc li { margin-bottom: 6px; }
    .qv-desc strong { color: #EDEEEC; }
    .qv-price-row { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 18px; }
    .qv-price-row b { font-size: 20px; color: #E8A15E; font-family: 'Sora', sans-serif; }
    .qv-price-row .old { font-size: 13px; color: #5C616A; text-decoration: line-through; }
    .qv-btn-row {
      display: flex;
      gap: 10px;
    }
    .qv-add-btn {
      background: #D9772E;
      color: #0B0C0F;
      border: none;
      font-weight: 700;
      font-size: 14.5px;
      padding: 13px 26px;
      border-radius: 10px;
      cursor: pointer;
      flex: 1;
    }
    .qv-add-btn:hover { background: #E8A15E; }
    .qv-cancel-btn {
      color: #ffffff;
      background: rgba(255,255,255,0.10);
      border: 2px solid #E8A15E;
      font-weight: 800;
      font-size: 15px;
      padding: 13px 20px;
      border-radius: 10px;
      cursor: pointer;
      flex: 1;
    }
    .qv-cancel-btn:hover { background: #E8A15E; color: #0B0C0F; }
    .qv-contact { display: flex; flex-direction: column; gap: 10px; width: 100%; }
    .qv-contact b { font-size: 17px; color: #E8A15E; font-family: 'Sora', sans-serif; }
    .qv-call { color: #EDEEEC; font-weight: 700; font-size: 15px; text-decoration: none; }
    .qv-wa { display: flex; align-items: center; justify-content: center; gap: 8px; background: #25D366; color: #fff; font-weight: 700; font-size: 14px; padding: 12px; border-radius: 10px; text-decoration: none; }
    .qv-wa:hover { background: #1ebe5b; }
  `;
  document.head.appendChild(style);

  // ---------- 2. Inject modal HTML once ----------
  const overlay = document.createElement('div');
  overlay.id = 'qvOverlay';
  overlay.className = 'qv-overlay';
  overlay.innerHTML = `
    <div class="qv-modal">
      <button class="qv-close" id="qvClose" type="button" aria-label="Close">&times;</button>
      <div class="qv-img-wrap" id="qvImgWrap"></div>
      <span class="qv-cat" id="qvCat"></span>
      <h3 class="qv-name" id="qvName"></h3>
      <div class="qv-desc" id="qvDesc"></div>
      <div class="qv-price-row" id="qvPriceRow"></div>
      <div class="qv-btn-row">
        <button class="qv-cancel-btn" id="qvCancelBtn" type="button">Cancel</button>
        <button class="qv-add-btn" id="qvAddBtn" type="button">Add to Cart</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const els = {
    imgWrap: overlay.querySelector('#qvImgWrap'),
    cat: overlay.querySelector('#qvCat'),
    name: overlay.querySelector('#qvName'),
    desc: overlay.querySelector('#qvDesc'),
    priceRow: overlay.querySelector('#qvPriceRow'),
    addBtn: overlay.querySelector('#qvAddBtn'),
    close: overlay.querySelector('#qvClose'),
    cancel: overlay.querySelector('#qvCancelBtn'),
  };

  let activeCard = null;

  // ---------- 3. Description: shows exactly what the uploader wrote ----------
  function getProductIds(card) {
    // Every key this card could be stored under: the database id first,
    // then the card's own id (with the "p-" prefix removed).
    const ids = [];
    if (card.hasAttribute('data-db-id')) ids.push(card.getAttribute('data-db-id'));
    const raw = card.id || '';
    if (raw) ids.push(raw.startsWith('p-') ? raw.slice(2) : raw);
    return ids;
  }

  function buildDescriptionHTML(card, shortDesc, cat, name) {
    // Show EXACTLY what the uploader wrote in the admin - nothing summarised,
    // nothing added.
    const store = window.KADIS_PRODUCT_DETAILS || {};
    let override = null;
    for (const id of getProductIds(card)) {
      if (store[id]) { override = store[id]; break; }
    }
    if (override && (override.full || override.brand)) {
      const brandLine = override.brand ? `<p class="qv-intro"><strong>Brand:</strong> ${override.brand}</p>` : '';
      const fullBlock = override.full
        ? `<div class="qv-full">${override.full}</div>`
        : (shortDesc ? `<p class="qv-intro">${shortDesc}</p>` : '');
      return brandLine + fullBlock;
    }

    // No full description was uploaded for this product: show only its real
    // short description. No invented "Key Features" or specs.
    return shortDesc ? `<p class="qv-intro">${shortDesc}</p>` : '';
  }

  function openQuickView(card) {
    activeCard = card;

    const mediaWrap = card.querySelector('.prod-img, .prod-media, .ql-img');
    els.imgWrap.innerHTML = mediaWrap ? mediaWrap.innerHTML : '';
    els.imgWrap.querySelectorAll(
      '.prod-tag, .fav-btn, [class*="fav"], [class*="close"], [class*="cancel"], .add-btn, .ps-btn'
    ).forEach(n => n.remove());

    const cat =
      card.querySelector('.prod-cat')?.textContent.trim() ||
      card.querySelector('.ql-body > span:first-child')?.textContent.trim() ||
      '';
    els.cat.textContent = cat;

    const name = card.querySelector('h5, h6')?.textContent.trim() || 'Product';
    els.name.textContent = name;

    const shortDesc = card.querySelector('.prod-desc')?.textContent.trim() || '';
    els.desc.innerHTML = buildDescriptionHTML(card, shortDesc, cat, name);

    const priceBlock = card.querySelector('.prod-price');
    if (priceBlock) {
      els.priceRow.innerHTML = priceBlock.querySelector('div')?.innerHTML || '';
    } else {
      const oldPrice = card.querySelector('.ql-old');
      const curPrice = card.querySelector('.ql-price');
      els.priceRow.innerHTML = curPrice
        ? `${oldPrice ? `<span class="old">${oldPrice.textContent}</span>` : ''}<b>${curPrice.textContent}</b>`
        : '';
    }

	if (card.hasAttribute('data-contact-price')) {
  const C = window.KADIS_CONTACT || { whatsapp: '2348061379390', phone: '0806 137 9390', tel: '08061379390', icon: '' };
  const label = card.querySelector('.price-wa')?.textContent.trim() || 'Contact for price';
  const msg = encodeURIComponent('Hello Kadis, I would like more details and the price of ' + name + '.');
  els.priceRow.innerHTML =
    '<div class="qv-contact">' +
      '<b>' + label + '</b>' +
      '<a class="qv-call" href="tel:' + C.tel + '">📞 ' + C.phone + '</a>' +
      '<a class="qv-wa" href="https://wa.me/' + C.whatsapp + '?text=' + msg + '" target="_blank" rel="noopener">' + C.icon + ' Chat on WhatsApp for details</a>' +
    '</div>';
}

    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeQuickView() {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
    activeCard = null;
  }

  els.close.addEventListener('click', closeQuickView);
  els.cancel.addEventListener('click', closeQuickView);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeQuickView(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeQuickView(); });

  els.addBtn.addEventListener('click', () => {
    if (!activeCard) return;
    const realAddBtn = activeCard.querySelector('.add-btn');
    if (realAddBtn) realAddBtn.click();
    closeQuickView();
  });

  // ---------- 4. Wire up every .prod-card on the page ----------
  function attachQuickView(card) {
    if (card.dataset.qvBound) return;
    card.dataset.qvBound = 'true';
    card.style.cursor = 'pointer';
    card.addEventListener('click', (e) => {
      if (e.target.closest('.add-btn, .fav-btn, .price-wa')) return;
      openQuickView(card);
    });
  }

  document.querySelectorAll('.prod-card, .ql-card').forEach(attachQuickView);

  const observer = new MutationObserver((mutations) => {
    mutations.forEach(m => {
      m.addedNodes.forEach(node => {
        if (node.nodeType !== 1) return;
        if (node.matches?.('.prod-card, .ql-card')) attachQuickView(node);
        node.querySelectorAll?.('.prod-card, .ql-card').forEach(attachQuickView);
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();

/* ============================================================
   KADIS popup links - sits at the very end of Quickview.js

   - Every product (.prod-card and .ql-card) is also a real link:
     long-press / right-click it -> "Copy link".
   - The link looks like  https://kadisdigitals.com/smart#mini-wifi-smart-plug
   - Opening that link scrolls to the product and opens ITS popup.
   - Clicking a product still opens the popup exactly as before.
   ============================================================ */
(function () {
  'use strict';
  var CARD = '.prod-card, .ql-card';
  var taken = {};

  function slugify(s) {
    return String(s).toLowerCase().replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }

  function nameOf(card) {
    var h = card.querySelector('h5, h6');
    return h ? h.textContent.trim() : '';
  }

  // one permanent slug per product, made from its name (re-checked if the card's name changes)
  function assign(card) {
    var base = slugify(nameOf(card));
    if (!base) return null;
    var cur = card.dataset.pslug;
    if (cur && (cur === base || cur.indexOf(base + '-') === 0)) return cur;
    var slug = base, n = 2;
    while (taken[slug] && taken[slug] !== card && document.contains(taken[slug])) slug = base + '-' + n++;
    taken[slug] = card;
    card.dataset.pslug = slug;
    return slug;
  }

  function linkify(card) {
    var slug = assign(card);
    if (!slug) return;
    if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
    var href = location.pathname + '#' + slug;

    var a = card.querySelector('a.kadis-plink');
    if (!a) {
      a = document.createElement('a');
      a.className = 'kadis-plink';
      a.style.cssText = 'position:absolute;inset:0;z-index:5;display:block;background:transparent;text-decoration:none;color:transparent;';
      // normal click: don't navigate; the click reaches the card and opens the popup as before
      a.addEventListener('click', function (e) {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) e.preventDefault();
      });
      card.appendChild(a);
    }
    // ALWAYS point the link at THIS card's own product (copied cards used to keep the old link)
    a.href = href;
    a.setAttribute('aria-label', nameOf(card));

    // keep the + (add to cart) button clickable above the link
    card.querySelectorAll('.add-btn, .fav-btn, .price-wa').forEach(function (b) {
      if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
      b.style.zIndex = '6';
    });
  }

  function scan() { document.querySelectorAll(CARD).forEach(linkify); }
  scan();
  var t;
  new MutationObserver(function () { clearTimeout(t); t = setTimeout(scan, 120); })
    .observe(document.body, { childList: true, subtree: true });

  // page opened with #product-name: find that product and open its popup
  function openFromHash() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (!id) return false;
    var cards = document.querySelectorAll(CARD);
    for (var i = 0; i < cards.length; i++) {
      if (assign(cards[i]) === id) {
        try { cards[i].scrollIntoView({ block: 'center' }); } catch (err) { }
        cards[i].click();
        return true;
      }
    }
    return false;
  }
  var tries = 0;
  var timer = setInterval(function () {
    if (openFromHash() || ++tries > 30) clearInterval(timer);   // keeps trying ~9s while products load
  }, 300);
})();


/* ============================================================
   KADIS bigger product image - end of Quickview.js
   - larger, cleaner image area in the popup (light background so
     product photos look natural)
   - tap / click the image to see it full screen; tap again to close
   ============================================================ */
(function () {
  'use strict';
  var s = document.createElement('style');
  s.textContent = `
    .qv-modal { max-width: 540px !important; }
    .qv-img-wrap {
      height: min(58vh, 400px) !important;
      background: #ffffff !important;
      border-radius: 14px !important;
      cursor: zoom-in;
      position: relative;
    }
    .qv-img-wrap img { padding: 8px !important; object-fit: contain !important; image-rendering: auto; }
    .qv-img-wrap::after {
      content: 'Tap to enlarge';
      position: absolute; right: 10px; bottom: 10px;
      background: rgba(0,0,0,.6); color: #fff;
      font: 600 11px 'Manrope', sans-serif;
      padding: 4px 9px; border-radius: 999px; pointer-events: none;
    }
    .kadis-zoom {
      display: none; position: fixed; inset: 0; z-index: 100000;
      background: rgba(0,0,0,.92); align-items: center; justify-content: center;
      padding: 14px; cursor: zoom-out;
    }
    .kadis-zoom.open { display: flex; }
    .kadis-zoom img {
      max-width: 100%; max-height: 100%; object-fit: contain;
      background: #fff; border-radius: 10px; touch-action: pinch-zoom;
    }
    .kadis-zoom button {
      position: absolute; top: 14px; right: 16px; width: 46px; height: 46px;
      border: 0; border-radius: 50%; background: rgba(255,255,255,.18);
      color: #fff; font-size: 26px; line-height: 1; cursor: pointer;
    }
  `;
  document.head.appendChild(s);

  var box = document.createElement('div');
  box.className = 'kadis-zoom';
  box.innerHTML = '<button type="button" aria-label="Close">&times;</button><img alt="">';
  document.body.appendChild(box);
  var big = box.querySelector('img');

  function close() { box.classList.remove('open'); }
  box.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); }, true);

  document.addEventListener('click', function (e) {
    var wrap = e.target.closest && e.target.closest('#qvImgWrap');
    if (!wrap) return;
    var img = wrap.querySelector('img');
    if (!img) return;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    box.classList.add('open');
  });
})();

/* KADIS popup gallery: extra pictures + colour names */
(function () {
  'use strict';
  var URL_ = "https://xjaieymgmhberbkbucrh.supabase.co";
  var KEY = "sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6";
  var H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  var cache = {}, lastCard = null;

  var s = document.createElement('style');
  s.textContent = '.qv-thumbs{display:flex;gap:8px;overflow-x:auto;margin:-6px 0 14px;padding-bottom:4px}' +
    '.qv-thumbs button{flex:none;width:58px;height:58px;border:2px solid transparent;border-radius:10px;background:#fff;padding:2px;cursor:pointer}' +
    '.qv-thumbs button.on{border-color:#E8A15E}' +
    '.qv-thumbs img{width:100%;height:100%;object-fit:contain;display:block}' +
    '.qv-color{font-size:12.5px;color:#E8A15E;margin:-8px 0 12px;min-height:16px}';
  document.head.appendChild(s);

  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('.prod-card, .ql-card');
    if (c) lastCard = c;
  }, true);

  function get(path) { return fetch(URL_ + '/rest/v1/' + path, { headers: H }).then(function (r) { return r.json(); }); }

  function load(id) {
    if (cache[id]) return cache[id];
    return cache[id] = Promise.all([
      get('product_images?select=image_url,color_label,sort_order&order=sort_order&product_id=eq.' + id),
      get('products?select=image_url,image_color&id=eq.' + id)
    ]).then(function (r) {
      var list = [], p = (r[1] && r[1][0]) || {};
      if (p.image_url) list.push({ url: p.image_url, color: p.image_color || '' });
      (Array.isArray(r[0]) ? r[0] : []).forEach(function (x) { list.push({ url: x.image_url, color: x.color_label || '' }); });
      return list;
    }).catch(function () { return []; });
  }

  function build(items) {
    var wrap = document.getElementById('qvImgWrap');
    var old = document.getElementById('qvThumbs'); if (old) old.remove();
    var oldC = document.getElementById('qvColor'); if (oldC) oldC.remove();
    if (!wrap || items.length < 2) return;
    var strip = document.createElement('div'); strip.id = 'qvThumbs'; strip.className = 'qv-thumbs';
    var col = document.createElement('div'); col.id = 'qvColor'; col.className = 'qv-color';
    function show(i) {
      var im = wrap.querySelector('img');
      if (!im) { im = document.createElement('img'); wrap.innerHTML = ''; wrap.appendChild(im); }
      im.src = items[i].url;
      col.textContent = items[i].color ? 'Colour: ' + items[i].color : '';
      strip.querySelectorAll('button').forEach(function (b, k) { b.classList.toggle('on', k === i); });
    }
    items.forEach(function (it, i) {
      var b = document.createElement('button'); b.type = 'button';
      b.innerHTML = '<img alt="">'; b.firstChild.src = it.url;
      b.title = it.color || ''; b.onclick = function () { show(i); };
      strip.appendChild(b);
    });
    wrap.after(strip); strip.after(col); show(0);
  }

  var ov = document.getElementById('qvOverlay');
  new MutationObserver(function () {
    if (!ov.classList.contains('active') || !lastCard) return;
    var id = lastCard.getAttribute('data-db-id');
    var old = document.getElementById('qvThumbs'); if (old) old.remove();
    var oldC = document.getElementById('qvColor'); if (oldC) oldC.remove();
    if (!id) return;
    load(id).then(function (items) { if (ov.classList.contains('active') && lastCard.getAttribute('data-db-id') === id) build(items); });
  }).observe(ov, { attributes: true, attributeFilter: ['class'] });
})();
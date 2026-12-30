/* ============================================================
   KADIS DIGITALS — turns the header "Store" link into a small menu:
        Store ▾  →  Store  (all categories + search, exactly as before)
                    Shop   (browse by category, the new shop page)
   Add ONE line to each page, after responsive.js:
        <script src="nav-shop-menu.js"></script>
   Your Store page and your search are not touched.
   ============================================================ */
(function () {
  'use strict';
  var css = document.createElement('style');
  css.textContent =
    '.kn-dd{position:relative;display:inline-flex;align-items:center}' +
    '.kn-toggle{display:inline-flex;align-items:center;gap:5px;padding:8px 0;cursor:pointer;color:inherit;font:inherit;transition:color .2s}' +
    '.kn-dd:hover .kn-toggle,.kn-dd.open .kn-toggle{color:var(--ink,#EDEEEC)}' +
    '.kn-caret{font-style:normal;font-size:10px;opacity:.8;transition:transform .2s}.kn-dd.open .kn-caret,.kn-dd:hover .kn-caret{transform:rotate(180deg)}' +
    '.nav-links .kn-menu{position:absolute;top:100%;left:-12px;min-width:240px;display:none;flex-direction:column;gap:2px;padding:8px;background:var(--bg-2,#131519);border:1px solid var(--line-bright,rgba(255,255,255,.13));border-radius:14px;box-shadow:0 24px 50px rgba(0,0,0,.55);z-index:80;white-space:normal}' +
    '.kn-dd:hover .kn-menu,.kn-dd.open .kn-menu,.kn-dd:focus-within .kn-menu{display:flex}' +
    '.nav-links .kn-menu a{display:block;padding:10px 14px;border-radius:9px;color:var(--ink,#EDEEEC);font-size:13.5px;line-height:1.3}' +
    '.nav-links .kn-menu a::after{display:none}' +
    '.nav-links .kn-menu a:hover{background:var(--bg-3,#1A1D22);color:var(--amber-soft,#E8A15E)}' +
    '.nav-links .kn-menu a b{display:block;font-weight:700}.nav-links .kn-menu a small{display:block;font-size:11.5px;font-weight:500;color:var(--ink-dim,#9A9FA8);margin-top:2px}';
  document.head.appendChild(css);

  function run() {
    var links = document.querySelector('.nav-links');
    if (links && !links.querySelector('.kn-dd')) {
      var store = links.querySelector('a[href="Allcategory.html"]');
      if (store) {
        var dd = document.createElement('span'); dd.className = 'kn-dd';
        dd.innerHTML = '<span class="kn-toggle" tabindex="0" role="button" aria-haspopup="true">Store <i class="kn-caret">▾</i></span>' +
          '<div class="kn-menu"><a href="Allcategory.html"><b>Store</b><small>All categories &amp; search</small></a>' +
          '<a href="shop.html"><b>Shop</b><small>Browse by category</small></a></div>';
        store.parentNode.replaceChild(dd, store);
        var tg = dd.querySelector('.kn-toggle');
        tg.addEventListener('click', function (e) { e.preventDefault(); dd.classList.toggle('open'); });
        tg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dd.classList.toggle('open'); } });
        document.addEventListener('click', function (e) { if (!dd.contains(e.target)) dd.classList.remove('open'); });
      }
    }
    // phones: the menu drawer is copied from the header — make sure it has Shop too
    setTimeout(function () {
      var dr = document.querySelector('.kadis-mobile-drawer');
      if (dr && !dr.querySelector('a[href="shop.html"]')) {
        var s = dr.querySelector('a[href="Allcategory.html"]');
        if (s) { var a = document.createElement('a'); a.href = 'shop.html'; a.textContent = 'Shop'; s.parentNode.insertBefore(a, s.nextSibling); }
      }
    }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();

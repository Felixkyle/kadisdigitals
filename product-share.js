/* ============================================================
   KADIS DIGITALS — "Share" button for every product
   Add ONE line to each page that shows products, after blog-categories.js:
       <script src="product-share.js"></script>

   • Every product card gets a small share icon on its picture
     (including the quick-look strip and "popular" cards on the home page).
   • The product pop-up (quick view) gets a Share button too.
   • Clicking opens: WhatsApp, Facebook, X, Telegram, LinkedIn, Email,
     Instagram, TikTok, Copy link (and "More apps" on phones).
   • The shared link opens the same page and scrolls to — and highlights —
     that exact product (your site search already understands these links).
   • Works for products added later in the admin, and on shop.html.
   • Instagram and TikTok have no web "share this link" address, so those two
     copy the link and open the app; the person pastes it.
   ============================================================ */
(function () {
  'use strict';
  var enc = encodeURIComponent;

  // Font Awesome icons (most pages already load it; add it only if missing)
  if (!document.querySelector('link[href*="font-awesome"]')) {
    var fa = document.createElement('link'); fa.rel = 'stylesheet';
    fa.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css';
    document.head.appendChild(fa);
  }

  var css = document.createElement('style');
  css.textContent =
    '.ps-btn{position:absolute;top:10px;right:10px;z-index:3;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.18);' +
    'background:rgba(11,12,15,.72);color:#EDEEEC;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:13px;padding:0;' +
    'backdrop-filter:blur(4px);transition:color .2s,border-color .2s,background .2s}' +
    '.ps-btn:hover{color:#E8A15E;border-color:#E8A15E;background:rgba(217,119,46,.16)}' +
    '.ql-card .ps-btn{width:28px;height:28px;top:8px;right:8px;font-size:11px}' +
    '.ps-qv{font-family:inherit;font-weight:700;font-size:14px;color:#EDEEEC;background:transparent;border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:12px 18px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;transition:color .2s,border-color .2s}' +
    '.ps-qv:hover{color:#E8A15E;border-color:#E8A15E}' +
    '.ps-overlay{position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;padding:20px;z-index:2147483000}' +
    '.ps-overlay.open{display:flex}' +
    '.ps-dialog{position:relative;width:100%;max-width:380px;background:#131519;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:24px 22px 20px;color:#EDEEEC;font-family:"Manrope",sans-serif}' +
    '.ps-head{font-family:"Sora",sans-serif;font-weight:700;font-size:19px;margin:0 30px 4px 0;line-height:1.25}' +
    '.ps-title{font-size:12.5px;color:#9A9FA8;line-height:1.5;margin-bottom:20px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.ps-close{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:transparent;color:#9A9FA8;font-size:18px;line-height:1;cursor:pointer}' +
    '.ps-close:hover{color:#E8A15E;border-color:#E8A15E}' +
    '.ps-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 8px}' +
    '.ps-item{display:flex;flex-direction:column;align-items:center;gap:7px;background:none;border:none;color:#EDEEEC;font-family:inherit;font-size:11.5px;font-weight:600;cursor:pointer;text-decoration:none;padding:4px 0}' +
    '.ps-ic{width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:19px;transition:transform .15s}' +
    '.ps-item:hover .ps-ic{transform:translateY(-2px)}' +
    '.ps-toast{margin-top:18px;min-height:18px;text-align:center;font-size:12px;color:#E8A15E}';
  document.head.appendChild(css);

  function copyText(text) {
    var p = (navigator.clipboard && navigator.clipboard.writeText) ? navigator.clipboard.writeText(text) : Promise.reject();
    return p.catch(function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove();
    });
  }

  /* ---------- the pop-up (built once, reused) ---------- */
  var overlay, grid, headTitle, toast, closeBtn;
  function ensureModal() {
    if (overlay) return;
    overlay = document.createElement('div'); overlay.className = 'ps-overlay';
    overlay.innerHTML = '<div class="ps-dialog" role="dialog" aria-modal="true" aria-label="Share this product"><button type="button" class="ps-close" aria-label="Close">&times;</button>' +
      '<div class="ps-head">Share this product</div><div class="ps-title"></div><div class="ps-grid"></div><div class="ps-toast" aria-live="polite"></div></div>';
    document.body.appendChild(overlay);
    grid = overlay.querySelector('.ps-grid'); headTitle = overlay.querySelector('.ps-title'); toast = overlay.querySelector('.ps-toast'); closeBtn = overlay.querySelector('.ps-close');
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  }
  function closeModal() { if (overlay) overlay.classList.remove('open'); }
  function say(msg) { toast.textContent = msg; clearTimeout(say.t); say.t = setTimeout(function () { toast.textContent = ''; }, 3500); }
  function addItem(o) {
    var e = document.createElement(o.href ? 'a' : 'button'); e.className = 'ps-item';
    if (o.href) { e.href = o.href; if (o.newTab) { e.target = '_blank'; e.rel = 'noopener noreferrer'; } } else e.type = 'button';
    e.innerHTML = '<span class="ps-ic" style="background:' + o.bg + '"><i class="' + o.icon + '"></i></span><span>' + o.label + '</span>';
    if (o.onClick) e.addEventListener('click', o.onClick);
    grid.appendChild(e);
  }

  function open(url, title, price) {
    ensureModal();
    var text = title + (price ? ' — ' + price : '') + ' — KADIS ICT & Engineering Solutions';
    headTitle.textContent = title; toast.textContent = ''; grid.innerHTML = '';
    addItem({ label: 'WhatsApp', icon: 'fab fa-whatsapp', bg: '#25D366', newTab: true, href: 'https://wa.me/?text=' + enc(text + ' ' + url) });
    addItem({ label: 'Facebook', icon: 'fab fa-facebook-f', bg: '#1877F2', newTab: true, href: 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url) });
    addItem({ label: 'X', icon: 'fab fa-x-twitter', bg: '#000;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)', newTab: true, href: 'https://twitter.com/intent/tweet?text=' + enc(text) + '&url=' + enc(url) });
    addItem({ label: 'Telegram', icon: 'fab fa-telegram', bg: '#26A5E4', newTab: true, href: 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(text) });
    addItem({ label: 'LinkedIn', icon: 'fab fa-linkedin-in', bg: '#0A66C2', newTab: true, href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(url) });
    addItem({ label: 'Email', icon: 'fas fa-envelope', bg: '#D9772E', href: 'mailto:?subject=' + enc(title) + '&body=' + enc(text + '\n\n' + url) });
    addItem({ label: 'Instagram', icon: 'fab fa-instagram', bg: 'linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)', onClick: function () { window.open('https://www.instagram.com/', '_blank', 'noopener'); copyText(url).then(function () { say('Link copied — paste it in Instagram'); }); } });
    addItem({ label: 'TikTok', icon: 'fab fa-tiktok', bg: '#000;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)', onClick: function () { window.open('https://www.tiktok.com/', '_blank', 'noopener'); copyText(url).then(function () { say('Link copied — paste it in TikTok'); }); } });
    addItem({ label: 'Copy link', icon: 'fas fa-link', bg: '#6B6255', onClick: function () { copyText(url).then(function () { say('Link copied ✓'); }); } });
    if (navigator.share) addItem({ label: 'More apps', icon: 'fas fa-ellipsis', bg: '#3A352D', onClick: function () { navigator.share({ title: title, text: text, url: url }).catch(function () { }); } });
    overlay.classList.add('open'); closeBtn.focus();
  }

  /* ---------- product details ---------- */
  var CARD = '.prod-card, .ql-card';
  function productLink(card) { return location.origin + location.pathname + location.search + '#' + card.id; }
  function cardTitle(card) { var h = card.querySelector('h5, h6'); return (h && h.textContent.trim()) || document.title; }
  function cardPrice(card) { var b = card.querySelector('.prod-price b, .ql-price'); return b ? b.textContent.trim() : ''; }
  function shareCard(card) { if (!card.id) ensureId(card); open(productLink(card), cardTitle(card), cardPrice(card)); }

  // cards that have no id of their own (the home page ones) get a steady one made from the product name,
  // so a shared link can always find the same product again
  var slug = function (t) { return String(t).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60); };
  function ensureId(card) {
    if (card.id) return true;
    if (card.style.display === 'none') return false;                       // hidden template cards are skipped
    var h = card.querySelector('h5, h6'), t = h && h.textContent.trim(); if (!t) return false;
    var page = (location.pathname.split('/').pop() || 'home').replace(/\.html$/, '') || 'home';
    var base = 'p-' + (page === 'index' ? 'home' : page) + '-' + slug(t), id = base, n = 2;
    while (document.getElementById(id)) id = base + '-' + (n++);
    card.id = id; return true;
  }

  /* ---------- a share icon on every product card ---------- */
  function decorate(card) {
    if (!ensureId(card) || card.id.indexOf('p-') !== 0) return;
    // The share icon on top of the product picture is switched off on purpose.
    // Sharing is done from the "Share" button inside the product pop-up. The id above is still
    // given to every card so shared links keep finding the right product.
    return;
    var img = card.querySelector('.prod-img, .ql-img'); if (!img || img.querySelector('.ps-btn')) return;
    if (getComputedStyle(img).position === 'static') img.style.position = 'relative';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ps-btn'; b.setAttribute('aria-label', 'Share this product');
    b.innerHTML = '<i class="fas fa-share-nodes"></i>';
    img.appendChild(b);                                                   // clicks are handled once, below, for every button
  }
  // one click handler for all share icons (runs first, so the product pop-up does not open as well)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ps-btn'); if (!b) return;
    var card = b.closest(CARD); if (!card) return;
    e.preventDefault(); e.stopPropagation(); shareCard(card);
  }, true);

  /* ---------- and a Share button in the product pop-up ---------- */
  var lastCard = null;
  document.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest(CARD); if (c) lastCard = c; }, true);
  function decorateQuickView() {
    var row = document.querySelector('.qv-btn-row'); if (!row || row.querySelector('.ps-qv')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ps-qv'; b.innerHTML = '<i class="fas fa-share-nodes"></i> Share';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (lastCard) shareCard(lastCard); });
    row.insertBefore(b, row.firstChild);
  }

  function scan() { document.querySelectorAll(CARD).forEach(decorate); decorateQuickView(); }
  var queued = false;
  function queueScan() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; scan(); }); }
  function start() { scan(); new MutationObserver(queueScan).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
/* ============================================================
   KADIS — "Share" button for every blog post
   Needs ONE line in blog.html and post.html, after responsive.js:
       <script src="share.js"></script>

   Each post gets a single Share button. Clicking it opens a small
   popup with: WhatsApp, Facebook, X, Telegram, LinkedIn, Email,
   Instagram, TikTok, Copy link (and "More apps" on phones).

   - Works for every post, including ones published later in the admin.
   - Shared link is always  https://kadisdigitals.com/post?slug=...
   - Instagram and TikTok have no web "share this link" address, so
     those two copy the link and open the app/site; the person pastes it.
   ============================================================ */
(function () {
  'use strict';

  var SITE = 'https://kadisdigitals.com';
  var enc = encodeURIComponent;
  var link = function (slug) { return SITE + '/post?slug=' + enc(slug); };

  // ---------- styles (injected once) ----------
  var css = document.createElement('style');
  css.textContent =
    '.kadis-share{margin:18px 0 0}' +
    '.kadis-share-btn{display:inline-flex;align-items:center;gap:8px;font-family:"Manrope",sans-serif;font-weight:700;font-size:12.5px;line-height:1;' +
    'color:#EFEAE0;background:transparent;border:1px solid rgba(239,234,224,.3);border-radius:100px;padding:9px 18px;cursor:pointer;' +
    'transition:color .2s,border-color .2s,background .2s}' +
    '.kadis-share-btn:hover{color:#E8A15E;border-color:#E8A15E;background:rgba(217,119,46,.08)}' +
    '.kadis-share-btn i{font-size:13px}' +
    '.ks-overlay{position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;padding:20px;z-index:99999}' +
    '.ks-overlay.open{display:flex}' +
    '.ks-dialog{position:relative;width:100%;max-width:380px;background:#131210;border:1px solid rgba(239,234,224,.2);border-radius:16px;padding:24px 22px 20px;color:#EFEAE0;font-family:"Manrope",sans-serif}' +
    '.ks-dialog .ks-head{font-family:"Fraunces",serif;font-weight:500;font-size:20px;margin:0 30px 4px 0;line-height:1.25}' +
    '.ks-title{font-size:12.5px;color:#A79C89;line-height:1.5;margin-bottom:20px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.ks-close{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid rgba(239,234,224,.2);background:transparent;color:#A79C89;font-size:18px;line-height:1;cursor:pointer}' +
    '.ks-close:hover{color:#E8A15E;border-color:#E8A15E}' +
    '.ks-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 8px}' +
    '.ks-item{display:flex;flex-direction:column;align-items:center;gap:7px;background:none;border:none;color:#EFEAE0;font-family:inherit;font-size:11.5px;font-weight:600;cursor:pointer;text-decoration:none;padding:4px 0}' +
    '.ks-ic{width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:19px;transition:transform .15s}' +
    '.ks-item:hover .ks-ic{transform:translateY(-2px)}' +
    '.ks-toast{margin-top:18px;min-height:18px;text-align:center;font-size:12px;color:#E8A15E}';
  document.head.appendChild(css);

  // ---------- helpers ----------
  function copyText(text) {
    var p = (navigator.clipboard && navigator.clipboard.writeText)
      ? navigator.clipboard.writeText(text)
      : Promise.reject();
    return p.catch(function () {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { }
      ta.remove();
    });
  }

  // ---------- the popup (built once, reused for every post) ----------
  var overlay, grid, headTitle, toast, closeBtn;

  function ensureModal() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'ks-overlay';
    overlay.innerHTML =
      '<div class="ks-dialog" role="dialog" aria-modal="true" aria-label="Share this article">' +
        '<button type="button" class="ks-close" aria-label="Close">&times;</button>' +
        '<div class="ks-head">Share this article</div>' +
        '<div class="ks-title"></div>' +
        '<div class="ks-grid"></div>' +
        '<div class="ks-toast" aria-live="polite"></div>' +
      '</div>';
    document.body.appendChild(overlay);

    grid = overlay.querySelector('.ks-grid');
    headTitle = overlay.querySelector('.ks-title');
    toast = overlay.querySelector('.ks-toast');
    closeBtn = overlay.querySelector('.ks-close');

    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  }

  function closeModal() {
    if (overlay) overlay.classList.remove('open');
  }

  function say(msg) {
    toast.textContent = msg;
    clearTimeout(say.t);
    say.t = setTimeout(function () { toast.textContent = ''; }, 3500);
  }

  function addItem(opts) {
    // opts: { label, icon, bg, href?, newTab?, onClick? }
    var el = document.createElement(opts.href ? 'a' : 'button');
    el.className = 'ks-item';
    if (opts.href) {
      el.href = opts.href;
      if (opts.newTab) { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
    } else {
      el.type = 'button';
    }
    el.innerHTML = '<span class="ks-ic" style="background:' + opts.bg + '"><i class="' + opts.icon + '"></i></span><span>' + opts.label + '</span>';
    if (opts.onClick) el.addEventListener('click', opts.onClick);
    grid.appendChild(el);
  }

  function openModal(slug, title) {
    ensureModal();
    var url = link(slug);
    var text = title + ' — KADIS ICT & Engineering Solutions';

    headTitle.textContent = title;
    toast.textContent = '';
    grid.innerHTML = '';

    addItem({ label: 'WhatsApp', icon: 'fab fa-whatsapp', bg: '#25D366', newTab: true,
      href: 'https://wa.me/?text=' + enc(text + ' ' + url) });
    addItem({ label: 'Facebook', icon: 'fab fa-facebook-f', bg: '#1877F2', newTab: true,
      href: 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url) });
    addItem({ label: 'X', icon: 'fab fa-x-twitter', bg: '#000;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)', newTab: true,
      href: 'https://twitter.com/intent/tweet?text=' + enc(title) + '&url=' + enc(url) });
    addItem({ label: 'Telegram', icon: 'fab fa-telegram', bg: '#26A5E4', newTab: true,
      href: 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(title) });
    addItem({ label: 'LinkedIn', icon: 'fab fa-linkedin-in', bg: '#0A66C2', newTab: true,
      href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(url) });
    addItem({ label: 'Email', icon: 'fas fa-envelope', bg: '#D9772E',
      href: 'mailto:?subject=' + enc(title) + '&body=' + enc(text + '\n\n' + url) });

    // Instagram and TikTok do not accept a "share this link" address,
    // so: open the app/site, and put the link on the clipboard to paste.
    addItem({ label: 'Instagram', icon: 'fab fa-instagram', bg: 'linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)',
      onClick: function () {
        window.open('https://www.instagram.com/', '_blank', 'noopener');
        copyText(url).then(function () { say('Link copied — paste it in Instagram'); });
      } });
    addItem({ label: 'TikTok', icon: 'fab fa-tiktok', bg: '#000;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)',
      onClick: function () {
        window.open('https://www.tiktok.com/', '_blank', 'noopener');
        copyText(url).then(function () { say('Link copied — paste it in TikTok'); });
      } });
    addItem({ label: 'Copy link', icon: 'fas fa-link', bg: '#6B6255',
      onClick: function () { copyText(url).then(function () { say('Link copied ✓'); }); } });

    // Phones: the device's own share sheet lists every app installed
    if (navigator.share) {
      addItem({ label: 'More apps', icon: 'fas fa-ellipsis', bg: '#3A352D',
        onClick: function () {
          navigator.share({ title: title, text: text, url: url }).catch(function () { /* cancelled */ });
        } });
    }

    overlay.classList.add('open');
    closeBtn.focus();
  }

  // One listener handles every Share button on the page
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.kadis-share-btn') : null;
    if (!b) return;
    e.preventDefault();
    openModal(b.getAttribute('data-slug'), b.getAttribute('data-title') || document.title);
  });

  // ---------- put a Share button on every post ----------
  function buildButton(slug, title) {
    var wrap = document.createElement('div');
    wrap.className = 'kadis-share';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'kadis-share-btn';
    b.setAttribute('data-slug', slug);
    b.setAttribute('data-title', title);
    b.setAttribute('aria-label', 'Share this article');
    b.innerHTML = '<i class="fas fa-share-nodes"></i> Share';
    wrap.appendChild(b);
    return wrap;
  }

  function scan() {
    // blog.html — a Share button at the end of every post panel
    document.querySelectorAll('#entryList .entry').forEach(function (entry) {
      var panel = entry.querySelector('.panel');
      if (!panel || panel.querySelector('.kadis-share')) return;
      var slug = (entry.id || '').replace(/^post-/, '');
      if (!slug) return;
      var h3 = entry.querySelector('.idx-main h3');
      var title = (h3 && h3.textContent.trim()) || document.title;
      panel.appendChild(buildButton(slug, title));
    });

    // post.html — a Share button under the title line, and one at the bottom
    var art = document.getElementById('articleRoot');
    if (art && art.querySelector('h1') && !art.querySelector('.kadis-share')) {
      var slug2 = (new URLSearchParams(location.search).get('slug') || '').trim();
      if (!slug2) return;
      var title2 = art.querySelector('h1').textContent.trim();
      var meta = art.querySelector('.meta');
      if (meta) meta.insertAdjacentElement('afterend', buildButton(slug2, title2));
      art.appendChild(buildButton(slug2, title2));
    }
  }

  // Posts load after the page (from the database), so watch for them.
  var queued = false;
  function queueScan() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; scan(); });
  }

  function start() {
    scan();
    new MutationObserver(queueScan).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
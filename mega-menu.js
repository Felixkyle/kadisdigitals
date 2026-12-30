/* ==========================================================
   KADIS — fills the existing "All Categories" dropdown (#megaMenu)
   with the live SUBCATEGORIES + product counts from Supabase.
   No category headings, just subcategories and numbers.
   Does nothing on pages that have no #megaMenu.
   ========================================================== */
(function () {
  if (window.__kadisMegaMenu) return;
  window.__kadisMegaMenu = true;

  var SB = 'https://xjaieymgmhberbkbucrh.supabase.co';
  var KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
  var CACHE_KEY = 'kadis_megamenu_v2', CACHE_MS = 10 * 60 * 1000;

  var CSS =
    '#megaMenu .mm-all{grid-column:1/-1;column-count:4;column-gap:30px}' +
    '#megaMenu .mm-all a{break-inside:avoid;-webkit-column-break-inside:avoid;line-height:1.35}' +
    '#megaMenu .mm-msg{grid-column:1/-1;padding:18px;text-align:center;color:var(--ink-dim,#9A9FA8);font-size:14px}' +
    '@media(max-width:1000px){#megaMenu .mm-all{column-count:3}}' +
    '@media(max-width:900px){#megaMenu .mm-all{column-count:2;column-gap:20px}}' +
    '@media(max-width:420px){#megaMenu .mm-all{column-count:1}}';

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var api = function (p) { return fetch(SB + '/rest/v1/' + p, { headers: { apikey: KEY } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };

  function load() {
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS) return Promise.resolve(c);
    } catch (e) {}
    return Promise.all([
      api('product_categories?select=id,parent_id,name,slug,sort_order,is_active&order=sort_order.asc&limit=5000'),
      api('products?select=category_ids&is_published=eq.true&limit=5000').catch(function () { return []; })
    ]).then(function (r) {
      var counts = {};
      r[1].forEach(function (p) { (p.category_ids || []).forEach(function (id) { counts[id] = (counts[id] || 0) + 1; }); });
      var out = { t: Date.now(), cats: r[0], counts: counts };
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(out)); } catch (e) {}
      return out;
    });
  }

  // flat list: every sub-category (2nd level) in shop order.
  // A top-level category with NO sub-categories is listed itself so it never disappears.
  function subList(data) {
    var by = {}, roots = [], any = Object.keys(data.counts).length > 0;
    data.cats.forEach(function (r) { by[r.id] = { id: r.id, pid: r.parent_id, name: r.name, slug: r.slug, o: r.sort_order || 0, on: r.is_active !== false, kids: [], parent: null }; });
    Object.keys(by).forEach(function (id) { var n = by[id]; if (n.pid && by[n.pid]) { n.parent = by[n.pid]; n.parent.kids.push(n); } else roots.push(n); });
    var cmp = function (a, b) { return (a.o - b.o) || a.name.localeCompare(b.name); };
    roots.sort(cmp);
    function ok(n) {
      for (var x = n; x; x = x.parent) if (!x.on) return false;
      return !any || (data.counts[n.id] || 0) > 0;
    }
    var list = [];
    roots.forEach(function (r) {
      if (!r.on) return;
      var kids = r.kids.slice().sort(cmp).filter(ok);
      if (kids.length) kids.forEach(function (k) { list.push(k); });
      else if (ok(r)) list.push(r);
    });
    return { list: list, counts: data.counts, any: any };
  }

  function init() {
    var menu = document.getElementById('megaMenu');
    if (!menu) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    menu.innerHTML = '<div class="mm-msg">Loading categories…</div>';

    load().then(function (data) {
      var s = subList(data);
      if (!s.list.length) throw new Error('empty');
      menu.innerHTML = '<div class="mega-col mm-all">' + s.list.map(function (n) {
        return '<a href="shop.html?c=' + encodeURIComponent(n.slug) + '"><span>' + esc(n.name) + '</span>' +
          (s.any ? '<small>' + (s.counts[n.id] || 0) + '</small>' : '') + '</a>';
      }).join('') + '</div>';
    }).catch(function () {
      menu.innerHTML = '<div class="mm-msg">Could not load categories. <a href="shop.html" style="color:var(--amber-soft,#E8A15E)">Open the shop →</a></div>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

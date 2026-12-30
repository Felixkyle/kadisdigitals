/* ==========================================================
   KADIS site-wide product search

   - Suggestion clicked      -> shop.html?p=<product id>
   - Search button or Enter  -> shop.html?q=<words>
   - Never opens the request form by itself.

   Products are loaded from Supabase once, then matched in the
   browser. shop.html uses window.KadisSearch.find() too.
   ========================================================== */
(function () {
  var SB_URL = "https://xjaieymgmhberbkbucrh.supabase.co";
  var SB_KEY = "sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6"; // public anon key
  var FIELDS = "id,category,subcategory,brand,name,price,price_note,price_prefix,image_url,tags";
  var cache = null;

  var css = `
  .search-row .search-bar { overflow: visible; min-width: 0; }
  .kss-wrap { position: relative; display: flex; flex: 1; align-items: stretch; min-width: 0; }
  .search-bar .kss-wrap input { flex: 1 1 0; min-width: 0; width: 100%; }
  .search-bar .kss-wrap .go { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 0 9px 9px 0; }
  .kss-ico { width: 18px; height: 18px; flex: none; }
  .kss-results {
    position: absolute; top: calc(100% + 8px); left: 0; right: 0;
    background: var(--bg-2, #131519); border: 1px solid var(--line-bright, rgba(255,255,255,.13));
    border-radius: 12px; max-height: min(420px, 60vh); overflow-y: auto; z-index: 500;
    box-shadow: 0 20px 50px rgba(0,0,0,.5); display: none;
  }
  .kss-results.open { display: block; }
  .kss-item { display: flex; align-items: center; gap: 12px; padding: 10px 14px; color: var(--ink, #EDEEEC); border-bottom: 1px solid var(--line, rgba(255,255,255,.07)); }
  .kss-item:hover, .kss-item.active { background: var(--bg-3, #1A1D22); }
  .kss-thumb { width: 40px; height: 40px; border-radius: 8px; background: var(--bg-3, #1A1D22); object-fit: cover; flex: none; }
  .kss-body { min-width: 0; flex: 1; }
  .kss-name { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .kss-meta { font-size: 11.5px; color: var(--ink-dim, #9A9FA8); margin-top: 2px; }
  .kss-price { font-size: 13px; font-weight: 700; color: var(--amber-soft, #E8A15E); white-space: nowrap; }
  .kss-empty { padding: 16px; font-size: 13px; color: var(--ink-dim, #9A9FA8); text-align: center; }
  .kss-empty a, .kss-all { color: var(--amber-soft, #E8A15E); font-weight: 700; }
  .kss-all { display: block; padding: 12px; text-align: center; font-size: 13px; }

  @media (max-width: 640px) {
    .search-row .wrap { flex-wrap: wrap; padding-left: 14px !important; padding-right: 14px !important; }
    .search-row .search-bar { flex: 1 1 100% !important; width: 100% !important; }
    .search-bar .kss-wrap input { font-size: 16px; padding: 12px; }  /* 16px stops iPhone zooming */
    .search-bar .kss-wrap .go { width: 50px !important; min-height: 46px; padding: 0 !important; }
    .search-bar .go .kss-label { display: none; }
    .kss-ico { width: 21px; height: 21px; }
    .kss-thumb { width: 34px; height: 34px; }
  }

  @keyframes kssHighlight {
    0% { box-shadow: 0 0 0 3px rgba(217,119,46,.9); }
    100% { box-shadow: 0 0 0 3px rgba(217,119,46,0); }
  }
  .kss-highlight { animation: kssHighlight 1.8s ease-out 2; border-radius: 18px; }
  `;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function norm(s) { return String(s || "").toLowerCase(); }
  function single(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function shopUrl(q) { return "shop.html?q=" + encodeURIComponent(q.trim()); }

  function loadPage(offset, soFar) {
    var url = SB_URL + "/rest/v1/products?select=" + FIELDS + "&is_published=eq.true&order=id.asc&limit=1000&offset=" + offset;
    return fetch(url, { headers: { apikey: SB_KEY } })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (rows) {
        var all = soFar.concat(rows);
        return rows.length === 1000 ? loadPage(offset + 1000, all) : all;
      });
  }
  function loadAll() {
    if (!cache) cache = loadPage(0, []).catch(function (e) { cache = null; throw e; });
    return cache;
  }

  function find(query) {
    var q = norm(query).trim();
    var terms = q.split(/\s+/).filter(Boolean);
    if (!terms.length) return Promise.resolve([]);
    return loadAll().then(function (rows) {
      var hits = [];
      rows.forEach(function (p) {
        var name = norm(p.name);
        var hay = norm([p.name, p.brand, p.subcategory, p.category].concat(p.tags || []).join(" "));
        var ok = terms.every(function (t) { return hay.indexOf(t) >= 0 || hay.indexOf(single(t)) >= 0; });
        if (ok) hits.push({ p: p, score: name.indexOf(q) === 0 ? 3 : name.indexOf(q) >= 0 ? 2 : 1 });
      });
      return hits.sort(function (a, b) { return b.score - a.score; }).map(function (h) { return h.p; });
    });
  }
  window.KadisSearch = { find: find };

  function price(p) {
    if (p.price == null) return p.price_note || "";
    return (p.price_prefix ? p.price_prefix + " " : "") + "\u20A6" + Number(p.price).toLocaleString("en-NG");
  }

  function initBox(input, btn) {
    var wrap = document.createElement("div");
    wrap.className = "kss-wrap";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    if (btn) {
      wrap.appendChild(btn);
      btn.type = "button";
      btn.setAttribute("aria-label", "Search");
      btn.innerHTML = '<svg class="kss-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span class="kss-label">Search</span>';
    }
    if (window.innerWidth <= 640) input.placeholder = "Search products\u2026";

    var box = document.createElement("div");
    box.className = "kss-results";
    wrap.appendChild(box);
    var active = -1, token = 0, timer = null;

    function close() { box.classList.remove("open"); }
    function show(html) { box.innerHTML = html; box.classList.add("open"); active = -1; }

    function run(delay) {
      clearTimeout(timer);
      var value = input.value, my = ++token;
      if (!value.trim()) { close(); return; }
      timer = setTimeout(function () {
        find(value).then(function (list) {
          if (my !== token) return;
          if (!list.length) {
            show('<div class="kss-empty">No products matched "' + esc(value) + '".<br><a href="shop.html">Browse the shop</a></div>');
            return;
          }
          show(list.slice(0, 6).map(function (p) {
            var img = /^(https?:\/\/|\/|\.\/|images\/)/i.test(p.image_url || "") ? '<img class="kss-thumb" src="' + esc(p.image_url) + '" alt="" loading="lazy">' : '<span class="kss-thumb"></span>';
            return '<a class="kss-item" href="shop.html?p=' + encodeURIComponent(p.id) + '">' + img +
              '<div class="kss-body"><div class="kss-name">' + esc(p.name) + '</div><div class="kss-meta">' + esc(p.subcategory || p.brand || "") + '</div></div>' +
              '<div class="kss-price">' + esc(price(p)) + '</div></a>';
          }).join("") + '<a class="kss-all" href="' + esc(shopUrl(value)) + '">See all ' + list.length + ' in the shop</a>');
        }).catch(function () {
          if (my === token) show('<div class="kss-empty">Search could not load. Check your connection and try again.</div>');
        });
      }, delay);
    }

    function submit() { if (input.value.trim()) window.location.href = shopUrl(input.value); else input.focus(); }

    input.addEventListener("input", function () { run(200); });
    input.addEventListener("focus", function () { run(0); });
    input.addEventListener("keydown", function (e) {
      var items = box.querySelectorAll(".kss-item");
      if (e.key === "Enter") {
        e.preventDefault();
        if (active >= 0 && items[active] && box.classList.contains("open")) window.location.href = items[active].getAttribute("href");
        else submit();
      } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && items.length) {
        e.preventDefault();
        active = Math.max(0, Math.min(items.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
        items.forEach(function (it, i) { it.classList.toggle("active", i === active); });
      } else if (e.key === "Escape") close();
    });
    if (btn) btn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); submit(); });
    document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) close(); });
  }

  function init() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    var input = document.getElementById("siteSearch");
    if (input) initBox(input, document.getElementById("siteSearchBtn"));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
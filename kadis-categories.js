/* ============================================================
   KADIS DIGITALS — shared product-category tools (admin side)
   Used by kadisCategories.html, and by the product form (kadisProducts.html)
   so the person adding a product can tick as many categories as they need.

   KadisCats.fromRows(rows)               rows from the product_categories table -> tree
   KadisCats.normalize(tree, ids)         adds the parent levels of every picked category
   KadisCats.pathLabel(node)              "CCTV & Video Surveillance Systems › CCTV Cameras › IP Cameras"
   KadisCats.mountPicker(el, tree, ids, onChange)   a searchable tick-box tree
   ============================================================ */
(function () {
  'use strict';
  var K = window.KadisCats = {};

  K.fromRows = function (rows) {
    var byId = {}, roots = [];
    (rows || []).forEach(function (r) {
      byId[r.id] = { id: r.id, parent_id: r.parent_id, name: r.name, slug: r.slug, sort_order: r.sort_order || 0, is_active: r.is_active !== false, children: [], parent: null };
    });
    Object.keys(byId).forEach(function (id) {
      var n = byId[id];
      if (n.parent_id && byId[n.parent_id]) { n.parent = byId[n.parent_id]; n.parent.children.push(n); } else roots.push(n);
    });
    var cmp = function (a, b) { return (a.sort_order - b.sort_order) || a.name.localeCompare(b.name); };
    (function sortAll(list, depth) { list.sort(cmp); list.forEach(function (n) { n.depth = depth; sortAll(n.children, depth + 1); }); })(roots, 1);
    var bySlug = {}; Object.keys(byId).forEach(function (id) { bySlug[byId[id].slug] = byId[id]; });
    return { byId: byId, bySlug: bySlug, roots: roots };
  };

  K.ancestors = function (node) { var out = []; while (node && node.parent) { node = node.parent; out.push(node); } return out; };
  K.descendants = function (node) { var out = []; (function walk(n) { n.children.forEach(function (c) { out.push(c); walk(c); }); })(node); return out; };
  K.pathNodes = function (node) { return K.ancestors(node).reverse().concat([node]); };
  K.pathLabel = function (node) { return K.pathNodes(node).map(function (n) { return n.name; }).join(' \u203A '); };

  // every picked category brings its parents along, so the product shows at every level
  K.normalize = function (tree, ids) {
    var set = {};
    (ids || []).forEach(function (id) {
      var n = tree.byId[id]; if (!n) return;
      set[id] = 1; K.ancestors(n).forEach(function (a) { set[a.id] = 1; });
    });
    return Object.keys(set);
  };

  // ---------- styles (injected once) ----------
  var css = '.kc-box{border:1px solid var(--line-bright,#2a2d34);border-radius:12px;background:var(--bg,#0B0C0F);overflow:hidden}' +
    '.kc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px;border-bottom:1px solid var(--line,#1f2228);min-height:44px}' +
    '.kc-chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--amber-soft,#E8A15E);background:rgba(217,119,46,.12);border:1px solid rgba(217,119,46,.3);padding:4px 6px 4px 10px;border-radius:99px}' +
    '.kc-chip button{background:none;border:none;color:inherit;cursor:pointer;opacity:.7;font-size:12px;padding:0 3px}.kc-chip button:hover{opacity:1;color:var(--danger,#E05252)}' +
    '.kc-none{color:var(--ink-dimmer,#5C616A);font-size:12.5px;padding:3px 2px}' +
    '.kc-search{width:100%;border:none;border-bottom:1px solid var(--line,#1f2228);background:transparent;color:var(--ink,#EDEEEC);padding:11px 12px;outline:none;font-size:14px}' +
    '.kc-list{max-height:320px;overflow:auto;padding:6px 6px 10px}' +
    '.kc-list ul{list-style:none;margin:0;padding:0}.kc-list ul ul{margin-left:18px;border-left:1px solid var(--line,#1f2228);padding-left:6px}' +
    '.kc-row{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:8px;font-size:13.5px;cursor:pointer}.kc-row:hover{background:var(--bg-3,#1A1D22)}' +
    '.kc-row input{accent-color:var(--amber,#D9772E);width:16px;height:16px;flex:none;cursor:pointer}' +
    '.kc-tw{width:18px;text-align:center;color:var(--ink-dim,#9A9FA8);flex:none;user-select:none;font-size:11px}' +
    '.kc-row.lvl1{font-weight:700}.kc-row.off{opacity:.5}';
  function injectCss() { if (document.getElementById('kc-css')) return; var s = document.createElement('style'); s.id = 'kc-css'; s.textContent = css; document.head.appendChild(s); }

  // ---------- the tick-box tree ----------
  K.mountPicker = function (el, tree, initial, onChange) {
    injectCss();
    var sel = {}; K.normalize(tree, initial).forEach(function (id) { sel[id] = 1; });
    var open = {}, query = '';
    el.innerHTML = '<div class="kc-box"><div class="kc-chips"></div><input class="kc-search" type="search" placeholder="Search categories…" autocomplete="off"><div class="kc-list"></div></div>';
    var chipsEl = el.querySelector('.kc-chips'), listEl = el.querySelector('.kc-list'), searchEl = el.querySelector('.kc-search');

    function hasSelDesc(n) { return K.descendants(n).some(function (d) { return sel[d.id]; }); }
    function leaves() { return Object.keys(sel).map(function (id) { return tree.byId[id]; }).filter(function (n) { return n && !hasSelDesc(n); }); }
    function changed() { if (onChange) onChange(Object.keys(sel)); }

    function tick(n) { sel[n.id] = 1; K.ancestors(n).forEach(function (a) { sel[a.id] = 1; }); }
    function untick(n) {
      delete sel[n.id]; K.descendants(n).forEach(function (d) { delete sel[d.id]; });
      K.ancestors(n).forEach(function (a) { if (sel[a.id] && !hasSelDesc(a)) delete sel[a.id]; });
    }

    function renderChips() {
      var ls = leaves();
      chipsEl.innerHTML = '';
      if (!ls.length) { chipsEl.innerHTML = '<span class="kc-none">No category picked yet. Tick as many as you need below.</span>'; return; }
      ls.forEach(function (n) {
        var c = document.createElement('span'); c.className = 'kc-chip'; c.appendChild(document.createTextNode(K.pathLabel(n) + ' '));
        var b = document.createElement('button'); b.type = 'button'; b.textContent = '\u2715'; b.setAttribute('aria-label', 'Remove');
        b.onclick = function () { untick(n); renderAll(); changed(); };
        c.appendChild(b); chipsEl.appendChild(c);
      });
    }

    function matches(n) { return n.name.toLowerCase().indexOf(query) >= 0 || n.children.some(matches); }

    function renderList() {
      var top = listEl.scrollTop;
      function build(nodes) {
        var ul = document.createElement('ul');
        nodes.forEach(function (n) {
          if (query && !matches(n)) return;
          var li = document.createElement('li');
          var row = document.createElement('div'); row.className = 'kc-row lvl' + n.depth + (n.is_active ? '' : ' off');
          var tw = document.createElement('span'); tw.className = 'kc-tw';
          var isOpen = query ? true : !!open[n.id];
          tw.textContent = n.children.length ? (isOpen ? '\u25BE' : '\u25B8') : '';
          var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!sel[n.id];
          var label = document.createElement('span'); label.textContent = n.name + (n.is_active ? '' : ' (hidden)');
          row.appendChild(tw); row.appendChild(cb); row.appendChild(label);
          tw.onclick = function (e) { e.stopPropagation(); open[n.id] = !open[n.id]; renderList(); };
          cb.onclick = function (e) { e.stopPropagation(); if (cb.checked) { tick(n); open[n.id] = true; } else untick(n); renderAll(); changed(); };
          row.onclick = function (e) { if (e.target !== cb && n.children.length) { open[n.id] = !open[n.id]; renderList(); } };
          li.appendChild(row);
          if (n.children.length && isOpen) li.appendChild(build(n.children));
          ul.appendChild(li);
        });
        return ul;
      }
      listEl.innerHTML = ''; listEl.appendChild(build(tree.roots)); listEl.scrollTop = top;
    }
    function renderAll() { renderChips(); renderList(); }

    // open the branches that already hold something
    Object.keys(sel).forEach(function (id) { var n = tree.byId[id]; if (n) K.ancestors(n).forEach(function (a) { open[a.id] = true; }); });
    searchEl.addEventListener('input', function () { query = searchEl.value.trim().toLowerCase(); renderList(); });
    renderAll();

    return {
      getIds: function () { return Object.keys(sel); },
      setIds: function (ids) { sel = {}; K.normalize(tree, ids).forEach(function (id) { sel[id] = 1; }); renderAll(); }
    };
  };

  // ---------- dropdown picker: Category -> Subcategory -> Product type, then "+ Add" ----------
  // Used by the product form and the "Choose categories..." box on the Sort products tab.
  // opts (optional): { admin: bool, onAddCategory: function(parentNode) }
  K.mountDropdownPicker = function (el, tree, initial, onChange, opts) {
    injectCss();
    opts = opts || {};
    var sel = {}; K.normalize(tree, initial).forEach(function (id) { sel[id] = 1; });
    el.innerHTML = '<div class="kc-box"><div class="kc-chips"></div>' +
      '<div class="kc-dd" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:10px"></div>' +
      '<div style="padding:0 10px 10px;display:flex;gap:8px;flex-wrap:wrap"></div></div>';
    var chipsEl = el.querySelector('.kc-chips'), ddEl = el.querySelector('.kc-dd'), barEl = ddEl.nextSibling;
    var chosen = [null, null, null]; // picked node at each level

    function hasSelDesc(n) { return K.descendants(n).some(function (d) { return sel[d.id]; }); }
    function leaves() { return Object.keys(sel).map(function (id) { return tree.byId[id]; }).filter(function (n) { return n && !hasSelDesc(n); }); }
    function changed() { if (onChange) onChange(Object.keys(sel)); }
    function untick(n) {
      delete sel[n.id]; K.descendants(n).forEach(function (d) { delete sel[d.id]; });
      K.ancestors(n).forEach(function (a) { if (sel[a.id] && !hasSelDesc(a)) delete sel[a.id]; });
    }
    function kids(n) { return (n ? n.children : tree.roots).filter(function (c) { return c.is_active || opts.admin; }); }

    function renderChips() {
      var ls = leaves(); chipsEl.innerHTML = '';
      if (!ls.length) { chipsEl.innerHTML = '<span class="kc-none">No category picked yet.</span>'; return; }
      ls.forEach(function (n) {
        var c = document.createElement('span'); c.className = 'kc-chip'; c.appendChild(document.createTextNode(K.pathLabel(n) + ' '));
        var b = document.createElement('button'); b.type = 'button'; b.textContent = '\u2715'; b.setAttribute('aria-label', 'Remove');
        b.onclick = function () { untick(n); renderChips(); changed(); };
        c.appendChild(b); chipsEl.appendChild(c);
      });
    }

    var selStyle = 'width:100%;padding:9px 10px;border-radius:10px;border:1px solid var(--line-bright,#2a2d34);background:var(--bg-2,#131519);color:var(--ink,#EDEEEC);font-size:13.5px';
    function renderDropdowns() {
      ddEl.innerHTML = '';
      var labels = ['Category', 'Subcategory', 'Product type'];
      for (var lvl = 0; lvl < 3; lvl++) {
        var parent = lvl === 0 ? null : chosen[lvl - 1];
        if (lvl > 0 && !parent) break;
        var list = kids(parent);
        if (lvl > 0 && !list.length) break;
        (function (lvl, list) {
          var s = document.createElement('select'); s.style.cssText = selStyle;
          s.innerHTML = '<option value="">' + (lvl === 0 ? 'Choose category\u2026' : 'Any ' + labels[lvl].toLowerCase() + ' (optional)') + '</option>' +
            list.map(function (n) { return '<option value="' + n.id + '">' + n.name.replace(/&/g, '&amp;').replace(/</g, '&lt;') + (n.is_active ? '' : ' (hidden)') + '</option>'; }).join('');
          s.value = chosen[lvl] ? chosen[lvl].id : '';
          s.onchange = function () {
            chosen[lvl] = s.value ? tree.byId[s.value] : null;
            for (var j = lvl + 1; j < 3; j++) chosen[j] = null;
            renderDropdowns();
          };
          ddEl.appendChild(s);
        })(lvl, list);
      }
    }

    function renderBar() {
      barEl.innerHTML = '';
      var add = document.createElement('button'); add.type = 'button'; add.className = 'btn primary'; add.textContent = '+ Add';
      add.onclick = function () {
        var node = chosen[2] || chosen[1] || chosen[0];
        if (!node) return;
        sel[node.id] = 1; K.ancestors(node).forEach(function (a) { sel[a.id] = 1; });
        chosen = [null, null, null]; renderDropdowns(); renderChips(); changed();
      };
      barEl.appendChild(add);
      if (opts.admin && opts.onAddCategory) {
        var nw = document.createElement('button'); nw.type = 'button'; nw.className = 'btn'; nw.textContent = 'New category here\u2026';
        nw.onclick = function () { opts.onAddCategory(chosen[2] || chosen[1] || chosen[0] || null); };
        barEl.appendChild(nw);
      }
    }

    renderChips(); renderDropdowns(); renderBar();
    return {
      getIds: function () { return Object.keys(sel); },
      setIds: function (ids) { sel = {}; K.normalize(tree, ids).forEach(function (id) { sel[id] = 1; }); chosen = [null, null, null]; renderChips(); renderDropdowns(); }
    };
  };
})();
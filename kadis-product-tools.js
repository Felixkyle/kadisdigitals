/* ============================================================
   KADIS DIGITALS — product admin add-on

   Add these two script lines to kadisProducts.html, just before the
   closing body tag (kadis-categories.js first, then this file).
   Nothing else in your admin is changed.

   What it adds, without touching anything else in your admin:
   • everybody: a tick-box "Categories" picker in the product form (two or more allowed)
   • everybody: a numbers strip on the Products tab (how many products added)
   • super admin only: "Categories" tab (add / rename / reorder / hide / delete)
                       and "Sort products" tab (put existing products into categories)
   Uploaders can pick categories but can never create or change them
   (the database enforces this too — see product-categories-setup.sql).
   ============================================================ */
(function () {
  'use strict';
  if (typeof sb === 'undefined' || typeof state === 'undefined' || !window.KadisCats) { console.warn('kadis-product-tools: admin not found'); return; }

  var K = window.KadisCats;
  var tree = null, picker = null, counts = {}, prodAll = [], selected = {}, sugg = {}, openN = {}, shown = 120, ready = false, setupMissing = false;
  var LEGACY_DEFAULT = 'shop';   // value stored in the old "category page" column for products that use the new categories

  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); }); if (html != null) e.innerHTML = html; return e; }
  var slugify = function (s) { return String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); };

  /* ---------- styles ---------- */
  var css = el('style', null,
    '.kt-stats{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 16px}' +
    '.kt-stat{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 14px;font-size:12.5px;color:var(--ink-dim)}.kt-stat b{display:block;font-family:"Sora",sans-serif;font-size:20px;color:var(--ink);line-height:1.2}' +
    '.kt-who{display:flex;flex-wrap:wrap;gap:8px;margin:-6px 0 16px;align-items:center;font-size:12.5px;color:var(--ink-dim)}' +
    '.kt-who button{background:var(--bg);border:1px solid var(--line-bright);border-radius:99px;padding:4px 12px;cursor:pointer;font-size:12.5px}.kt-who button:hover{border-color:var(--amber)}.kt-who button b{color:var(--amber-soft);margin-left:4px}' +
    '.kt-node{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:10px;border:1px solid transparent}.kt-node:hover{background:var(--bg-3);border-color:var(--line)}' +
    '.kt-node .tw{width:20px;text-align:center;color:var(--ink-dim);cursor:pointer;user-select:none;flex:none}.kt-node .nm{flex:1;min-width:0;cursor:pointer}.kt-node.l1 .nm{font-weight:700}.kt-node.off .nm{opacity:.45;text-decoration:line-through}' +
    '.kt-node .num{font-family:"Space Mono";font-size:11px;color:var(--ink-dimmer);flex:none}.kt-node .cnt{font-family:"Space Mono";font-size:11px;color:var(--amber-soft);border:1px solid rgba(217,119,46,.3);border-radius:99px;padding:1px 8px;flex:none}.kt-node .cnt.zero{color:var(--ink-dimmer);border-color:var(--line)}' +
    '.kt-node .acts{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;opacity:0;transition:.12s}.kt-node:hover .acts,.kt-node:focus-within .acts{opacity:1}@media(hover:none){.kt-node .acts{opacity:1}}' +
    '.kt-kids{margin-left:22px;border-left:1px solid var(--line);padding-left:8px}' +
    '.kt-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}' +
    '.kt-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 12px;background:var(--bg-3);border:1px solid var(--line-bright);border-radius:12px;margin-bottom:12px;position:sticky;top:64px;z-index:5}.kt-bar .grow{flex:1;font-size:13px;color:var(--ink-dim)}' +
    '.kt-row{display:grid;grid-template-columns:24px 48px 1.3fr 1.6fr;gap:12px;align-items:start;padding:10px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;background:var(--bg)}.kt-row.sel{border-color:var(--amber)}' +
    '.kt-row .th{width:48px;height:48px;border-radius:8px;background:var(--bg-3) center/cover;border:1px solid var(--line)}.kt-row .pn{font-weight:700;font-size:13.5px;line-height:1.3}.kt-row .pm{font-size:12px;color:var(--ink-dim)}' +
    '.kt-chips{display:flex;flex-wrap:wrap;gap:5px}.kt-chip{font-size:11.5px;border:1px solid var(--line-bright);border-radius:99px;padding:2px 9px;color:var(--ink-dim)}.kt-chip.have{color:var(--amber-soft);border-color:rgba(217,119,46,.4);background:rgba(217,119,46,.08)}.kt-chip.sug{color:var(--moss);border-color:rgba(169,184,76,.5);border-style:dashed}.kt-none{color:var(--ink-dimmer);font-size:12px}' +
    '.kt-toolbar{display:grid;grid-template-columns:1.3fr 1fr 1fr 1.3fr auto;gap:10px;margin-bottom:12px;align-items:center}' +
    '.kt-modal textarea{min-height:200px;font-family:"Space Mono",monospace;font-size:12.5px;line-height:1.6}' +
    '@media(max-width:760px){.kt-toolbar{grid-template-columns:1fr}.kt-row{grid-template-columns:24px 44px 1fr}.kt-row .cats{grid-column:1/-1}}');
  document.head.appendChild(css);

  /* ---------- keep the old single "category page" column working ---------- */
  // New-system products are stored with category = 'shop' (they live on shop.html, found through their category ticks).
  function legacySelect() { return $('fCategory'); }
  function ensureOption(key, label) {
    var s = legacySelect(); if (!s || !key) return;
    if (![].some.call(s.options, function (o) { return o.value === key; })) s.appendChild(new Option(label || key, key));
    var f = $('fCat'); if (f && ![].some.call(f.options, function (o) { return o.value === key; })) f.appendChild(new Option(label || key, key));
  }

  /* ---------- load the category tree ---------- */
  async function loadTree() {
    var r = await sb.from('product_categories').select('id,parent_id,name,slug,sort_order,is_active').order('sort_order').limit(5000);
    if (r.error) { setupMissing = true; tree = K.fromRows([]); return false; }
    setupMissing = false; tree = K.fromRows(r.data || []); return true;
  }

  /* ---------- the tick-box picker inside the product form ---------- */
  function buildFormPicker() {
    var form = $('view-edit'), legacyGrid = legacySelect() && legacySelect().closest('.grid2');
    if (!form || !legacyGrid) return;
    var old = $('ktCatField'); var keep = picker ? picker.getIds() : [];
    if (!old) {
      old = el('div', { class: 'field', id: 'ktCatField' },
        '<label>Categories <span class="req">*</span></label><div id="ktPicker"></div>' +
        '<div class="hint">Choose a category, then a subcategory (and a product type if there is one), then press + Add. Repeat to put the same product in two, three or more places. Only the super admin can add new categories.</div>');
      legacyGrid.parentNode.insertBefore(old, legacyGrid);
      legacyGrid.style.display = 'none';           // the old single-page fields stay in place (and keep their values) but are hidden
      ensureOption(LEGACY_DEFAULT, 'Shop (new categories)'); if (typeof CAT_LABEL !== 'undefined') CAT_LABEL[LEGACY_DEFAULT] = 'Shop (new categories)';
    }
    var box = $('ktPicker');
    if (setupMissing) { box.innerHTML = '<div class="hint" style="color:var(--danger)">The category list is not set up yet. Ask the super admin to run product-categories-setup.sql.</div>'; picker = null; return; }
    picker = K.mountDropdownPicker(box, tree, keep, function () { if (typeof markDirty === 'function') markDirty(); }, { admin: state.user.role === 'admin', onAddCategory: function (parent) { addCat(parent); } });
  }

  /* ---------- hooks (they wrap your existing functions; nothing of yours is replaced) ---------- */
  function applyDefaults() { if (legacySelect() && !legacySelect().value) { ensureOption(LEGACY_DEFAULT, 'Shop (new categories)'); legacySelect().value = LEGACY_DEFAULT; } }

  var _reset = window.resetForm;
  if (typeof _reset === 'function') window.resetForm = function () { var r = _reset.apply(this, arguments); applyDefaults(); if (picker) picker.setIds([]); return r; };

  var _edit = window.editProduct;
  if (typeof _edit === 'function') window.editProduct = async function () {
    var r = await _edit.apply(this, arguments);
    var row = state.editingRow;
    if (row) {
      if (row.category) { ensureOption(row.category, row.category); legacySelect().value = row.category; } else applyDefaults();
      if (picker) picker.setIds(row.category_ids || []);
    }
    return r;
  };

  var _load = window.loadProducts;
  if (typeof _load === 'function') window.loadProducts = async function () { var r = await _load.apply(this, arguments); renderStats(); return r; };

  var _switch = window.switchTab;
  if (typeof _switch === 'function') window.switchTab = async function () { var r = await _switch.apply(this, arguments); syncPanels(); return r; };

  // saving: make sure the legacy field has a value, require a category for NEW products, and send the ticks to the database
  var view = $('view-edit');
  if (view) view.addEventListener('click', function (e) {
    if (!e.target.closest('#saveBtn')) return;
    applyDefaults();
    if (picker && !state.editingId && !picker.getIds().length) {
      e.stopPropagation(); e.preventDefault();
      var m = $('formMsg'); if (m) { m.className = 'msg error'; m.textContent = 'Tick at least one category for this product.'; }
      if (typeof toast === 'function') toast('Tick at least one category for this product.', 'error');
      var f = $('ktCatField'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, true);

  var _from = sb.from.bind(sb);
  sb.from = function (table) {
    var q = _from(table);
    if (table !== 'products') return q;
    ['insert', 'update'].forEach(function (m) {
      var o = q[m] && q[m].bind(q); if (!o) return;
      q[m] = function (rec) {
        if (picker && rec && !Array.isArray(rec) && typeof rec === 'object' && rec.full_description !== undefined && rec.category_ids === undefined) {
          rec.category_ids = K.normalize(tree, picker.getIds());
        }
        return o.apply(null, arguments);
      };
    });
    return q;
  };

  /* ---------- numbers strip (everyone) ---------- */
  function renderStats() {
    var host = $('ktStats');
    if (!host) { var list = $('view-list'); if (!list) return; host = el('div', { id: 'ktStats' }); var tb = list.querySelector('.toolbar'); list.insertBefore(host, tb); }
    var P = state.products || [], pub = P.filter(function (p) { return p.is_published; }).length, dr = P.length - pub, out = P.filter(function (p) { return p.status === 'out_of_stock'; }).length;
    var admin = state.user.role === 'admin';
    var mine = admin ? P.filter(function (p) { return p.created_by; }).length : P.length;
    var html = '<div class="kt-stats">' +
      (admin ? '<div class="kt-stat"><b>' + P.length + '</b>products in total</div><div class="kt-stat"><b>' + mine + '</b>added by the team</div>' : '<div class="kt-stat"><b>' + P.length + '</b>products you have added</div>') +
      '<div class="kt-stat"><b>' + pub + '</b>published</div><div class="kt-stat"><b>' + dr + '</b>drafts</div><div class="kt-stat"><b>' + out + '</b>out of stock</div></div>';
    if (admin) {
      var by = {}, names = {};
      P.forEach(function (p) { var k = p.created_by || 'legacy'; by[k] = (by[k] || 0) + 1; names[k] = p.created_by ? (p.created_by_name || 'Unknown') : 'Imported (original catalogue)'; });
      html += '<div class="kt-who"><span>Added by:</span>' + Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return '<button type="button" data-who="' + esc(k) + '">' + esc(names[k]) + '<b>' + by[k] + '</b></button>'; }).join('') + '</div>';
    }
    host.innerHTML = html;
    host.querySelectorAll('[data-who]').forEach(function (b) { b.onclick = function () { var s = $('fBy'); if (s) { s.value = b.getAttribute('data-who'); s.dispatchEvent(new Event('input')); } }; });
  }

  /* ============================================================
     SUPER ADMIN ONLY — Categories tab + Sort products tab
     ============================================================ */
  function recount() { counts = {}; prodAll.forEach(function (p) { (p.category_ids || []).forEach(function (id) { counts[id] = (counts[id] || 0) + 1; }); }); }
  async function loadProds() {
    var r = await sb.from('products').select('id,name,brand,image_url,category,subcategory,category_ids,is_published').order('updated_at', { ascending: false }).limit(5000);
    if (r.error) { toast('Could not load products: ' + r.error.message, 'error'); prodAll = []; } else prodAll = r.data || [];
    recount();
  }
  function syncPanels() {
    var c = $('view-cats'), s = $('view-sortp'); if (!c) return;
    c.hidden = state.tab !== 'cats'; s.hidden = state.tab !== 'sortp';
    if (state.tab === 'cats' || state.tab === 'sortp') {
      (async function () { await loadTree(); await loadProds(); fillFilters(); renderTree(); renderProducts(); buildFormPicker(); })();
    }
  }

  function buildAdminUi() {
    var tabs = $('tabs'), app = $('appView'); if (!tabs || !app || $('view-cats')) return;
    tabs.appendChild(el('button', { class: 'tab', 'data-tab': 'cats', type: 'button' }, 'Categories'));
    tabs.appendChild(el('button', { class: 'tab', 'data-tab': 'sortp', type: 'button' }, 'Sort products'));

    app.appendChild(el('div', { class: 'panel', id: 'view-cats', hidden: '' },
      '<h2>Product categories</h2><p class="sub">Three levels: <b>Category → Subcategory → Product type</b>. Only you can add, rename, reorder, hide or delete them. The number is how many products sit in each one.</p>' +
      '<div class="kt-tools"><button class="btn primary" id="ktAddTop" type="button">+ Add category</button><button class="btn" id="ktBulk" type="button">Paste a list to add many</button><button class="btn" id="ktExp" type="button">Expand all</button><button class="btn" id="ktCol" type="button">Collapse all</button></div>' +
      '<div id="ktTree"><div class="empty">Loading…</div></div>'));

    app.appendChild(el('div', { class: 'panel', id: 'view-sortp', hidden: '' },
      '<h2>Sort products into categories</h2><p class="sub">Your existing products keep working on their current pages. Here you give them their new categories — tick many at once, or let the tool suggest from the product name and check it.</p>' +
      '<div class="kt-toolbar"><input type="search" id="ktSearch" placeholder="Search name or brand…"><select id="ktPage"></select><select id="ktSubF"></select><select id="ktCatF"></select><label class="check"><input type="checkbox" id="ktOnlyNone" checked> Without categories only</label></div>' +
      '<div class="kt-bar"><label class="check"><input type="checkbox" id="ktSelAll"> Select all shown</label><span class="grow" id="ktSelInfo">0 selected</span>' +
      '<button class="btn sm" id="ktSuggest" type="button">Suggest categories</button><button class="btn sm" id="ktAccept" type="button">Accept suggestions</button><button class="btn sm primary" id="ktAssign" type="button">Choose categories…</button><button class="btn sm danger" id="ktClear" type="button">Clear categories</button></div>' +
      '<div id="ktProd"><div class="empty">Loading…</div></div><div style="text-align:center;margin-top:10px"><button class="btn sm" id="ktMore" type="button" hidden>Show more</button></div>'));

    $('ktAddTop').onclick = function () { addCat(null); };
    $('ktBulk').onclick = bulkAdd;
    $('ktExp').onclick = function () { Object.keys(tree.byId).forEach(function (id) { openN[id] = true; }); renderTree(); };
    $('ktCol').onclick = function () { openN = {}; renderTree(); };
    ['ktSearch', 'ktPage', 'ktSubF', 'ktCatF', 'ktOnlyNone'].forEach(function (id) { $(id).addEventListener('input', function () { if (id === 'ktPage') { $('ktSubF').value = ''; fillSubs(); } shown = 120; renderProducts(); }); });
    $('ktMore').onclick = function () { shown += 120; renderProducts(); };
    $('ktSelAll').onchange = function () { filtered().slice(0, shown).forEach(function (p) { if ($('ktSelAll').checked) selected[p.id] = 1; else delete selected[p.id]; }); renderProducts(); };
    $('ktSuggest').onclick = suggestAll; $('ktAccept').onclick = acceptSugg; $('ktAssign').onclick = assignModal; $('ktClear').onclick = clearCats;
  }

  /* ----- category tree ----- */
  function sibs(parent) { return parent ? parent.children : tree.roots; }
  function dupName(parent, name, except) { return sibs(parent).some(function (x) { return x !== except && x.name.toLowerCase() === name.toLowerCase(); }); }
  function uniqueSlug(name, parent) { var s = slugify(name) || 'category'; if (!tree.bySlug[s]) return s; var s2 = slugify((parent ? parent.slug + ' ' : '') + name); if (!tree.bySlug[s2]) return s2; var i = 2; while (tree.bySlug[s2 + '-' + i]) i++; return s2 + '-' + i; }
  function flatRows() { return Object.keys(tree.byId).map(function (id) { var n = tree.byId[id]; return { id: n.id, parent_id: n.parent_id, name: n.name, slug: n.slug, sort_order: n.sort_order, is_active: n.is_active }; }); }

  function renderTree() {
    var box = $('ktTree'); if (!box || !tree) return; box.innerHTML = '';
    if (setupMissing) { box.innerHTML = '<div class="empty">The category list is not set up yet. Run product-categories-setup.sql in Supabase first.</div>'; return; }
    if (!tree.roots.length) { box.innerHTML = '<div class="empty">No categories yet. Add one above.</div>'; return; }
    (function build(nodes, parentEl) {
      nodes.forEach(function (n) {
        var wrap = el('div'), row = el('div', { class: 'kt-node l' + n.depth + (n.is_active ? '' : ' off') });
        var tw = el('span', { class: 'tw' }); tw.textContent = n.children.length ? (openN[n.id] ? '▾' : '▸') : ''; tw.onclick = function () { openN[n.id] = !openN[n.id]; renderTree(); };
        var num = el('span', { class: 'num' }); num.textContent = n.depth === 1 ? String(n.sort_order).padStart(2, '0') : '';
        var nm = el('span', { class: 'nm' }); nm.textContent = n.name; nm.onclick = tw.onclick;
        var c = counts[n.id] || 0, cnt = el('span', { class: 'cnt' + (c ? '' : ' zero') }); cnt.textContent = c;
        var acts = el('span', { class: 'acts' });
        function mk(t, f, cls) { var b = el('button', { type: 'button', class: 'btn sm ' + (cls || '') }); b.textContent = t; b.onclick = f; acts.appendChild(b); }
        if (n.depth < 3) mk('+ Add inside', function () { addCat(n); });
        mk('Rename', function () { renameCat(n); }); mk('↑', function () { moveCat(n, -1); }); mk('↓', function () { moveCat(n, 1); });
        mk(n.is_active ? 'Hide' : 'Show', function () { toggleCat(n); }); mk('Delete', function () { deleteCat(n); }, 'danger');
        row.appendChild(tw); row.appendChild(num); row.appendChild(nm); row.appendChild(cnt); row.appendChild(acts); wrap.appendChild(row);
        if (n.children.length && openN[n.id]) { var k = el('div', { class: 'kt-kids' }); build(n.children, k); wrap.appendChild(k); }
        parentEl.appendChild(wrap);
      });
    })(tree.roots, box);
  }
  async function insertCat(parent, name) {
    var order = sibs(parent).reduce(function (m, x) { return Math.max(m, x.sort_order); }, 0) + 1;
    var r = await sb.from('product_categories').insert({ name: name, slug: uniqueSlug(name, parent), parent_id: parent ? parent.id : null, sort_order: order }).select('id,parent_id,name,slug,sort_order,is_active').single();
    if (r.error) throw new Error(r.error.message);
    var rows = flatRows(); rows.push(r.data); tree = K.fromRows(rows); return tree.byId[r.data.id];
  }
  async function addCat(parent) {
    var name = (prompt(parent ? 'New category inside "' + parent.name + '":' : 'New top-level category name:') || '').trim().replace(/\s+/g, ' '); if (!name) return;
    if (dupName(parent, name)) return toast('"' + name + '" already exists there.', 'error');
    try { await insertCat(parent, name); if (parent) openN[parent.id] = true; renderTree(); fillFilters(); buildFormPicker(); toast('Added "' + name + '"', 'ok'); } catch (e) { toast(e.message, 'error'); }
  }
  async function renameCat(n) {
    var name = (prompt('Rename "' + n.name + '" to:', n.name) || '').trim().replace(/\s+/g, ' '); if (!name || name === n.name) return;
    if (dupName(n.parent, name, n)) return toast('"' + name + '" already exists there.', 'error');
    var r = await sb.from('product_categories').update({ name: name }).eq('id', n.id); if (r.error) return toast(r.error.message, 'error');
    n.name = name; renderTree(); fillFilters(); buildFormPicker(); renderProducts(); toast('Renamed', 'ok');
  }
  async function toggleCat(n) { var v = !n.is_active; var r = await sb.from('product_categories').update({ is_active: v }).eq('id', n.id); if (r.error) return toast(r.error.message, 'error'); n.is_active = v; renderTree(); toast(v ? 'Shown on the shop' : 'Hidden from the shop', 'ok'); }
  async function moveCat(n, dir) {
    var list = sibs(n.parent), i = list.indexOf(n), j = i + dir; if (j < 0 || j >= list.length) return;
    var order = list.slice(); order.splice(i, 1); order.splice(j, 0, n);
    var rows = order.map(function (x, k) { return { id: x.id, name: x.name, slug: x.slug, parent_id: x.parent_id, sort_order: k + 1, is_active: x.is_active }; });
    var r = await sb.from('product_categories').upsert(rows, { onConflict: 'id' }); if (r.error) return toast(r.error.message, 'error');
    order.forEach(function (x, k) { x.sort_order = k + 1; }); list.sort(function (a, b) { return a.sort_order - b.sort_order; }); renderTree(); buildFormPicker();
  }
  async function deleteCat(n) {
    if (n.children.length) return toast('"' + n.name + '" still has ' + n.children.length + ' item(s) inside. Remove or move those first — or use Hide.', 'error');
    var c = counts[n.id] || 0; if (c) return toast(c + ' product(s) are in "' + n.name + '". Re-sort them first — or use Hide.', 'error');
    if (!(await confirmBox('Delete "' + n.name + '"?', 'This cannot be undone.', 'Delete', true))) return;
    var r = await sb.from('product_categories').delete().eq('id', n.id); if (r.error) return toast(r.error.message, 'error');
    tree = K.fromRows(flatRows().filter(function (x) { return x.id !== n.id; })); renderTree(); fillFilters(); buildFormPicker(); toast('Deleted', 'ok');
  }

  function parseOutline(text) {
    var out = [], hasHash = /^\s*#/m.test(text);
    text.split(/\r?\n/).forEach(function (raw) {
      if (!raw.trim()) return;
      var line = raw.replace(/\t/g, '  '), indent = line.match(/^\s*/)[0].length, head = /^\s*#+\s*/.test(line);
      line = line.replace(/^\s*#+\s*/, '').replace(/^\s*[*\-•]\s*/, '').replace(/^\s*\d+[.)]\s+/, '').trim().replace(/\s+/g, ' ');
      if (line) out.push({ name: line, indent: head ? -1 : indent, head: head });
    });
    var stack = [];
    out.forEach(function (it) {
      if (it.head) { it.depth = 0; stack.length = 0; stack.push(-1); return; }
      while (stack.length > 1 && stack[stack.length - 1] >= it.indent) stack.pop();
      if (!stack.length || stack[stack.length - 1] < it.indent) stack.push(it.indent);
      it.depth = stack.length - 1; if (hasHash && it.depth < 1) it.depth = 1;
    });
    return out;
  }
  function bulkAdd() {
    var flat = []; (function w(ns) { ns.forEach(function (n) { if (n.depth < 3) flat.push(n); w(n.children); }); })(tree.roots);
    var bg = el('div', { class: 'modal-bg' }, '<div class="modal kt-modal" style="max-width:640px"><h3>Paste a list to add many</h3><p>One name per line. Indent (or use bullets) to make subcategories. Lines starting with # are top-level. Names that already exist are skipped. Maximum depth is 3 levels.</p>' +
      '<div class="field"><label>Add inside</label><select id="ktBkParent"></select></div><div class="field"><textarea id="ktBkText" placeholder="## 30. Example Category&#10;* Example Subcategory&#10;  * Example Product Type"></textarea></div><div class="msg error" id="ktBkMsg"></div>' +
      '<div class="row"><button class="btn" data-r="0" type="button">Cancel</button><button class="btn primary" data-r="1" type="button">Add them</button></div></div>');
    document.body.appendChild(bg);
    var sel = bg.querySelector('#ktBkParent'); sel.innerHTML = '<option value="">Top level (new categories)</option>' + flat.map(function (n) { return '<option value="' + n.id + '">' + esc('— '.repeat(n.depth - 1) + n.name) + '</option>'; }).join('');
    bg.onclick = async function (e) {
      var r = e.target.dataset && e.target.dataset.r; if (r === '0' || e.target === bg) return bg.remove(); if (r !== '1') return;
      var items = parseOutline(bg.querySelector('#ktBkText').value), msg = bg.querySelector('#ktBkMsg'); if (!items.length) { msg.textContent = 'Nothing to add.'; return; }
      var base = sel.value ? tree.byId[sel.value] : null, baseDepth = base ? base.depth : 0;
      if (items.some(function (i) { return baseDepth + i.depth + 1 > 3; })) { msg.textContent = 'That goes deeper than 3 levels. Pick a higher "Add inside" or flatten the list.'; return; }
      var added = 0, skipped = 0, path = [];
      try {
        for (var k = 0; k < items.length; k++) {
          var it = items[k], parent = it.depth === 0 ? base : path[it.depth - 1];
          var node = sibs(parent).filter(function (x) { return x.name.toLowerCase() === it.name.toLowerCase(); })[0];
          if (node) skipped++; else { node = await insertCat(parent, it.name); added++; }
          path.length = it.depth; path[it.depth] = node;
        }
      } catch (err) { msg.textContent = err.message; }
      bg.remove(); renderTree(); fillFilters(); buildFormPicker(); toast(added + ' added' + (skipped ? ', ' + skipped + ' already existed' : ''), 'ok');
    };
  }

  /* ----- sort products ----- */
  function allNodes() { var o = []; (function w(ns) { ns.forEach(function (n) { o.push(n); w(n.children); }); })(tree.roots); return o; }
  function fillFilters() {
    if (!$('ktPage') || !tree) return;
    var pages = []; prodAll.forEach(function (p) { if (p.category && pages.indexOf(p.category) < 0) pages.push(p.category); }); pages.sort();
    var cur = $('ktPage').value; $('ktPage').innerHTML = '<option value="">Any current page</option>' + pages.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join(''); $('ktPage').value = cur;
    fillSubs();
    var cc = $('ktCatF').value; $('ktCatF').innerHTML = '<option value="">Any category</option>' + allNodes().map(function (n) { return '<option value="' + n.id + '">' + esc(K.pathLabel(n)) + '</option>'; }).join(''); $('ktCatF').value = cc;
  }
  function fillSubs() {
    var pg = $('ktPage').value, subs = [];
    prodAll.forEach(function (p) { if ((!pg || p.category === pg) && p.subcategory && subs.indexOf(p.subcategory) < 0) subs.push(p.subcategory); }); subs.sort();
    var cur = $('ktSubF').value; $('ktSubF').innerHTML = '<option value="">Any old sub-category</option>' + subs.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join(''); if (subs.indexOf(cur) >= 0) $('ktSubF').value = cur;
  }
  function filtered() {
    var q = $('ktSearch').value.trim().toLowerCase(), pg = $('ktPage').value, sub = $('ktSubF').value, cat = $('ktCatF').value, none = $('ktOnlyNone').checked;
    return prodAll.filter(function (p) {
      var ids = p.category_ids || [];
      if (none && ids.length) return false; if (pg && p.category !== pg) return false; if (sub && p.subcategory !== sub) return false; if (cat && ids.indexOf(cat) < 0) return false;
      if (q && ((p.name || '') + ' ' + (p.brand || '') + ' ' + (p.subcategory || '')).toLowerCase().indexOf(q) < 0) return false; return true;
    });
  }
  function leaves(ids) { ids = ids || []; return ids.map(function (id) { return tree.byId[id]; }).filter(function (n) { return n && !K.descendants(n).some(function (d) { return ids.indexOf(d.id) >= 0; }); }); }
  function selCount() { return Object.keys(selected).length; }
  function updateSel() { var l = filtered(); $('ktSelInfo').textContent = selCount() + ' selected · ' + l.length + ' match the filters'; var sh = l.slice(0, shown); $('ktSelAll').checked = sh.length > 0 && sh.every(function (p) { return selected[p.id]; }); }
  function renderProducts() {
    var box = $('ktProd'); if (!box || !tree) return; var list = filtered(); box.innerHTML = '';
    if (!list.length) { box.innerHTML = '<div class="empty">' + (prodAll.length ? 'No products match these filters.' : 'No products found.') + '</div>'; $('ktMore').hidden = true; updateSel(); return; }
    list.slice(0, shown).forEach(function (p) {
      var row = el('div', { class: 'kt-row' + (selected[p.id] ? ' sel' : '') });
      var cb = el('input', { type: 'checkbox' }); cb.checked = !!selected[p.id]; cb.style.cssText = 'accent-color:var(--amber);width:16px;height:16px;margin-top:3px';
      cb.onchange = function () { if (cb.checked) selected[p.id] = 1; else delete selected[p.id]; row.classList.toggle('sel', cb.checked); updateSel(); };
      var th = el('div', { class: 'th' }); var u = safeUrl(p.image_url); if (u) th.style.backgroundImage = 'url("' + u.replace(/"/g, '%22') + '")';
      var info = el('div', null, '<div class="pn">' + esc(p.name) + '</div><div class="pm">' + esc(p.brand || '') + (p.brand ? ' · ' : '') + 'page: ' + esc(p.category || '—') + (p.subcategory ? ' › ' + esc(p.subcategory) : '') + (p.is_published ? '' : ' · draft') + '</div>');
      var cats = el('div', { class: 'cats kt-chips' }), have = leaves(p.category_ids);
      if (have.length) have.forEach(function (n) { var c = el('span', { class: 'kt-chip have' }); c.textContent = K.pathLabel(n); cats.appendChild(c); }); else cats.appendChild(el('span', { class: 'kt-none' }, 'No categories yet'));
      (sugg[p.id] || []).forEach(function (id) { var n = tree.byId[id]; if (!n) return; var c = el('span', { class: 'kt-chip sug' }); c.textContent = 'suggest: ' + K.pathLabel(n); cats.appendChild(c); });
      row.appendChild(cb); row.appendChild(th); row.appendChild(info); row.appendChild(cats); box.appendChild(row);
    });
    $('ktMore').hidden = list.length <= shown; $('ktMore').textContent = 'Show more (' + (list.length - shown) + ' left)'; updateSel();
  }

  /* suggestions: keyword rules -> category names. Nothing is saved until you accept. */
  var R = function (re, names, not) { return { re: re, names: names, not: not }; };
  var RULES = [
    R(/\bptz\b/, ['PTZ Cameras']), R(/\bnvr\b/, ['NVRs']), R(/\bdvr\b/, ['DVRs']),
    R(/(hard ?disk|hdd|hard drive).*(cctv|surveillance|dvr|nvr)|(cctv|surveillance|dvr).*(hard ?disk|hdd|hard drive)|\bpurple\b/, ['Surveillance Hard Drives']),
    R(/ip camera|network camera|turret|hybrid light/, ['IP Cameras']), R(/outdoor.*camera|camera.*outdoor|solar camera|4g.*camera/, ['Outdoor CCTV Cameras']), R(/indoor.*camera|camera.*indoor/, ['Indoor CCTV Cameras']),
    R(/cctv|surveillance|\bcamera\b|\bcam\b/, ['CCTV Cameras'], /ring ?light|webcam|tripod|dash ?cam|memory card|selfie|gopro|phone/),
    R(/(cctv|camera).*(power supply|adapter)|power supply.*(cctv|camera)/, ['CCTV Power Supplies']),
    R(/attendance/, ['Biometric Attendance Systems']), R(/fingerprint|biometric/, ['Fingerprint Readers'], /lock|attendance/), R(/facial|face recogni/, ['Facial Recognition Terminals']),
    R(/keypad/, ['PIN Keypads']), R(/rfid|card reader|proximity/, ['RFID Readers'], /lock|ring ?light/), R(/access control/, ['Access Control & Biometric Systems']),
    R(/maglock|electromagnetic|magnetic lock|em lock/, ['Electromagnetic Locks']), R(/electric strike/, ['Electric Strikes']), R(/exit (button|switch)/, ['Exit Buttons']),
    R(/fingerprint.*lock|lock.*fingerprint/, ['Fingerprint Door Locks']), R(/rfid.*lock|card.*lock/, ['RFID Door Locks']), R(/(pin|password|code).*lock/, ['PIN Door Locks']), R(/smart.*lock|door lock|digital lock|keyless/, ['Smart Door Locks']),
    R(/energi[sz]er|wizord/, ['Electric Fence Energizers']), R(/insulator|bobbin/, ['Fence Insulators']), R(/tensioner/, ['Tensioners']), R(/(warning|danger) sign/, ['Warning Signs']), R(/electric fence|nemtek/, ['Electric Fencing & Perimeter Security']),
    R(/barb(ed)? wire/, ['Barbed Wire']), R(/razor/, ['Razor Wire']), R(/concertina/, ['Concertina Coils']),
    R(/intruder|burglar/, ['Intruder Alarm Systems']), R(/siren|sounder/, ['Alarm Signalling Devices']), R(/motion (sensor|detector)|\bpir\b/, ['Motion Detectors']),
    R(/smoke/, ['Smoke Detectors']), R(/heat detector/, ['Heat Detectors']), R(/call point/, ['Manual Call Points']), R(/fire alarm/, ['Fire Alarm & Detection Systems']),
    R(/video door|doorbell|door bell|door phone/, ['Video Door Phones']), R(/intercom/, ['Audio Intercom Systems']), R(/wireless.*intercom|intercom.*wireless/, ['Wireless Intercom Systems']),
    R(/pabx|pbx/, ['Telephone Exchange Systems']), R(/ip phone|desk phone/, ['IP Phones']),
    R(/poe/, ['PoE Switches'], /camera|charger/), R(/switch/, ['Network Switches'], /smart|wifi switch|gang|poe|kvm|av /), R(/access point|\bap\b|wi-?fi ?6/, ['Wireless Access Points']),
    R(/mesh/, ['Mesh Wi-Fi Systems']), R(/router|mifi|\bcpe\b|\bmodem\b/, ['Routers']), R(/patch panel/, ['Patch Panels']),
    R(/cat ?6a/, ['Cat 6A Cabling Systems']), R(/cat ?6\b/, ['Cat 6 Cabling Systems']), R(/cat ?5e/, ['Cat 5e Cabling Systems']), R(/server rack|network cabinet|\brack\b/, ['Server Racks']),
    R(/starlink/, ['Starlink Equipment']), R(/signal booster|network booster|repeater/, ['Signal Amplification Equipment']), R(/antenna/, ['Antenna Systems']), R(/point.to.point|wireless bridge/, ['Point-to-Point Wireless Bridges']),
    R(/dstv/, ['DStv Decoder Systems']), R(/gotv/, ['GOtv Decoder Systems']), R(/sltv/, ['SLTV Decoder Systems']), R(/startimes/, ['StarTimes Decoder Systems']), R(/free.to.air|\bfta\b/, ['Free-to-Air Decoder Systems']),
    R(/\blnb\b/, ['LNBs']), R(/\bdish\b/, ['Satellite Dishes']), R(/decoder/, ['Decoder Systems']),
    R(/sliding gate|gate motor/, ['Sliding Gate Motors']), R(/swing gate/, ['Swing Gate Motors']), R(/photocell/, ['Safety Photocells']),
    R(/solar panel|photovoltaic|\bpv\b|monocrystalline|polycrystalline/, ['Solar Panels']), R(/hybrid inverter/, ['Hybrid Inverters']), R(/inverter/, ['Inverter Equipment']),
    R(/lithium|lifepo4/, ['Compatible Lithium Batteries']), R(/tubular|dry cell|deep.?cycle|gel battery/, ['Deep-Cycle Batteries']), R(/mppt|charge controller/, ['MPPT Charge Controllers']),
    R(/surge/, ['Surge Protection Devices']), R(/solar street|street ?light/, ['Solar Street Lights']),
    R(/\bups\b/, ['UPS Equipment']), R(/stabili[sz]er|\bavr\b/, ['Voltage Stabilizers']),
    R(/air.?condition|split (ac|unit)|\d(\.\d)?\s?hp\b/, ['Air Conditioning Equipment']), R(/exhaust fan|ventilat/, ['Ventilation Systems']),
    R(/tracker|\bgps\b/, ['Vehicle Tracking Systems']),
    R(/projector screen|screen.*projector/, ['Projection Infrastructure']), R(/projector/, ['Projection Equipment']),
    R(/led (screen|display|wall)|video wall|digital signage/, ['LED Display Systems']),
    R(/microphone receiver|wireless mic/, ['Microphone Systems']), R(/amplifier|public address|\bpa\b|ceiling speaker|horn speaker/, ['Professional Audio & PA Systems']),
    R(/printer/, ['Commercial Printing Systems']), R(/receipt|thermal/, ['POS & Receipt Printing Systems']), R(/barcode/, ['Barcode Systems']),
    R(/\bserver\b|\bnas\b/, ['Server Equipment']),
    R(/smart (switch|plug)|wifi switch|zigbee|tuya|gang/, ['Smart Switches']), R(/smart hub|smart home|smart control/, ['Smart Home Control Systems']), R(/thermostat/, ['Smart Thermostats']),
    R(/cable tester|crimp|rj45|punch|network tester/, ['Network Installation Equipment']), R(/fib(er|re)|\bodf\b/, ['Fibre Optic Infrastructure'])
  ];
  var nameIdx = {};
  function findByName(name) { var k = name.toLowerCase(); if (!(k in nameIdx)) nameIdx[k] = allNodes().filter(function (n) { return n.name.toLowerCase() === k; })[0] || null; return nameIdx[k]; }
  function suggestFor(p) {
    var text = ((p.name || '') + ' ' + (p.brand || '') + ' ' + (p.subcategory || '')).toLowerCase(), found = {};
    RULES.forEach(function (r) { if (r.re.test(text) && !(r.not && r.not.test(text))) r.names.forEach(function (nm) { var n = findByName(nm); if (n) found[n.id] = 1; }); });
    var ids = Object.keys(found); return ids.filter(function (id) { return !K.descendants(tree.byId[id]).some(function (d) { return found[d.id]; }); }).slice(0, 4);
  }
  function targets() { var s = prodAll.filter(function (p) { return selected[p.id]; }); return s.length ? s : filtered().slice(0, shown); }
  function suggestAll() {
    nameIdx = {}; var n = 0;
    targets().forEach(function (p) { var s = suggestFor(p); if (s.length) { sugg[p.id] = s; n++; } else delete sugg[p.id]; });
    renderProducts(); toast(n ? n + ' product(s) got a suggestion. Check them, then press "Accept suggestions".' : 'No suggestions found for these products — use "Choose categories…" instead.', n ? 'ok' : 'error');
  }
  async function applyTo(list, fn, label) {
    if (!list.length) return toast('Nothing selected.', 'error');
    var done = 0, fail = 0;
    for (var i = 0; i < list.length; i += 6) {
      await Promise.all(list.slice(i, i + 6).map(async function (p) {
        var next = fn(p); var r = await _from('products').update({ category_ids: next }).eq('id', p.id);
        if (r.error) { fail++; if (fail === 1) toast('Could not save: ' + r.error.message, 'error'); } else { p.category_ids = next; done++; }
      }));
      toast(label + '… ' + Math.min(i + 6, list.length) + '/' + list.length);
    }
    recount(); renderTree(); renderProducts(); toast(done + ' product(s) updated' + (fail ? ', ' + fail + ' failed' : ''), fail ? 'error' : 'ok');
  }
  async function acceptSugg() {
    var list = prodAll.filter(function (p) { return selected[p.id] && sugg[p.id]; }); if (!list.length) return toast('Tick products that have a "suggest:" first.', 'error');
    await applyTo(list, function (p) { return K.normalize(tree, (p.category_ids || []).concat(sugg[p.id])); }, 'Saving'); list.forEach(function (p) { delete sugg[p.id]; }); renderProducts();
  }
  async function clearCats() {
    var list = prodAll.filter(function (p) { return selected[p.id]; }); if (!list.length) return toast('Tick products first.', 'error');
    if (!(await confirmBox('Clear categories?', 'Remove all new categories from ' + list.length + ' product(s)? Their current pages are not affected.', 'Clear', true))) return;
    await applyTo(list, function () { return []; }, 'Clearing');
  }
  function assignModal() {
    var list = prodAll.filter(function (p) { return selected[p.id]; }); if (!list.length) return toast('Tick the products first.', 'error');
    var bg = el('div', { class: 'modal-bg' }, '<div class="modal" style="max-width:640px;max-height:92vh;overflow:auto"><h3>Categories for ' + list.length + ' product(s)</h3><p>Choose a category, then a subcategory (and product type), then press + Add. Add as many as you need.</p><div id="ktAsPicker"></div>' +
      '<div class="field" style="margin-top:12px"><label>What to do</label><select id="ktAsMode"><option value="add">Add these to what they already have</option><option value="replace">Replace what they have with these</option></select></div>' +
      '<div class="row"><button class="btn" data-r="0" type="button">Cancel</button><button class="btn primary" data-r="1" type="button">Save</button></div></div>');
    document.body.appendChild(bg); var pk = K.mountDropdownPicker(bg.querySelector('#ktAsPicker'), tree, [], function () { });
    bg.onclick = async function (e) {
      var r = e.target.dataset && e.target.dataset.r; if (r === '0' || e.target === bg) return bg.remove(); if (r !== '1') return;
      var ids = pk.getIds(); if (!ids.length) return toast('Pick at least one category.', 'error'); var mode = bg.querySelector('#ktAsMode').value; bg.remove();
      await applyTo(list, function (p) { return K.normalize(tree, mode === 'replace' ? ids : (p.category_ids || []).concat(ids)); }, 'Saving');
    };
  }

  /* ---------- start once we know who is signed in ---------- */
  async function init() {
    if (ready) return; ready = true;
    await loadTree(); buildFormPicker(); renderStats();
    if (state.user.role === 'admin') buildAdminUi();
  }
  var poll = setInterval(function () { if (state.user && state.user.role) { clearInterval(poll); init(); } }, 400);
})();

/* KADIS admin: Products tab filter and row labels use the database categories.
   Load AFTER kadis-categories.js and kadis-product-tools.js. */
(function () {
  'use strict';
  if (typeof sb === 'undefined' || typeof state === 'undefined' || !window.KadisCats) return;

  var K = window.KadisCats;
  var tree = null, ids = {}, select = null, note = null;
  var byId = function (id) { return document.getElementById(id); };

  // category ids for every product (read in pages of 1000)
  async function fetchIds() {
    var map = {};
    for (var from = 0; ; from += 1000) {
      var r = await sb.from('products').select('id,category_ids').order('id').range(from, from + 999);
      if (r.error) throw new Error(r.error.message);
      r.data.forEach(function (p) { map[p.id] = p.category_ids || []; });
      if (r.data.length < 1000) return map;
    }
  }

  function fillSelect() {
    var current = select.value, counts = {};
    (state.products || []).forEach(function (p) {
      (ids[p.id] || []).forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    });
    select.innerHTML = '';
    select.appendChild(new Option('All categories', ''));
    (function add(nodes) {
      nodes.forEach(function (n) {
        var indent = '\u00A0\u00A0\u00A0'.repeat(n.depth - 1);
        select.appendChild(new Option(indent + n.name + ' (' + (counts[n.id] || 0) + ')', n.id));
        add(n.children);
      });
    })(tree.roots);
    select.value = tree.byId[current] ? current : '';
  }

  // the most specific categories only, e.g. "Fiber ... > Fiber Optic Testing Equipment"
  function labelFor(list) {
    var leaves = list.map(function (id) { return tree.byId[id]; }).filter(function (n) {
      return n && !K.descendants(n).some(function (d) { return list.indexOf(d.id) >= 0; });
    });
    var text = leaves.slice(0, 2).map(K.pathLabel).join('  |  ');
    if (leaves.length > 2) text += '  +' + (leaves.length - 2) + ' more';
    return text;
  }

  // apply labels and the filter to whatever rows are on screen
  function decorate() {
    if (!tree) return;
    var wanted = select.value, shown = 0;
    var rows = byId('listBody').querySelectorAll('.prod-row');
    rows.forEach(function (row) {
      var list = ids[row.getAttribute('data-id')] || [];
      var label = labelFor(list), target = row.querySelector('.p-cat');
      if (label && target) target.textContent = label;
      var match = !wanted || list.indexOf(wanted) >= 0;
      row.style.display = match ? '' : 'none';
      if (match) shown++;
    });
    note.hidden = !(rows.length && !shown);
  }

  async function refresh() {
    try {
      var r = await sb.from('product_categories').select('id,parent_id,name,slug,sort_order,is_active').limit(5000);
      if (r.error) throw new Error(r.error.message);
      ids = await fetchIds();
      tree = K.fromRows(r.data);
      fillSelect();
      decorate();
    } catch (e) {
      console.error('kadis-category-sync:', e);
      if (typeof toast === 'function') toast('Could not load categories: ' + e.message, 'error');
    }
  }

  function start() {
    var old = byId('fCat');
    old.value = '';
    old.style.display = 'none';

    select = document.createElement('select');
    select.id = 'fCatDb';
    select.appendChild(new Option('All categories', ''));
    old.parentNode.insertBefore(select, old);
    select.addEventListener('change', decorate);

    note = document.createElement('div');
    note.className = 'empty';
    note.textContent = 'No products match these filters.';
    note.hidden = true;
    byId('listBody').after(note);

    // re-apply every time the list is redrawn (search, status filter, reload)
    new MutationObserver(decorate).observe(byId('listBody'), { childList: true });

    var load = window.loadProducts;
    window.loadProducts = async function () {
      var result = await load.apply(this, arguments);
      await refresh();
      return result;
    };

    byId('tabs').addEventListener('click', function (e) {
      if (e.target.closest('[data-tab="list"]')) refresh();
    });

    refresh();
  }

  var poll = setInterval(function () {
    if (state.user && state.user.role) { clearInterval(poll); start(); }
  }, 400);
})();
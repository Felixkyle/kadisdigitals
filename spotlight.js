/* spotlight.js — Service Spotlight (6 cards)
   1) Picks packages at random from install_packages (the same list packages.html uses).
   2) Mixes categories: takes one from each category in turn, so no single one dominates.
   3) No package repeats. A new mix shows on every page load.
   4) Only if there are fewer than 6 packages, older service_spotlight cards fill the gap.
   5) If Supabase returns nothing, the cards written in index.html stay. */

(function () {
  const SUPABASE_URL = "https://xjaieymgmhberbkbucrh.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6";
  const LIMIT = 6;
  const BADGE = "position:absolute;top:12px;left:12px;font:700 11px 'Space Mono',monospace;padding:5px 10px;border-radius:7px;background:#A9B84C;color:#12140A";

  const grid = document.getElementById('spotlightGrid');
  if (!grid) return;

  const sb = window.sb || window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const naira = n => (n === null || n === undefined || n === '') ? '' : '₦' + Number(n).toLocaleString('en-NG');

  let CATS = [];
  const norm = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // Fisher-Yates shuffle (returns a new list)
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Random pick that rotates through the categories
  function pickMix(rows, limit) {
    const groups = {};
    rows.forEach(r => (groups[r.category || 'other'] ||= []).push(r));

    const queues = shuffle(Object.values(groups)).map(shuffle);
    const picked = [];

    while (picked.length < limit && queues.some(q => q.length)) {
      for (const q of queues) {
        if (!q.length || picked.length >= limit) continue;
        // prefer a level (Essential, Standard...) that is not showing yet
        const used = new Set(picked.map(r => r.level));
        const i = q.findIndex(r => !used.has(r.level));
        picked.push(q.splice(i < 0 ? 0 : i, 1)[0]);
      }
    }
    return picked;
  }

  function slugFor(cat) {
    const c = String(cat || '').toLowerCase();
    const n = norm(cat);
    const hit = CATS.find(k => n && (norm(k.label) === n || norm(k.slug) === n || norm(k.label).includes(n) || n.includes(norm(k.label))));
    if (hit) return hit.slug;
    if (/cctv|camera|surveil/.test(c)) return 'cctv';
    if (/network|wi-?fi|router|internet/.test(c)) return 'networking';
    if (/solar|power|battery|inverter|energy/.test(c)) return 'solar';
    return '';
  }

  // Same pricing rules as packages.html
  function packagePrice(r) {
    const price = String(r.price || '').trim();
    if (r.pricing_mode === 'contact' || !price) return '<span class="new">Contact for price</span>';
    if (r.pricing_mode === 'from') return `<span class="new">From ${esc(price)}</span>`;
    return (r.old_price ? `<span class="old">${esc(r.old_price)}</span>` : '') + `<span class="new">${esc(price)}</span>`;
  }

  function build(o) {
    const feats = (o.features || []).filter(Boolean).slice(0, 4);
    return `
      <a class="spot-card" href="${esc(o.href)}" aria-label="${esc(o.title)} — view packages">
        <div class="spot-img" style="position:relative">${o.level ? `<span style="${BADGE}">${esc(o.level.toUpperCase())}</span>` : ''}${o.image ? `<img src="${esc(o.image)}" alt="${esc(o.title)}" loading="lazy">` : ''}</div>
        <div class="spot-body">
          <div class="spot-cat">${esc(o.cat)}</div>
          <h3>${esc(o.title)}</h3>
          ${feats.length ? `<div class="spot-features"><h4>KEY FEATURES</h4><ul>${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
          <div class="spot-price">${o.priceHTML}</div>
          <span class="spot-cta">View packages &amp; pricing →</span>
        </div>
      </a>`;
  }

  const fromPackage = r => build({
    href: 'packages.html' + (r.category ? '#' + r.category : ''),
    title: r.title || 'Installation package',
    image: r.image_url,
    level: r.level,
    cat: ((CATS.find(c => c.slug === r.category) || {}).label || r.category || '').toUpperCase(),
    features: Array.isArray(r.features) ? r.features : [],
    priceHTML: packagePrice(r)
  });

  const fromSpotlight = r => {
    const slug = slugFor(r.category);
    return build({
      href: 'packages.html' + (slug ? '#' + slug : ''),
      title: r.title,
      image: r.image_url,
      cat: r.category,
      features: Array.isArray(r.features) ? r.features : [],
      priceHTML: (r.old_price ? `<span class="old">${esc(naira(r.old_price))}</span>` : '') +
        `<span class="new">${esc(naira(r.new_price) || 'Contact for price')}</span>`
    });
  };

  async function load() {
    try {
      const r = await sb.from('package_categories').select('slug,label').eq('active', true);
      if (r.data) CATS = r.data;
    } catch (e) { }

    let pkgs = [];
    try {
      // fetch ALL active packages, then choose randomly
      const r = await sb.from('install_packages').select('*').eq('active', true);
      if (!r.error && r.data) pkgs = r.data;
    } catch (e) { }

    const cards = pickMix(pkgs, LIMIT).map(fromPackage);

    if (cards.length < LIMIT) {
      try {
        const r = await sb.from('service_spotlight').select('*').eq('is_active', true)
          .order('sort_order', { ascending: true });
        if (!r.error && r.data) {
          cards.push(...shuffle(r.data).slice(0, LIMIT - cards.length).map(fromSpotlight));
        }
      } catch (e) { }
    }

    if (!cards.length) return;
    grid.innerHTML = cards.join('');
  }

  load();
})();
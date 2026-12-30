/* ============================================================
   blog-categories.js
   One shared script that fills the "Blog Categories" footer on
   every page. Each category links to  blog.html?cat=<name>,
   which shows only the posts filed under that category.

   - The 19 starter categories are the fallback (works offline).
   - The live list comes from the Supabase `categories` table, so
     anything the blogger adds/renames/deletes in the admin shows
     up here automatically — no code change needed.
   ============================================================ */
(function () {
    var SUPABASE_URL = "https://xjaieymgmhberbkbucrh.supabase.co";
    var SUPABASE_ANON_KEY = "sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6";

    var DEFAULT_CATEGORIES = [
        "CCTV Cameras and Surveillance Systems",
        "Access Control and Biometric Systems",
        "Smart Door Locks and Keyless Entry Systems",
        "Electric Fencing and Perimeter Security",
        "Automatic Gates and Gate Automation",
        "Video Door Phones, Intercom and PABX Systems",
        "Fire Alarms and Smoke Detectors",
        "Burglar Alarms and Intrusion Detection Systems",
        "Networking, Wi-Fi, Routers and Structured Cabling",
        "Starlink and Satellite Internet Installation",
        "DSTV, GOtv, SLTV and Satellite Television Systems",
        "Solar Panels, Inverters and Backup Power Systems",
        "Electrical Installations, Lighting and Smart Building Equipment",
        "Air Conditioners and Ventilation Equipment",
        "Car Trackers and Vehicle Security Technology",
        "Media, Sound and Event Equipment Installation",
        "Computers, Printers, Office Equipment and ICT Infrastructure",
        "Mobile Devices, Power Accessories and Connected Gadgets",
        "Integrated ICT Engineering Projects"
    ];

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function render(names) {
        var active = (new URLSearchParams(location.search).get('cat') || '').trim().toLowerCase();
        var html = names.map(function (n) {
            var isActive = active && n.toLowerCase() === active;
            return '<a href="blog.html?cat=' + encodeURIComponent(n) + '"' +
                (isActive ? ' style="color:var(--amber-soft);"' : '') + '>' + esc(n) + '</a>';
        }).join('');
        document.querySelectorAll('[data-blog-cats]').forEach(function (row) { row.innerHTML = html; });
    }

    function init() {
        if (!document.querySelector('[data-blog-cats]')) return;
        render(DEFAULT_CATEGORIES);

        if (!window.fetch) return;
        fetch(SUPABASE_URL + '/rest/v1/categories?select=name&order=sort_order.asc.nullslast,name.asc', {
            headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY }
        })
            .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
            .then(function (rows) {
                var names = (rows || []).map(function (r) { return r && r.name; }).filter(Boolean);
                if (names.length) render(names);
            })
            .catch(function (e) { console.warn('Blog categories: using built-in list.', e); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();


/* ------------------------------------------------------------
   Loads the Store/Shop header menu and the product Share buttons on every
   page that already uses this file — so no other page needs editing.
   ------------------------------------------------------------ */
(function () {
    ['nav-shop-menu.js', 'product-share.js', 'nav.js'].forEach(function (src) {
        if (document.querySelector('script[src="' + src + '"]')) return;
        var s = document.createElement('script');
        s.src = src; s.defer = true;
        (document.body || document.documentElement).appendChild(s);
    });
})();


/* ------------------------------------------------------------
   Footer "Shop" column: lists the product categories, each one opening
   shop.html for that category. The list comes from your database
   (so a category you add or rename in the admin shows up here by itself).
   ------------------------------------------------------------ */
(function () {
    var URL_ = "https://xjaieymgmhberbkbucrh.supabase.co";
    var KEY_ = "sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6";
    var DEFAULTS = [
        [1, "CCTV & Video Surveillance Systems", "cctv-and-video-surveillance-systems"],
        [2, "Access Control & Biometric Systems", "access-control-and-biometric-systems"],
        [3, "Visitor & Estate Access Control Systems", "visitor-and-estate-access-control-systems"],
        [4, "Electric Fencing & Perimeter Security", "electric-fencing-and-perimeter-security"],
        [5, "Barbed Wire & Razor Wire Fencing", "barbed-wire-and-razor-wire-fencing"],
        [6, "Intruder Alarm Systems", "intruder-alarm-systems"],
        [7, "Fire Alarm & Detection Systems", "fire-alarm-and-detection-systems"],
        [8, "Video Door Phones & Intercom Systems", "video-door-phones-and-intercom-systems"],
        [9, "PABX & Business Telephone Systems", "pabx-and-business-telephone-systems"],
        [10, "Networking & Structured Cabling", "networking-and-structured-cabling"],
        [11, "Internet Connectivity & Starlink Systems", "internet-connectivity-and-starlink-systems"],
        [12, "GSM Signal Booster Systems", "gsm-signal-booster-systems"],
        [13, "Satellite TV & Decoder Systems", "satellite-tv-and-decoder-systems"],
        [14, "Automated Gate Systems", "automated-gate-systems"],
        [15, "Smart Door Lock Systems", "smart-door-lock-systems"],
        [16, "Solar & Inverter Systems", "solar-and-inverter-systems"],
        [17, "Solar Street Lighting Systems", "solar-street-lighting-systems"],
        [18, "Electrical Installation Systems", "electrical-installation-systems"],
        [19, "Backup Power Systems", "backup-power-systems"],
        [20, "Air Conditioning & Ventilation Systems", "air-conditioning-and-ventilation-systems"],
        [21, "Vehicle Tracking & Fleet Security", "vehicle-tracking-and-fleet-security"],
        [22, "Projectors & Presentation Systems", "projectors-and-presentation-systems"],
        [23, "Digital Display & LED Screen Systems", "digital-display-and-led-screen-systems"],
        [24, "Professional Audio & PA Systems", "professional-audio-and-pa-systems"],
        [25, "Event Lighting & Stage Systems", "event-lighting-and-stage-systems"],
        [26, "Printing & Business Equipment", "printing-and-business-equipment"],
        [27, "Computer & Server Infrastructure", "computer-and-server-infrastructure"],
        [28, "Smart Home & Building Automation", "smart-home-and-building-automation"],
        [29, "ICT Installation Tools & Infrastructure", "ict-installation-tools-and-infrastructure"]
    ];

    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function findShopColumn() {
        var cols = document.querySelectorAll('.foot-col');
        for (var i = 0; i < cols.length; i++) {
            var h = cols[i].querySelector('h5');
            if (h && h.textContent.replace(/\s+/g, ' ').trim().toLowerCase() === 'shop') return cols[i];
        }
        return null;
    }

    function draw(col, items) {
        var old = col.querySelectorAll('a'); for (var i = 0; i < old.length; i++) old[i].remove();
        var html = '<a href="Allcategory.html">All categories &amp; search</a>' + items.map(function (c) {
            return '<a href="shop.html?c=' + encodeURIComponent(c[2]) + '">' + esc(c[1]) + '</a>';
        }).join('');
        col.insertAdjacentHTML('beforeend', html);
    }

    function run() {
        var col = findShopColumn(); if (!col) return;
        draw(col, DEFAULTS);                                       // show the standard list straight away
        if (!window.fetch) return;
        fetch(URL_ + '/rest/v1/product_categories?select=name,slug,sort_order,is_active&parent_id=is.null&order=sort_order.asc', { headers: { apikey: KEY_, Authorization: 'Bearer ' + KEY_ } })
            .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
            .then(function (rows) {
                var live = (rows || []).filter(function (r) { return r && r.is_active !== false && r.name && r.slug; }).map(function (r) { return [r.sort_order, r.name, r.slug]; });
                if (live.length) draw(col, live);
            })
            .catch(function () { /* keep the standard list */ });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
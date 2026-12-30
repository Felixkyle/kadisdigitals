<?php
/**
 * KADIS sitemap - clean URLs only (no .html), auto-built.
 * Put in the SAME folder as index.html. Submit: https://kadisdigitals.com/sitemap.php
 */
header('Content-Type: application/xml; charset=utf-8');

$BASE = 'https://kadisdigitals.com';
$SUPABASE_URL = 'https://xjaieymgmhberbkbucrh.supabase.co';
$SUPABASE_ANON_KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';

// .html files that must NOT be in the sitemap (no extension)
$EXCLUDE = ['post', 'admin', 'login', 'dashboard', '404', '403', '500', 'thanks', 'success', 'cart', 'checkout', 'kadisproducts'];

$urls = [];

/* 1. Static pages */
foreach (glob(__DIR__ . '/*.html') as $file) {
    $name = basename($file, '.html');
    if (in_array(strtolower($name), $EXCLUDE, true)) continue;
    if (stripos($name, 'admin') !== false) continue;   // FIX: skips Kadisadmin, kadisAdminNoblog, adminSpotlight
    $path = ($name === 'index') ? '/' : '/' . $name;
    $urls[$BASE . $path] = date('Y-m-d', filemtime($file));
}

/* 2. Posts from posts-data.js */
$slugs = [];
$js = __DIR__ . '/posts-data.js';
if (is_readable($js)) {
    $src = file_get_contents($js);
    if (preg_match_all('/\bslug\s*:\s*[\'"]([a-z0-9][a-z0-9\-_]*)[\'"]/i', $src, $m)) {
        foreach ($m[1] as $s) $slugs[$s] = null;
    }
}

/* 3. Published posts from Supabase (cached 1 hour, stale cache used as fallback) */
$cache = sys_get_temp_dir() . '/kadis_sitemap_posts.json';
$rows = null;
if (is_readable($cache) && (time() - filemtime($cache) < 3600)) {
    $rows = json_decode(file_get_contents($cache), true);
}
if (!is_array($rows)) {
    $ch = curl_init($SUPABASE_URL . '/rest/v1/posts?select=slug,created_at&published=eq.true&limit=1000');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 6,
        CURLOPT_HTTPHEADER => [
            'apikey: ' . $SUPABASE_ANON_KEY,
            'Authorization: Bearer ' . $SUPABASE_ANON_KEY,
        ],
    ]);
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($res !== false && $code === 200) {
        $rows = json_decode($res, true);
        if (is_array($rows)) @file_put_contents($cache, $res);
    }
}
if (!is_array($rows) && is_readable($cache)) {          // FIX: fall back to old cache if Supabase is down
    $rows = json_decode(file_get_contents($cache), true);
}
if (is_array($rows)) {
    foreach ($rows as $r) {
        if (empty($r['slug'])) continue;
        $slugs[$r['slug']] = !empty($r['created_at']) ? substr($r['created_at'], 0, 10) : null;
    }
}

foreach ($slugs as $slug => $date) {
    $urls[$BASE . '/post?slug=' . rawurlencode($slug)] = $date;
}

/* 4. Products (all published, existing and future) */
$pc = sys_get_temp_dir() . '/kadis_sitemap_products.json';
$prods = null;
if (is_readable($pc) && (time() - filemtime($pc) < 3600)) {
    $prods = json_decode(file_get_contents($pc), true);
}
if (!is_array($prods)) {
    $prods = [];
    for ($off = 0; $off < 20000; $off += 1000) {
        $ch = curl_init($SUPABASE_URL . '/rest/v1/products?select=id,created_at&is_published=eq.true&order=created_at.asc&limit=1000&offset=' . $off);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_HTTPHEADER => ['apikey: ' . $SUPABASE_ANON_KEY, 'Authorization: Bearer ' . $SUPABASE_ANON_KEY],
        ]);
        $res = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($res === false || $code !== 200) break;
        $batch = json_decode($res, true);
        if (!is_array($batch) || !count($batch)) break;
        $prods = array_merge($prods, $batch);
        if (count($batch) < 1000) break;
    }
    if ($prods) @file_put_contents($pc, json_encode($prods));
}
foreach ($prods as $r) {
    if (empty($r['id'])) continue;
    $urls[$BASE . '/product.php?id=' . $r['id']] = !empty($r['created_at']) ? substr($r['created_at'], 0, 10) : null;
}

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as $loc => $lastmod) {
    echo "  <url>\n    <loc>" . htmlspecialchars($loc, ENT_XML1) . "</loc>\n";
    if ($lastmod) echo "    <lastmod>$lastmod</lastmod>\n";
    echo "  </url>\n";
}
echo '</urlset>';
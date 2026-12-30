<?php
/*
 * articles.php — a plain-HTML list of EVERY published article, built on the server.
 * Google can read it and follow every link without running JavaScript.
 * Served as /articles through a rewrite rule in .htaccess.
 */

header('Content-Type: text/html; charset=utf-8');

$site        = 'https://kadisdigitals.com';
$supabaseUrl = 'https://xjaieymgmhberbkbucrh.supabase.co';
$anonKey     = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
$cacheFile   = __DIR__ . '/articles-cache.html';
$cacheSecs   = 1800; // rebuild at most every 30 minutes

if (is_file($cacheFile) && (time() - filemtime($cacheFile)) < $cacheSecs) {
    readfile($cacheFile);
    exit;
}

// Older posts that live inside posts-data.js
$local = [
    ['slug' => 'smart-switches-hotels-commercial-buildings', 'title' => 'Smart Switches for Hotels and Commercial Buildings', 'cat' => 'Smart Home'],
    ['slug' => 'fire-safety-technology-guide',               'title' => 'A Field Guide to Modern Fire Safety Technology',      'cat' => 'Fire & Life Safety'],
    ['slug' => 'smart-lighting-for-estates',                 'title' => 'Best Smart Lighting Systems for Estates',             'cat' => 'Smart Home & Security'],
    ['slug' => 'smart-curtains-luxury-apartments',           'title' => 'Smart Curtains for Luxury Apartments',                'cat' => 'Smart Home'],
    ['slug' => 'satellite-systems-remote-areas',             'title' => 'Satellite Systems for Remote Areas',                  'cat' => 'Satellite & Connectivity'],
    ['slug' => 'digital-transformation-kdts',                'title' => 'Why Digital Transformation Is No Longer Optional for Nigerian Businesses', 'cat' => 'Digital Transformation'],
    ['slug' => 'kadis-equipment-rentals-expansion',          'title' => 'KADIS.COM.NG Has Expanded: Introducing ICT Equipment Rentals', 'cat' => 'Rentals'],
];

function fetchPosts($url, $key) {
    $endpoint = $url . '/rest/v1/posts?select=slug,title,cat,cats,created_at&published=eq.true&order=created_at.desc&limit=1000';
    $headers  = ['apikey: ' . $key, 'Authorization: Bearer ' . $key];
    $json     = false;
    if (function_exists('curl_init')) {
        $ch = curl_init($endpoint);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_HTTPHEADER => $headers]);
        $json = curl_exec($ch);
        curl_close($ch);
    } else {
        $ctx  = stream_context_create(['http' => ['method' => 'GET', 'timeout' => 10, 'header' => implode("\r\n", $headers)]]);
        $json = @file_get_contents($endpoint, false, $ctx);
    }
    $data = $json ? json_decode($json, true) : null;
    return (is_array($data) && !isset($data['message'])) ? $data : null;
}

$db = fetchPosts($supabaseUrl, $anonKey);

// If the database did not answer, reuse the last good page instead of showing a thin one
if ($db === null && is_file($cacheFile)) { readfile($cacheFile); exit; }
if ($db === null) { $db = []; }

// Merge and group by first category
$seen   = [];
$groups = [];
$add = function ($slug, $title, $cat) use (&$seen, &$groups) {
    if (!$slug || isset($seen[$slug])) { return; }
    $seen[$slug] = true;
    $cat = trim($cat) !== '' ? trim($cat) : 'More guides';
    $groups[$cat][] = ['slug' => $slug, 'title' => $title ?: $slug];
};

foreach ($db as $p) {
    $cat = '';
    if (!empty($p['cats']) && is_array($p['cats'])) { $cat = (string)$p['cats'][0]; }
    elseif (!empty($p['cat'])) { $cat = (string)$p['cat']; }
    $add($p['slug'] ?? '', $p['title'] ?? '', $cat);
}
foreach ($local as $p) { $add($p['slug'], $p['title'], $p['cat']); }

ksort($groups);
$total = count($seen);

function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

ob_start();
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>All KADIS Guides &amp; Articles — ICT, Security, Solar, Starlink in Abuja</title>
<meta name="description" content="Browse every KADIS guide: CCTV, access control, Starlink, solar, smart home and ICT equipment, with buying and installation advice for Abuja.">
<link rel="canonical" href="<?= e($site) ?>/articles">
<style>
  body{margin:0;background:#0C0B09;color:#EFEAE0;font-family:Georgia,'Times New Roman',serif;line-height:1.6}
  a{color:#E8A15E;text-decoration:none}
  a:hover{text-decoration:underline}
  .wrap{max-width:980px;margin:0 auto;padding:0 24px}
  header{border-bottom:1px solid rgba(239,234,224,.12);padding:18px 0}
  header .wrap{display:flex;flex-wrap:wrap;gap:18px;align-items:center;justify-content:space-between;font-family:Arial,sans-serif;font-size:14px}
  header .brand{font-weight:700;color:#EFEAE0;font-size:17px}
  nav a{margin-right:18px;color:#A79C89}
  h1{font-size:34px;margin:44px 0 10px}
  .lead{color:#A79C89;margin:0 0 36px;font-family:Arial,sans-serif;font-size:15px}
  h2{font-size:21px;margin:38px 0 12px;border-bottom:1px solid rgba(239,234,224,.12);padding-bottom:8px}
  ul{list-style:none;margin:0;padding:0;columns:2;column-gap:36px}
  li{break-inside:avoid;margin:0 0 9px;font-family:Arial,sans-serif;font-size:15px}
  footer{margin:60px 0 40px;color:#6B6255;font-family:Arial,sans-serif;font-size:13px}
  @media(max-width:700px){ul{columns:1}h1{font-size:27px}}
</style>
</head>
<body>
<header>
  <div class="wrap">
    <a class="brand" href="/">KADIS ICT &amp; Engineering Solutions</a>
    <nav>
      <a href="/">Home</a>
      <a href="/installation">ICT Engineering</a>
      <a href="/security">Security</a>
      <a href="/Allcategory">Store</a>
      <a href="/blog">Blog</a>
    </nav>
  </div>
</header>
<main class="wrap">
  <h1>All Guides &amp; Articles</h1>
  <p class="lead"><?= (int)$total ?> guides on CCTV, access control, Starlink, solar, smart home and ICT equipment, from our team in Abuja.</p>
<?php foreach ($groups as $cat => $items): ?>
  <h2><?= e($cat) ?></h2>
  <ul>
<?php foreach ($items as $it): ?>
    <li><a href="/post?slug=<?= e(rawurlencode($it['slug'])) ?>"><?= e($it['title']) ?></a></li>
<?php endforeach; ?>
  </ul>
<?php endforeach; ?>
  <footer>&copy; <?= date('Y') ?> KADIS ICT &amp; Engineering Solutions, Abuja.</footer>
</main>
</body>
</html>
<?php
$html = ob_get_clean();
@file_put_contents($cacheFile, $html);
echo $html;
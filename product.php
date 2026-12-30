<?php
$SB  = 'https://xjaieymgmhberbkbucrh.supabase.co';
$KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';

$id = $_GET['id'] ?? '';
if (!preg_match('/^[0-9a-f-]{36}$/i', $id)) { http_response_code(404); exit('Not found'); }

$ch = curl_init("$SB/rest/v1/products?select=id,name,brand,price,old_price,image_url,short_description,full_description,category&id=eq.$id&is_published=eq.true");
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => 1, CURLOPT_HTTPHEADER => ["apikey: $KEY"], CURLOPT_TIMEOUT => 8]);
$rows = json_decode(curl_exec($ch), true);
curl_close($ch);
if (empty($rows[0])) { http_response_code(404); exit('Product not found'); }

$p     = $rows[0];
$name  = $p['name'];
$desc  = trim(html_entity_decode(strip_tags($p['short_description'] ?: $p['full_description'] ?: ''), ENT_QUOTES, 'UTF-8'));
$meta  = mb_substr($desc ?: "Buy $name in Abuja from KADISDIGITALS. Same-day delivery and installation.", 0, 155);
$url   = "https://kadisdigitals.com/product.php?id=" . $p['id'];
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
$h = 'h';

/* Shortens a string to $max characters (cutting at a word boundary) for structured data. */
function schema_title($s, $max = 150) {
    $s = trim(preg_replace('/\s+/u', ' ', (string)$s));
    if (mb_strlen($s, 'UTF-8') <= $max) return $s;
    $cut = mb_substr($s, 0, $max, 'UTF-8');
    $sp  = mb_strrpos($cut, ' ', 0, 'UTF-8');
    if ($sp !== false && $sp > 60) $cut = mb_substr($cut, 0, $sp, 'UTF-8');
    return rtrim($cut, " ,-|/");
}

$full  = strip_tags($p['full_description'] ?: $p['short_description'] ?: '', '<p><br><b><strong><em><i><u><ul><ol><li><h3><h4>');
$full  = preg_replace('/<(p|br|b|strong|em|i|u|ul|ol|li|h3|h4)\b[^>]*>/i', '<$1>', $full);

/*
 * RETURN POLICY (edit these to match your real policy)
 * Keep it consistent with any return policy page on your website.
 *
 * returnPolicyCategory options:
 *   MerchantReturnFiniteReturnWindow  -> returns accepted within X days
 *   MerchantReturnNotPermitted        -> no returns (remove merchantReturnDays/returnMethod/returnFees below)
 *   MerchantReturnUnlimitedWindow     -> returns accepted any time
 * returnFees options:
 *   FreeReturn | ReturnFeesCustomerResponsibility | OriginalShippingFees
 * returnMethod options:
 *   ReturnByMail | ReturnInStore | ReturnAtKiosk
 */
$returnPolicy = [
  '@type'                => 'MerchantReturnPolicy',
  'applicableCountry'    => 'NG',
  'returnPolicyCategory' => 'https://schema.org/MerchantReturnFiniteReturnWindow',
  'merchantReturnDays'   => 7,
  'returnMethod'         => 'https://schema.org/ReturnInStore',
  'returnFees'           => 'https://schema.org/ReturnFeesCustomerResponsibility',
];

$ld = [
  '@context' => 'https://schema.org', '@type' => 'Product',
  'name' => schema_title($name), 'description' => $meta, 'image' => $p['image_url'],
  'brand' => ['@type' => 'Brand', 'name' => $p['brand'] ?: 'KADIS'],
];
if (!empty($p['price'])) {
  $ld['offers'] = ['@type' => 'Offer', 'priceCurrency' => 'NGN', 'price' => (string)$p['price'],
    'availability' => 'https://schema.org/InStock', 'url' => $url,
    'hasMerchantReturnPolicy' => $returnPolicy];
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= $h($name) ?> — Buy in Abuja | KADISDIGITALS</title>
<meta name="description" content="<?= $h($meta) ?>">
<link rel="canonical" href="<?= $h($url) ?>">
<meta property="og:title" content="<?= $h($name) ?>">
<meta property="og:description" content="<?= $h($meta) ?>">
<meta property="og:image" content="<?= $h($p['image_url']) ?>">
<script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?></script>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root{--bg:#0B0C0F;--bg-2:#131519;--bg-3:#1A1D22;--ink:#EDEEEC;--ink-dim:#9A9FA8;--line:rgba(255,255,255,.07);--line-bright:rgba(255,255,255,.13);--amber:#D9772E;--amber-soft:#E8A15E}
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:var(--bg);color:var(--ink);font-family:'Manrope',sans-serif;-webkit-font-smoothing:antialiased}
  a{color:inherit;text-decoration:none}
  img{max-width:100%;display:block}
  .wrap{max-width:1100px;margin:0 auto;padding:0 20px}
  header{border-bottom:1px solid var(--line);background:var(--bg-2)}
  header .wrap{display:flex;align-items:center;justify-content:space-between;height:70px;gap:16px}
  header img{height:38px;width:auto;border-radius:8px}
  header nav{display:flex;gap:18px;font-size:13.5px;font-weight:600;color:var(--ink-dim);flex-wrap:wrap}
  header nav a:hover{color:var(--ink)}
  .crumb{padding:18px 0;font-size:13px;color:var(--ink-dim)}
  .crumb a:hover{color:var(--amber-soft)}
  .product{display:grid;grid-template-columns:1fr 1fr;gap:36px;padding:10px 0 40px;align-items:start}
  .pic{background:var(--bg-3);border:1px solid var(--line);border-radius:18px;padding:20px}
  .pic img{width:100%;height:auto;object-fit:contain}
  .info h1{font-family:'Sora',sans-serif;font-size:28px;line-height:1.25;margin-bottom:14px;letter-spacing:-.02em}
  .brand{font-size:12px;color:var(--amber-soft);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
  .price{font-family:'Sora',sans-serif;font-size:30px;font-weight:800;color:var(--amber-soft);margin-bottom:6px}
  .old{color:var(--ink-dim);text-decoration:line-through;font-size:14px;margin-bottom:18px}
  .note{font-size:13px;color:var(--ink-dim);margin:10px 0 22px}
  .btns{display:flex;gap:12px;flex-wrap:wrap}
  .btn{background:var(--amber);color:#0B0C0F;font-weight:700;padding:14px 24px;border-radius:10px;display:inline-block}
  .btn:hover{background:var(--amber-soft)}
  .btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--line-bright)}
  .btn.ghost:hover{border-color:var(--amber)}
  .details{background:var(--bg-2);border:1px solid var(--line);border-radius:18px;padding:28px;margin-bottom:50px;line-height:1.75;color:#d6d3d3;font-size:15px}
  .details h3,.details h4{font-family:'Sora',sans-serif;color:var(--ink);margin:18px 0 10px}
  .details h3:first-child{margin-top:0}
  .details p{margin-bottom:14px}
  .details ul,.details ol{margin:0 0 14px 22px}
  .details li{margin-bottom:6px}
  .details b,.details strong{color:var(--ink)}
  .details img{border-radius:10px;margin:14px 0}
  footer{border-top:1px solid var(--line);background:var(--bg-2);padding:26px 0;font-size:13px;color:var(--ink-dim);text-align:center}
  @media(max-width:800px){.product{grid-template-columns:1fr}.info h1{font-size:22px}header nav{display:none}}
</style>
</head>
<body>

<header>
  <div class="wrap">
    <a href="index.html"><img src="images/KADISS.png" alt="Kadis"></a>
    <nav>
      <a href="index.html">Home</a>
      <a href="shop.html">Store</a>
      <a href="installation.html">ICT Engineering</a>
      <a href="blog.html">Blog</a>
    </nav>
  </div>
</header>

<main class="wrap">
  <div class="crumb"><a href="index.html">Home</a> / <a href="shop.html">Shop</a> / <?= $h($name) ?></div>

  <div class="product">
    <div class="pic">
      <?php if (preg_match('#^(https?://|/|images/)#i', (string)$p['image_url'])) echo '<img src="'.$h($p['image_url']).'" alt="'.$h($name).'">'; ?>
    </div>
    <div class="info">
      <?php if (!empty($p['brand'])): ?><div class="brand"><?= $h($p['brand']) ?></div><?php endif; ?>
      <h1><?= $h($name) ?></h1>
      <?php if (!empty($p['price'])): ?>
        <div class="price">₦<?= number_format((float)$p['price']) ?></div>
        <?php if (!empty($p['old_price'])): ?><div class="old">₦<?= number_format((float)$p['old_price']) ?></div><?php endif; ?>
      <?php endif; ?>
      <p class="note">Prices are indicative. Confirm current stock on WhatsApp before ordering. Same-day delivery in Abuja.</p>
      <div class="btns">
        <a class="btn" href="https://wa.me/2348061379390?text=<?= urlencode("Hello Kadis, I want to order: $name") ?>" target="_blank" rel="noopener">Order on WhatsApp →</a>
        <a class="btn ghost" href="shop.html">← Back to shop</a>
      </div>
    </div>
  </div>

  <div class="details"><?= $full ?></div>
</main>

<footer>
  <div class="wrap">© 2020–2026 KADISDIGITALS · Abuja's No. 1 ICT Ecosystem · 0806 137 9390</div>
</footer>

</body>
</html>
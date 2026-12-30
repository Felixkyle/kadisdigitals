<?php
/*
 * post.php — gives every shared article link its own title, description and image.
 * Reads post.html, looks the article up in Supabase by ?slug=..., and writes the
 * real tags into the page BEFORE it is sent, so WhatsApp / Facebook can read them.
 * If anything fails, the normal post.html is sent unchanged.
 */

$SUPABASE_URL = 'https://xjaieymgmhberbkbucrh.supabase.co';
$SUPABASE_KEY = 'sb_publishable_r86lqj5QiI3qTgXicj7Ryg_AWkXZXu6';
$SITE         = 'https://kadisdigitals.com/';

$html = @file_get_contents(__DIR__ . '/post.html');
if ($html === false) {
    http_response_code(500);
    echo 'post.html not found next to post.php';
    exit;
}

$slug = isset($_GET['slug']) ? trim((string)$_GET['slug']) : '';

function fetch_article($url, $key)
{
    $body = false;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 4,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_HTTPHEADER     => ['apikey: ' . $key, 'Accept: application/json'],
        ]);
        $body = curl_exec($ch);
        curl_close($ch);
    } else {
        $ctx = stream_context_create(['http' => [
            'method'  => 'GET',
            'timeout' => 4,
            'header'  => "apikey: $key\r\nAccept: application/json\r\n",
        ]]);
        $body = @file_get_contents($url, false, $ctx);
    }
    if (!$body) return null;
    $rows = json_decode($body, true);
    return (is_array($rows) && !empty($rows[0])) ? $rows[0] : null;
}

if ($slug !== '') {
    $api = $SUPABASE_URL . '/rest/v1/posts?select=title,dek,img_url,slug&published=eq.true&limit=1&slug=eq.' . rawurlencode($slug);
    $p = fetch_article($api, $SUPABASE_KEY);

    if ($p && !empty($p['title'])) {
        $e = function ($v) { return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8'); };

        $title   = $p['title'] . ' | KADIS ICT & Engineering Solutions, Abuja';
        $desc    = mb_substr(trim((string)($p['dek'] ?? '')), 0, 300);
        $pageUrl = $SITE . 'post?slug=' . rawurlencode($p['slug']);
        $img     = !empty($p['img_url'])
            ? (preg_match('#^https?://#i', $p['img_url']) ? $p['img_url'] : $SITE . ltrim($p['img_url'], '/'))
            : $SITE . 'images/KADISS.png';

        $swap = function ($pattern, $replacement) use (&$html) {
            $html = preg_replace_callback($pattern, function () use ($replacement) {
                return $replacement;
            }, $html, 1);
        };

        $swap('#<title>.*?</title>#is', '<title>' . $e($title) . '</title>');
        $swap('#<meta\s+name="description"\s+content="[^"]*"\s*>#is', '<meta name="description" content="' . $e($desc) . '">');
        $swap('#<meta\s+property="og:title"\s+content="[^"]*"\s*>#is', '<meta property="og:title" content="' . $e($p['title']) . '">');
        $swap('#<meta\s+property="og:description"\s+content="[^"]*"\s*>#is', '<meta property="og:description" content="' . $e($desc) . '">');
        $swap('#<meta\s+property="og:image"\s+content="[^"]*"\s*>#is', '<meta property="og:image" content="' . $e($img) . '">');

        $extra = '<link rel="canonical" href="' . $e($pageUrl) . '">' . "\n"
               . '<meta property="og:url" content="' . $e($pageUrl) . '">' . "\n";
        $html = preg_replace_callback('#</head>#i', function () use ($extra) {
            return $extra . '</head>';
        }, $html, 1);
    }
}

header('Content-Type: text/html; charset=utf-8');
echo $html;

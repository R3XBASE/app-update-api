<?php
// PHP 7.4+ (allow_url_fopen aktif): cek update aplikasi lewat app-update-api
// Pakai (CLI): php check_update.php [package_atau_link] [versi_terpasang]
$API = "https://app-update-api.r3xbasedevs.workers.dev/check";
$PKG = $argv[1] ?? "com.example.app"; // package id atau link Play Store
$CURRENT = $argv[2] ?? "1.0.0";       // versi yang terpasang
$SINCE = null;                        // opsional: timestamp update (detik/ms), untuk app tanpa nomor versi

function check_update(string $api, string $pkg, string $current, $since = null): array {
    $params = ["pkg" => $pkg, "version" => $current];
    if ($since) $params["since"] = $since;
    $ctx = stream_context_create(["http" => [
        "timeout" => 15,
        "ignore_errors" => true, // 4xx/5xx tetap berisi JSON error dari API
        "header" => "User-Agent: app-update-client\r\n",
    ]]);
    $body = @file_get_contents($api . "?" . http_build_query($params), false, $ctx);
    if ($body === false) return ["ok" => false, "error" => "REQUEST_FAILED"];
    $json = json_decode($body, true);
    return is_array($json) ? $json : ["ok" => false, "error" => "BAD_RESPONSE"];
}

$res = check_update($API, $PKG, $CURRENT, $SINCE);
if (empty($res["ok"])) {
    echo "Cek update gagal: " . ($res["error"] ?? "error") . "\n";
    exit(1);
}
$latest = $res["latest"] ?? "-";
$tgl = "Update terakhir: " . ($res["updated_text"] ?? "-");
switch ($res["status"]) {
    case "UPDATE":
        echo "Ada update! Terpasang: $CURRENT, terbaru: $latest\n$tgl\n"; break;
    case "LATEST":
        echo "Sudah versi terbaru ($latest)\n"; break;
    case "NO_VERSION":
        echo "Play Store tidak menampilkan nomor versi untuk app ini.\n$tgl\nIsi \$SINCE untuk deteksi lewat tanggal update.\n"; break;
    default:
        echo "Versi tidak bisa dibandingkan. Terbaru di Play Store: $latest\n$tgl\n";
}

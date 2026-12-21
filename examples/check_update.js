// JavaScript, Node.js 18+ (ESM, simpan sebagai .mjs) atau browser: cek update aplikasi lewat app-update-api
// Pakai: node check_update.mjs [package_atau_link] [versi_terpasang]
const API = "https://app-update-api.r3xbasedevs.workers.dev/check";
const DEFAULT_PKG = "com.example.app"; // package id atau link Play Store
const DEFAULT_VERSION = "1.0.0";       // versi yang terpasang
const SINCE = null;                    // opsional: timestamp update (detik/ms), untuk app tanpa nomor versi

async function checkUpdate(pkg, current, since = null) {
  const q = new URLSearchParams({ pkg, version: current });
  if (since) q.set("since", String(since));
  try {
    const res = await fetch(`${API}?${q}`); // 4xx/5xx tetap berisi JSON error dari API
    return await res.json();
  } catch (e) {
    return { ok: false, error: `REQUEST_FAILED: ${e.message}` };
  }
}

const argv = typeof process !== "undefined" ? process.argv.slice(2) : [];
const pkg = argv[0] ?? DEFAULT_PKG;
const current = argv[1] ?? DEFAULT_VERSION;

const res = await checkUpdate(pkg, current, SINCE);
if (!res.ok) {
  console.log("Cek update gagal:", res.error);
  if (typeof process !== "undefined") process.exitCode = 1;
} else {
  const tgl = `Update terakhir: ${res.updated_text}`;
  if (res.status === "UPDATE") {
    console.log(`Ada update! Terpasang: ${current}, terbaru: ${res.latest}\n${tgl}`);
  } else if (res.status === "LATEST") {
    console.log(`Sudah versi terbaru (${res.latest})`);
  } else if (res.status === "NO_VERSION") {
    console.log(`Play Store tidak menampilkan nomor versi untuk app ini.\n${tgl}\nIsi SINCE untuk deteksi lewat tanggal update.`);
  } else {
    console.log(`Versi tidak bisa dibandingkan. Terbaru di Play Store: ${res.latest}\n${tgl}`);
  }
}

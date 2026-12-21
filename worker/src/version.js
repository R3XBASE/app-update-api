// JS, Cloudflare Worker / Node: ekstraksi dan perbandingan versi (fungsi murni)
// Menangani versionName aneh: "[8.6.108] 8.6.108", "v2.0 build 345",
// "1.0.0-beta", "2026.12.18", angka sangat besar, nol di depan.

// Prioritas: angka bertitik pertama (1.2.3), kalau tidak ada: angka pertama.
export function extract_version(v) {
  const s = String(v ?? "");
  const dotted = /\d+(?:\.\d+)+/.exec(s);
  if (dotted) return dotted[0];
  const plain = /\d+/.exec(s);
  return plain ? plain[0] : null;
}

function normalize_segment(seg) {
  const t = seg.replace(/^0+/, "");
  return t === "" ? "0" : t;
}

// Segmen disimpan sebagai string agar angka besar tidak kehilangan presisi.
export function parse_version(v) {
  const e = extract_version(v);
  return e ? e.split(".").map(normalize_segment) : null;
}

function compare_segment(a, b) {
  if (a.length !== b.length) return a.length < b.length ? -1 : 1;
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

// -1 kalau a < b, 0 sama, 1 kalau a > b, null kalau salah satu tidak punya angka
export function compare_versions(a, b) {
  const pa = parse_version(a);
  const pb = parse_version(b);
  if (!pa || !pb) return null;
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const c = compare_segment(pa[i] ?? "0", pb[i] ?? "0");
    if (c !== 0) return c;
  }
  return 0;
}

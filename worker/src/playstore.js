// JS, Cloudflare Worker: baca data app dari halaman Play Store (tanpa library, Workers tidak punya Node http)
// Path dari struktur google-play-scraper (block ds:N). Terverifikasi pada HTML asli
// com.jago.digitalBanking dan com.daerisoft.thespikerm (21 Des 2026).
export const PATHS = {
  title: [1, 2, 0, 0],
  version: [1, 2, 140, 0, 0, 0],
  updated: [1, 2, 145, 0, 1, 0], // detik
};

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const VERSION_STRICT = /^\d+(\.\d+)+$/;
const CACHE_SECONDS = 1800;
const FETCH_TIMEOUT_MS = 8000;

export function dig(obj, path) {
  let cur = obj;
  for (const k of path) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[k];
  }
  return cur;
}

export function parse_blocks(html) {
  const blocks = {};
  const re = /AF_initDataCallback\(\{key: '(ds:\d+)'[\s\S]*?data:([\s\S]*?), sideChannel: \{\}\}\);<\//g;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      blocks[m[1]] = JSON.parse(m[2]);
    } catch {
      // block rusak, lewati
    }
  }
  return blocks;
}

export function find_app_data(blocks) {
  for (const [key, data] of Object.entries(blocks)) {
    const title = dig(data, PATHS.title);
    if (typeof title === "string" && title) return { key, data, title };
  }
  return null;
}

// String di path boleh format apa saja asal mengandung angka ("[8.6.108] 8.6.108").
export function read_version(data) {
  const fixed = dig(data, PATHS.version);
  if (typeof fixed === "string" && /\d/.test(fixed)) return { value: fixed, via: "path" };
  const list = dig(data, [1, 2]);
  if (Array.isArray(list)) {
    for (let i = 0; i < list.length; i++) {
      const v = dig(list, [i, 0, 0, 0]);
      if (typeof v === "string" && VERSION_STRICT.test(v)) return { value: v, via: `scan[${i}]` };
    }
  }
  return null;
}

export function read_updated(data) {
  const s = dig(data, PATHS.updated);
  return Number.isInteger(s) && s > 1.3e9 && s < 4e9 ? s * 1000 : null;
}

// Tanpa angka versi ("Varies with device"): sukses dengan version null, asalkan
// blok versi masih ada di halaman. Kalau blok-nya hilang, itu struktur berubah: error.
export function parse_app(html) {
  const found = find_app_data(parse_blocks(html));
  if (!found) return { ok: false, error: "PARSE_FAILED" };
  const v = read_version(found.data);
  if (!v) {
    const block_exists = Array.isArray(dig(found.data, PATHS.version.slice(0, 3)));
    if (!block_exists) return { ok: false, error: "VERSION_NOT_FOUND" };
  }
  return {
    ok: true,
    title: found.title,
    version: v ? v.value : null,
    updated: read_updated(found.data),
    via: v ? v.via : "none",
  };
}

export async function fetch_app(id) {
  const url = `https://play.google.com/store/apps/details?id=${encodeURIComponent(id)}&hl=en&gl=us`;
  let res;
  try {
    res = await fetch(url, {
      headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
      cf: { cacheTtl: CACHE_SECONDS, cacheEverything: true },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, error: "FETCH_FAILED" };
  }
  if (res.status === 404) return { ok: false, error: "NOT_FOUND" };
  if (!res.ok) return { ok: false, error: `UPSTREAM_${res.status}` };
  return parse_app(await res.text());
}

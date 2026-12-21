// JS, Cloudflare Worker: GET /check?pkg=<id|link>&version=<x>[&since=<ts>][&format=text]
// File statis di worker/public dilayani lewat [assets]; sisanya masuk ke handler ini.
import { compare_versions, extract_version } from "./version.js";
import { fetch_app } from "./playstore.js";
import { format_updated } from "./format.js";
import { list_examples, render_example } from "./examples.js";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, OPTIONS",
  "access-control-max-age": "86400",
};
const PKG_RE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/;
const MAX_VERSION_LEN = 64;
// Versi untuk contoh kode masuk ke string literal berbagai bahasa: hanya karakter aman.
const SAFE_VERSION_RE = /^[A-Za-z0-9._+-]{1,64}$/;

export function extract_package(input) {
  const s = String(input ?? "").trim();
  const m = /[?&]id=([A-Za-z0-9_.]+)/.exec(s);
  const id = m ? m[1] : s;
  return PKG_RE.test(id) ? id : null;
}

// latest null = Play Store tidak menampilkan nomor versi; since = timestamp update (ms) yang kamu tahu.
export function decide_status(current, latest, updated = null, since = null) {
  if (latest === null || latest === undefined) {
    if (Number.isFinite(since) && Number.isFinite(updated)) return updated > since ? "UPDATE" : "LATEST";
    return "NO_VERSION";
  }
  if (!current) return "INFO";
  const c = compare_versions(current, latest);
  if (c === null) return "UNKNOWN";
  return c < 0 ? "UPDATE" : "LATEST";
}

// Menerima detik atau milidetik.
function to_ms(raw) {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n < 1e11 ? n * 1000 : n;
}

function text_field(v) {
  const s = String(v ?? "").replace(/[|\r\n]+/g, " ").trim();
  return s || "-";
}

// Hanya hasil sukses yang boleh di-cache klien; error tidak.
function cache_header(status) {
  return { "cache-control": status === 200 ? "public, max-age=300" : "no-store" };
}

function respond(body, status, text_mode) {
  if (text_mode) {
    const line = body.ok
      ? [body.status, body.latest, body.updated, body.updated_text].map(text_field).join("|")
      : `ERROR|${text_field(body.error)}`;
    return new Response(line + "\n", {
      status,
      headers: { ...CORS, ...cache_header(status), "content-type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { ...CORS, ...cache_header(status), "content-type": "application/json; charset=utf-8" },
  });
}

function handle_example(url) {
  const m = /^\/example(?:\/([a-z0-9]+))?\/?$/.exec(url.pathname);
  if (!m) return null;
  if (!m[1]) return respond(list_examples(url.origin), 200, false);

  const opts = {};
  const raw_pkg = (url.searchParams.get("pkg") || "").trim();
  if (raw_pkg) {
    opts.pkg = extract_package(raw_pkg);
    if (!opts.pkg) return respond({ ok: false, error: "BAD_PKG" }, 400, false);
  }
  const raw_ver = (url.searchParams.get("version") || "").trim();
  if (raw_ver) {
    if (!SAFE_VERSION_RE.test(raw_ver)) return respond({ ok: false, error: "BAD_VERSION" }, 400, false);
    opts.version = raw_ver;
  }
  const code = render_example(m[1], url.origin, opts);
  if (code === null) return respond({ ok: false, error: "UNKNOWN_LANGUAGE" }, 404, false);
  return new Response(code, {
    headers: { ...CORS, ...cache_header(200), "content-type": "text/plain; charset=utf-8" },
  });
}

async function handle(req) {
  const url = new URL(req.url);
  const text_mode = url.searchParams.get("format") === "text";
  const example = handle_example(url);
  if (example) return example;
  if (url.pathname !== "/check") {
    return respond({ ok: false, error: "USE /check?pkg=<id|link>&version=<x>&format=text , atau /example" }, 404, text_mode);
  }
  const pkg = extract_package(url.searchParams.get("pkg"));
  if (!pkg) return respond({ ok: false, error: "BAD_PKG" }, 400, text_mode);
  const current = (url.searchParams.get("version") || "").trim();
  if (current.length > MAX_VERSION_LEN) return respond({ ok: false, error: "BAD_VERSION" }, 400, text_mode);
  const since = to_ms(url.searchParams.get("since"));

  const info = await fetch_app(pkg);
  if (!info.ok) return respond(info, info.error === "NOT_FOUND" ? 404 : 502, text_mode);

  const latest = info.version ? extract_version(info.version) ?? info.version : null;
  return respond(
    {
      ok: true,
      package: pkg,
      title: info.title,
      latest,
      latest_raw: info.version,
      current: current || null,
      status: decide_status(current, info.version, info.updated, since),
      updated: info.updated,
      updated_text: format_updated(info.updated),
      updated_iso: info.updated ? new Date(info.updated).toISOString() : null,
      store_url: `https://play.google.com/store/apps/details?id=${pkg}`,
      via: info.via,
    },
    200,
    text_mode
  );
}

export default {
  async fetch(req) {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (req.method !== "GET" && req.method !== "HEAD") {
      return respond({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405, false);
    }
    try {
      return await handle(req);
    } catch {
      const text_mode = new URL(req.url).searchParams.get("format") === "text";
      return respond({ ok: false, error: "INTERNAL" }, 500, text_mode);
    }
  },
};

// JS, Cloudflare Worker / Node: sajikan contoh klien; URL API, package, dan versi diganti saat disajikan
import { EXAMPLES, PLACEHOLDER } from "./examples_data.js";

export const DEFAULT_PKG = "com.example.app";
export const DEFAULT_VERSION = "1.0.0";

const escape_re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Satu kali lewat: nilai pengganti tidak pernah diproses ulang (mis. package yang memuat "1.0.0").
const TOKEN_RE = new RegExp([PLACEHOLDER, DEFAULT_PKG, DEFAULT_VERSION].map(escape_re).join("|"), "g");

export function list_examples(origin) {
  return Object.entries(EXAMPLES).map(([id, e]) => ({
    id,
    title: e.title,
    file: `check_update.${e.ext}`,
    url: `${origin}/example/${id}`,
  }));
}

// pkg dan version harus sudah divalidasi pemanggil (hanya karakter aman untuk dimasukkan ke string literal).
// null kalau bahasa tidak ada.
export function render_example(id, origin, { pkg = DEFAULT_PKG, version = DEFAULT_VERSION } = {}) {
  const e = Object.hasOwn(EXAMPLES, id) ? EXAMPLES[id] : null;
  if (!e) return null;
  return e.content.replace(TOKEN_RE, (m) => (m === PLACEHOLDER ? `${origin}/check` : m === DEFAULT_PKG ? pkg : version));
}

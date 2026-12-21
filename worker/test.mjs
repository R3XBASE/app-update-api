// Node: tes fungsi murni dan handler. Fixture buatan sendiri, bukan halaman Play Store asli.
import assert from "node:assert/strict";
import { compare_versions, extract_version } from "./src/version.js";
import { parse_app } from "./src/playstore.js";
import { format_updated } from "./src/format.js";
import worker, { extract_package, decide_status } from "./src/index.js";

// --- ekstraksi dan perbandingan versi
assert.equal(extract_version("[8.6.108] 8.6.108"), "8.6.108");
assert.equal(extract_version("v2.0 build 345"), "2.0");
assert.equal(extract_version("Build 345 (1.2.3)"), "1.2.3");
assert.equal(extract_version("20261218"), "20261218");
assert.equal(extract_version("Varies with device"), null);
assert.equal(extract_version(""), null);
assert.equal(extract_version(null), null);

assert.equal(compare_versions("8.0.10", "8.101.0"), -1);
assert.equal(compare_versions("8.101.0", "8.92.0"), 1);
assert.equal(compare_versions("8.6.108", "8.6.108"), 0);
assert.equal(compare_versions("8.6", "8.6.0"), 0);
assert.equal(compare_versions("1.0-beta", "1.0"), 0);
assert.equal(compare_versions("8.0.10", "[8.6.108] 8.6.108"), -1);
assert.equal(compare_versions("8.6.108", "[8.6.108] 8.6.108"), 0);
assert.equal(compare_versions("2026.12.18", "2026.12.9"), 1);
assert.equal(compare_versions("20261218123456789012", "20261218123456789013"), -1);
assert.equal(compare_versions("1.02", "1.2"), 0);
assert.equal(compare_versions("1", "1.0.5"), -1);
assert.equal(compare_versions(" 8.6.108 ", "8.6.108"), 0);
assert.equal(compare_versions("abc", "1.0"), null);
assert.equal(compare_versions("1.0", "Varies with device"), null);

// --- package dan status
assert.equal(extract_package("com.jago.digitalBanking"), "com.jago.digitalBanking");
assert.equal(extract_package("https://play.google.com/store/apps/details?id=com.daerisoft.thespikerm&hl=id"), "com.daerisoft.thespikerm");
assert.equal(extract_package("bukan package"), null);
assert.equal(extract_package(""), null);

assert.equal(decide_status("", "8.1"), "INFO");
assert.equal(decide_status("8.0.10", "8.101.0"), "UPDATE");
assert.equal(decide_status("8.101.0", "8.101.0"), "LATEST");
assert.equal(decide_status("x", "8.101.0"), "UNKNOWN");
assert.equal(decide_status("8.0", null, null, null), "NO_VERSION");
assert.equal(decide_status("8.0", null, 2000, 1000), "UPDATE");
assert.equal(decide_status("8.0", null, 1000, 2000), "LATEST");

// --- tanggal
assert.equal(format_updated(1797579807000), "18 Des 2026 14:43 WIB");
assert.equal(format_updated(1797509007000), "17 Des 2026 19:03 WIB");
assert.equal(format_updated(null), null);
assert.equal(format_updated(NaN), null);

// --- parser halaman
function page(list) {
  const data = [null, [null, null, list]];
  return `<html><script nonce="a">AF_initDataCallback({key: 'ds:5', hash: '13', data:${JSON.stringify(data)}, sideChannel: {}});</script></html>`;
}
function make_list(version_cell, ts_sec) {
  const list = new Array(150).fill(null);
  list[0] = ["Game Test"];
  list[140] = version_cell;
  list[145] = [[null, [ts_sec]]];
  return list;
}

let r = parse_app(page(make_list([[["8.101.0"]]], 1797509007)));
assert.deepEqual([r.ok, r.title, r.version, r.updated, r.via], [true, "Game Test", "8.101.0", 1797509007000, "path"]);

r = parse_app(page(make_list([[["[8.6.108] 8.6.108"]]], 1797509007)));
assert.deepEqual([r.ok, r.version, r.via], [true, "[8.6.108] 8.6.108", "path"]);

const shifted = new Array(150).fill(null);
shifted[0] = ["Game Test"];
shifted[141] = [[["9.2.1"]]];
r = parse_app(page(shifted));
assert.deepEqual([r.version, r.via], ["9.2.1", "scan[141]"]);

r = parse_app(page(make_list([[["Varies with device"]]], 1797509007)));
assert.deepEqual([r.ok, r.version, r.via], [true, null, "none"]);

r = parse_app(page(make_list(null, 1797509007)));
assert.deepEqual([r.ok, r.error], [false, "VERSION_NOT_FOUND"]);

assert.equal(parse_app("<html>consent</html>").error, "PARSE_FAILED");

// --- handler (fetch palsu)
async function call(html, query, upstream_status = 200) {
  globalThis.fetch = async () => new Response(html, { status: upstream_status });
  const res = await worker.fetch(new Request("https://x.dev/check?" + query));
  return { status: res.status, body: (await res.text()).trim() };
}

let c = await call(page(make_list([[["8.101.0"]]], 1797579807)), "pkg=com.a.b&version=8.92.0&format=text");
assert.deepEqual(c, { status: 200, body: "UPDATE|8.101.0|1797579807000|18 Des 2026 14:43 WIB" });

c = await call(page(make_list([[["[8.6.108] 8.6.108"]]], 1797509007)), "pkg=com.a.b&version=8.6.108&format=text");
assert.deepEqual(c, { status: 200, body: "LATEST|8.6.108|1797509007000|17 Des 2026 19:03 WIB" });

const none = page(make_list([[["Varies with device"]]], 1797509007));
c = await call(none, "pkg=com.a.b&format=text");
assert.deepEqual(c, { status: 200, body: "NO_VERSION|-|1797509007000|17 Des 2026 19:03 WIB" });
c = await call(none, "pkg=com.a.b&since=1797400000&format=text");
assert.equal(c.body.split("|")[0], "UPDATE");
c = await call(none, "pkg=com.a.b&since=1797600000000&format=text");
assert.equal(c.body.split("|")[0], "LATEST");

c = await call(page(make_list(null, 1797509007)), "pkg=com.a.b&format=text");
assert.deepEqual(c, { status: 502, body: "ERROR|VERSION_NOT_FOUND" });

c = await call("x", "pkg=com.a.b&format=text", 404);
assert.deepEqual(c, { status: 404, body: "ERROR|NOT_FOUND" });

c = await call("x", "pkg=zzz&format=text");
assert.deepEqual(c, { status: 400, body: "ERROR|BAD_PKG" });

c = await call("x", "pkg=com.a.b&format=text&version=" + "9".repeat(100));
assert.deepEqual(c, { status: 400, body: "ERROR|BAD_VERSION" });

c = await call(page(make_list([[["[8.6.108] 8.6.108"]]], 1797509007)), "pkg=com.a.b&version=8.0.10");
const j = JSON.parse(c.body);
assert.deepEqual([j.latest, j.latest_raw, j.status], ["8.6.108", "[8.6.108] 8.6.108", "UPDATE"]);

// --- method, preflight, header
globalThis.fetch = async () => new Response("x");
let m = await worker.fetch(new Request("https://x.dev/check?pkg=com.a.b", { method: "POST" }));
assert.equal(m.status, 405);
m = await worker.fetch(new Request("https://x.dev/check", { method: "OPTIONS" }));
assert.equal(m.status, 200);
assert.equal(m.headers.get("access-control-allow-origin"), "*");
globalThis.fetch = async () => { throw new Error("boom"); };
m = await worker.fetch(new Request("https://x.dev/check?pkg=com.a.b&format=text"));
assert.deepEqual([m.status, (await m.text()).trim()], [502, "ERROR|FETCH_FAILED"]);
globalThis.fetch = async () => new Response(page(make_list([[["1.0"]]], 1797509007)));
m = await worker.fetch(new Request("https://x.dev/check?pkg=com.a.b"));
assert.equal(m.headers.get("cache-control"), "public, max-age=300");

// --- contoh klien
import { EXAMPLES, PLACEHOLDER } from "./src/examples_data.js";
import { DEFAULT_PKG, DEFAULT_VERSION, render_example } from "./src/examples.js";
globalThis.fetch = async () => new Response("x");
const ask = async (path) => {
  const r = await worker.fetch(new Request("https://api.contoh.id" + path));
  return { status: r.status, body: await r.text() };
};
const count = (text, sub) => text.split(sub).length - 1;

let e = await ask("/example");
const listing = JSON.parse(e.body);
assert.equal(e.status, 200);
assert.deepEqual(listing.map((x) => x.id), Object.keys(EXAMPLES));
assert.equal(listing[0].url, "https://api.contoh.id/example/lua");

for (const id of Object.keys(EXAMPLES)) {
  const src = EXAMPLES[id].content;
  assert.equal(count(src, PLACEHOLDER), 1, id + ": URL API harus tepat satu");
  assert.equal(count(src, DEFAULT_PKG), 1, id + ": package default harus tepat satu");
  assert.equal(count(src, DEFAULT_VERSION), 1, id + ": versi default harus tepat satu");
  assert.ok(!/daerisoft|thespikerm/.test(src), id + ": masih ada package spesifik");

  e = await ask(`/example/${id}`);
  assert.equal(e.status, 200, id);
  assert.ok(e.body.includes("https://api.contoh.id/check"), id + ": URL tidak diganti");
  assert.ok(e.body.includes(DEFAULT_PKG) && e.body.includes(DEFAULT_VERSION), id);

  e = await ask(`/example/${id}?pkg=com.whatsapp&version=2.24.5-beta`);
  assert.equal(e.status, 200, id);
  assert.ok(e.body.includes("com.whatsapp") && e.body.includes("2.24.5-beta"), id + ": pkg/versi tidak diganti");
  assert.equal(count(e.body, "com.whatsapp"), 1, id);
  assert.ok(!e.body.includes(DEFAULT_PKG) && !e.body.includes(PLACEHOLDER), id + ": sisa placeholder");
}
// link Play Store diterima, hasil hanya package id-nya
e = await ask("/example/python?pkg=" + encodeURIComponent("https://play.google.com/store/apps/details?id=com.a.b&hl=id"));
assert.ok(e.body.includes("com.a.b") && !e.body.includes("play.google.com"));
// pengganti yang mengandung teks default tidak diproses ulang
assert.ok(render_example("python", "https://x.id", { pkg: "com.x.1.0.0", version: "2.0" }).includes('"com.x.1.0.0"'));
// input berbahaya ditolak
for (const bad of ["pkg=com.a%22b", "pkg=com.a.b%27%3Bx", "pkg=bukan%20package", "version=1.0%22%3Bx", "version=%24%7Bx%7D", "version=" + "9".repeat(65)]) {
  e = await ask("/example/python?" + bad);
  assert.equal(e.status, 400, bad);
}
assert.equal((await ask("/example/cobol")).status, 404);
assert.equal((await ask("/example/constructor")).status, 404);

console.log("semua tes lulus");

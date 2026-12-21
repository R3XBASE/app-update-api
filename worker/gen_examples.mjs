// Node: bangkitkan worker/src/examples_data.js dari examples/check_update.*
// Pakai: node worker/gen_examples.mjs          (tulis file)
//        node worker/gen_examples.mjs --check  (gagal kalau file belum diperbarui)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LANGS = [
  ["lua", "Lua (GameGuardian)", "lua"],
  ["python", "Python 3", "py"],
  ["javascript", "JavaScript (Node.js / browser)", "js"],
  ["bash", "Bash + curl (Linux, macOS, Termux)", "sh"],
  ["powershell", "PowerShell", "ps1"],
  ["php", "PHP", "php"],
  ["java", "Java 11+", "java"],
  ["kotlin", "Kotlin (Android)", "kt"],
  ["csharp", "C# (.NET 6+)", "cs"],
  ["go", "Go", "go"],
  ["dart", "Dart / Flutter", "dart"],
];

const examples = {};
for (const [id, title, ext] of LANGS) {
  const content = readFileSync(join(root, "examples", `check_update.${ext}`), "utf8");
  examples[id] = { title, ext, content };
}
const out =
  "// JS: DIBANGKITKAN oleh worker/gen_examples.mjs dari examples/. Jangan edit manual.\n" +
  `export const PLACEHOLDER = "https://app-update-api.r3xbasedevs.workers.dev/check";\n` +
  `export const EXAMPLES = ${JSON.stringify(examples, null, 2)};\n`;

const target = join(root, "worker", "src", "examples_data.js");
if (process.argv.includes("--check")) {
  let cur = "";
  try { cur = readFileSync(target, "utf8"); } catch {}
  if (cur !== out) {
    console.error("examples_data.js usang: jalankan `npm run examples`");
    process.exit(1);
  }
} else {
  writeFileSync(target, out);
  console.log("ditulis:", target);
}

// vendor-ee2-lang.mjs - pull one or more language data sets for the vendored EE2 parser.
//
//   node scripts/vendor-ee2-lang.mjs ru pt de fr es
//   node scripts/vendor-ee2-lang.mjs            (defaults to all six we ship)
//
// Why this exists: the parser reads items/stats for ONE language at a time and we only
// vendored `en`. A player running a Russian client copies Russian item text, which the
// English data cannot match at all - the price check simply fails. Each language is ~2.7MB
// against a ~97MB installer, so we ship them rather than downloading at runtime.
//
// Upstream ships the .ndjson + client_strings only; the four *.index.bin lookup files are a
// build artifact, so gen-ee2-index.mjs regenerates them per language afterwards.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_ROOT = path.join(HERE, "..", "renderer", "vendor", "ee2", "data");
const revision = process.env.EE2_REVISION || "master";
if (revision !== "master" && !/^[0-9a-f]{40}$/.test(revision)) throw new Error("Invalid EE2 revision");
const RAW = `https://raw.githubusercontent.com/Kvan7/Exiled-Exchange-2/${revision}/renderer/public/data`;
// app_i18n.json is EE2's OWN interface translation - we have our own catalogs, skip it.
// Scheduled imports only update JSON data. Executable parser translations
// stay pinned until a maintainer reviews them during a manual import.
const FILES = ["items.ndjson", "stats.ndjson"];
if (process.env.EE2_DATA_ONLY !== "1") FILES.push("client_strings.js");
const DEFAULT_LANGS = ["en", "ru", "pt", "de", "fr", "es"];

const langs = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_LANGS;

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

for (const lang of langs) {
  const dir = path.join(DATA_ROOT, lang);
  fs.mkdirSync(dir, { recursive: true });
  let bytes = 0;
  for (const file of FILES) {
    let buf = await get(`${RAW}/${lang}/${file}`);
    // The runtime reader requires a final newline for the last indexed record.
    if (file.endsWith(".ndjson") && buf.at(-1) !== 10) buf = Buffer.concat([buf, Buffer.from("\n")]);
    // The bundled parser indexes one stat per line. Newer EE2 data also
    // groups alternatives under resolve/stats. Keep the existing first-match
    // rule for ambiguous matchers while indexing each distinct reference.
    if (file === "stats.ndjson") {
      const rows = buf.toString("utf8").trimEnd().split("\n").flatMap(line => {
        const row = JSON.parse(line);
        if (row.ref) return [line];
        if (!row.stats?.length || !row.stats.every(stat => stat.ref)) {
          throw new Error("Unexpected EE2 stat format in " + lang);
        }
        return row.stats.map(stat => JSON.stringify(stat));
      });
      buf = Buffer.from(rows.join("\n") + "\n");
    }
    fs.writeFileSync(path.join(dir, file), buf);
    bytes += buf.length;
  }
  // the runtime binary-searches these; they must match the .ndjson byte-for-byte
  execFileSync(process.execPath, [path.join(HERE, "gen-ee2-index.mjs"), lang], { stdio: "inherit" });
  console.log(`  ${lang}: ${(bytes / 1048576).toFixed(1)}MB downloaded + indexes rebuilt`);
}
console.log(`done: ${langs.join(", ")}`);

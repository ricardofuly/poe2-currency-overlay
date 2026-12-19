// Run after npm run build:item. Exercise the same bundle as the overlay offline.
import assert from "node:assert/strict";
import fs from "node:fs";

globalThis.window = globalThis;
globalThis.fetch = async url => {
  assert.ok(url.startsWith("ee2://root/data/"));
  const file = new URL("../renderer/vendor/ee2/" + url.slice("ee2://root/".length), import.meta.url);
  return new Response(fs.readFileSync(file));
};
await import("../renderer/item-tab.bundle.js");

for (const lang of ["en", "ru", "de", "fr", "es", "pt"]) {
  await window.EE2.init(lang);
  const data = new URL("../renderer/vendor/ee2/data/" + lang + "/", import.meta.url);
  const rows = file => fs.readFileSync(new URL(file, data), "utf8").trimEnd().split("\n").map(JSON.parse);
  for (const { namespace, refName } of rows("items.ndjson")) {
    if (refName) assert.equal(window.EE2.itemByRef(namespace, refName)?.[0]?.refName, refName);
  }
  for (const { ref } of rows("stats.ndjson")) {
    assert.ok(ref);
    assert.equal(window.EE2.statByRef(ref)?.ref, ref);
  }
  console.log(lang, "OK");
}

const parsed = window.EE2.parse("Classe do Item: Armaduras Corporais\nRaridade: Normal\nCouraça Abissal\n--------\nNível do Item: 82\n");
assert.ok(parsed.ok, parsed.error);
assert.equal(parsed.item.info.refName, "Abyssal Cuirass");

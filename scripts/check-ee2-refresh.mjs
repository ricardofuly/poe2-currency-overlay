// Compare the proposed import with the checked-in baseline before committing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const text = value => typeof value === 'string' && value.trim().length > 0;
function keys(raw, type) {
  const result = new Set();
  for (const line of raw.trimEnd().split('\n')) {
    const row = JSON.parse(line);
    if (type === 'items') {
      assert(text(row.namespace), 'Missing item namespace');
      // EE2 includes placeholder records for unnamed unique bases.
      if (!row.refName && !row.name && text(row.unique?.base)) continue;
      assert(text(row.refName) && text(row.name), 'Missing item name or reference');
      result.add(row.namespace + '::' + row.refName);
    } else {
      assert(text(row.ref) && Array.isArray(row.matchers) &&
        row.matchers.some(m => text(m.string) || text(m.advanced)), 'Invalid stat or matchers');
      result.add(row.ref);
    }
  }
  return result;
}

for (const type of ['items', 'stats']) {
  let english;
  for (const lang of ['en', 'pt', 'de', 'es', 'fr', 'ru']) {
    const file = `renderer/vendor/ee2/data/${lang}/${type}.ndjson`;
    const before = keys(execFileSync('git', ['show', 'HEAD:' + file],
      { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }), type);
    const after = keys(fs.readFileSync(file, 'utf8'), type);
    const removed = [...before].filter(key => !after.has(key)).length;
    console.log(`${lang} ${type}: ${before.size} -> ${after.size} (${removed} removed)`);
    assert(removed <= before.size * 0.05, 'Over 5% of references removed. Review the import manually.');
    english ??= after;
    assert(after.size === english.size && [...english].every(key => after.has(key)),
      `Reference mismatch in ${file}`);
  }
}

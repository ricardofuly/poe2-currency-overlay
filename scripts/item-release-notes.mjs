import fs from 'node:fs';
import assert from 'node:assert/strict';

const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const revision = process.env.EE2_REVISION;
assert(/^[0-9a-f]{40}$/.test(revision));
assert(/^\d+\.\d+\.\d+$/.test(version));
const file = 'renderer/release-notes.js';
const history = fs.readFileSync(file, 'utf8');
const marker = 'window.RELEASE_NOTES = [';
assert(history.includes(marker));
const entry = {
  version,
  date: new Date().toISOString().slice(0, 10),
  notes: ['Updated items and modifiers from Exiled Exchange 2 in all six languages.']
};
fs.writeFileSync(`.github/releases/v${version}.md`,
  `Base de itens e modificadores atualizada nos seis idiomas.\n\n[Fonte no Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2/commit/${revision})\n`,
  { flag: 'wx' });
fs.writeFileSync(file, history.replace(marker, marker + '\n  ' + JSON.stringify(entry) + ','));

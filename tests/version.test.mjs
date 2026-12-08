import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSION } from '../js/version.js';

test('la version affichée est celle du haut de CHANGELOG.md, et le format est respecté', () => {
  const md = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  const heads = [...md.matchAll(/^## (\d+\.\d+) — (\d{4}-\d{2}-\d{2})(?: — .+)?$/gm)];
  assert.ok(heads.length >= 1);
  assert.equal(heads[0][1], VERSION);
  assert.ok(md.startsWith('# Véga\n'));
  assert.ok(md.indexOf('## À venir') < md.indexOf(`## ${VERSION} `));
  assert.ok(!/\p{Extended_Pictographic}/u.test(md), 'pas d’emoji');
  assert.ok(!/^### (?!Nouveautés|Correctifs)\D/m.test(md.split('## À venir')[1].split(/^## \d/m)[1] || ''));
});

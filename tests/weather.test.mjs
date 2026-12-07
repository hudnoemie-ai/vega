import test from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER, tipOf, knowOf } from '../js/weather.js';

test('7 météos, 3 conseils chacune, conseil stable dans la journée et variable d’un jour à l’autre', () => {
  assert.equal(WEATHER.length, 7);
  for (const w of WEATHER) {
    assert.equal(w.tips.length, 3);
    assert.equal(tipOf(w, '2026-12-07'), tipOf(w, '2026-12-07'));
    const seen = new Set(['2026-12-07', '2026-12-08', '2026-12-09'].map((d) => tipOf(w, d)));
    assert.equal(seen.size, 3);
  }
  assert.notEqual(knowOf('2026-12-07'), knowOf('2026-12-08'));
});

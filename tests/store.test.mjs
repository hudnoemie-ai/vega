import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitize, cleanDay, defaults } from '../js/store.js';

test('sanitize : valeurs invalides ramenées aux défauts', () => {
  const s = sanitize({ cycleLen: 999, periodLen: 'x', contraception: 'magie', periods: ['2026-12-01', 'pas-une-date', '2026-12-01'], onboarded: true });
  assert.equal(s.cycleLen, 28); assert.equal(s.periodLen, 5); assert.equal(s.contraception, 'none');
  assert.deepEqual(s.periods, ['2026-12-01']); assert.ok(s.onboarded);
});
test('sanitize : pas « onboardé » sans règles (sauf partenaire)', () => {
  assert.ok(!sanitize({ onboarded: true }).onboarded);
  assert.ok(sanitize({ onboarded: true, role: 'partner' }).onboarded);
});
test('cleanDay : filtre les symptômes inconnus et vide les jours sans contenu', () => {
  assert.equal(cleanDay({ flow: 0, symptoms: [], mood: '', note: '' }), null);
  const d = cleanDay({ flow: 2, symptoms: ['migraine', 'bidon', 'migraine'], mood: 'sad', note: 'x'.repeat(900) });
  assert.deepEqual(d.symptoms, ['migraine']); assert.equal(d.note.length, 500); assert.equal(d.flow, 2);
});
test('sanitize : jours et météo', () => {
  const s = sanitize({ days: { '2026-12-01': { flow: 1 }, 'x': { flow: 1 }, '2026-12-02': {} }, weather: { date: '2026-12-01', key: 'storm' } });
  assert.deepEqual(Object.keys(s.days), ['2026-12-01']); assert.equal(s.weather.key, 'storm');
  assert.equal(sanitize({ weather: { date: '2026-12-01', key: 'tornade' } }).weather.key, '');
});
test('defaults : partage activé, textes vides', () => {
  const d = defaults(); assert.ok(d.share.countdown && d.share.weather); assert.equal(d.share.words, '');
});

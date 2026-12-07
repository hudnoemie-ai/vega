import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/cycle.js';

test('dates : addDays / diffDays', () => {
  assert.equal(c.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(c.diffDays('2026-12-01', '2026-12-29'), 28);
  assert.equal(c.diffDays('2026-03-28', '2026-03-30'), 2); // passage à l'heure d'été
  assert.ok(c.isDateStr('2026-02-28'));
  assert.ok(!c.isDateStr('2026-02-30'));
});

test('cycle de 28 jours : ovulation jour 15, fenêtre fertile jours 10 à 16', () => {
  assert.equal(c.ovulationDay(28), 15);
  assert.deepEqual(c.fertileRange(28), [10, 16]);
  assert.ok(!c.isFertile(9, 28) && c.isFertile(10, 28) && c.isFertile(16, 28) && !c.isFertile(17, 28));
});

test('ovulation = règles suivantes moins 14 jours', () => {
  for (const len of [24, 28, 35]) assert.equal(len - c.ovulationDay(len) + 1, 14);
});

test('phases pour 28 / 5', () => {
  assert.equal(c.phaseOf(1, 28, 5), 'menstrual');
  assert.equal(c.phaseOf(5, 28, 5), 'menstrual');
  assert.equal(c.phaseOf(6, 28, 5), 'foll');
  assert.equal(c.phaseOf(12, 28, 5), 'fertile');
  assert.equal(c.phaseOf(17, 28, 5), 'lut');
});

test('moyenne : repli sur la valeur déclarée avec moins de 2 écarts', () => {
  assert.equal(c.avgCycleLen(['2026-10-01'], 28), 28);
  assert.equal(c.avgCycleLen(['2026-10-01', '2026-10-31'], 28), 28);
});

test('moyenne : utilise les vrais cycles et ignore les écarts aberrants', () => {
  const s = ['2026-06-01', '2026-06-31'.replace('06-31', '07-01'), '2026-07-31', '2026-08-30'];
  assert.equal(c.avgCycleLen(s, 28), 30);
  assert.equal(c.avgCycleLen(['2026-01-01', '2026-01-03', '2026-02-05'], 28), 28); // 2 jours : même saignement, ignoré
});

test('fourchette : ±2 minimum, jamais plus de ±12', () => {
  assert.equal(c.spreadDays(['2026-10-01']), 2);
  assert.equal(c.spreadDays(['2026-08-01', '2026-08-29', '2026-09-26', '2026-10-24']), 2); // cycles réguliers
  const irregular = ['2026-01-01', '2026-01-23', '2026-03-01', '2026-03-25', '2026-05-05'];
  const s = c.spreadDays(irregular);
  assert.ok(s >= 3 && s <= c.MAX_SPREAD, `spread=${s}`);
});

test('todayInfo : rien avant la première règle', () => {
  assert.equal(c.todayInfo('2026-11-30', ['2026-12-01'], 28, 5), null);
});

test('todayInfo : jour 1', () => {
  const i = c.todayInfo('2026-12-01', ['2026-12-01'], 28, 5);
  assert.equal(i.day, 1); assert.equal(i.phase, 'menstrual');
  assert.equal(i.nextStart, '2026-12-29'); assert.equal(i.daysToNext, 28);
});

test('todayInfo : 8 jours avant, fourchette 6 à 10', () => {
  const i = c.todayInfo('2026-12-21', ['2026-12-01'], 28, 5);
  assert.equal(i.daysToNext, 8); assert.equal(i.low, 6); assert.equal(i.high, 10);
  assert.equal(i.day, 21); assert.equal(i.phase, 'lut');
});

test('todayInfo : fenêtre fertile le jour 10', () => {
  assert.equal(c.todayInfo('2026-12-10', ['2026-12-01'], 28, 5).phase, 'fertile');
  assert.equal(c.todayInfo('2026-12-09', ['2026-12-01'], 28, 5).phase, 'foll');
});

test('todayInfo : fourchette basse jamais négative', () => {
  const i = c.todayInfo('2026-12-28', ['2026-12-01'], 28, 5);
  assert.equal(i.daysToNext, 1); assert.equal(i.low, 0); assert.equal(i.high, 3);
});

test('todayInfo : règles attendues aujourd\'hui puis en retard', () => {
  const a = c.todayInfo('2026-12-29', ['2026-12-01'], 28, 5);
  assert.ok(a.late && a.expectedToday && a.phase === 'late' && a.overdue === 0);
  const b = c.todayInfo('2027-01-02', ['2026-12-01'], 28, 5);
  assert.ok(b.late && !b.expectedToday && b.overdue === 4 && b.day === 33);
});

test('todayInfo : nouvelles règles notées, le cycle repart à 1', () => {
  const i = c.todayInfo('2027-01-02', ['2026-12-01', '2026-12-31'], 28, 5);
  assert.equal(i.day, 3); assert.equal(i.phase, 'menstrual'); assert.ok(!i.late);
});

test('calendrier : règles notées, prévues et fenêtre fertile (28 j, début 29/11)', () => {
  const k = c.calendarKinds(['2026-11-29'], 28, 5, '2026-11-29', '2027-02-01');
  const days = (key) => [...k.entries()].filter(([, v]) => v[key]).map(([d]) => d);
  assert.deepEqual(days('period'), ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']);
  assert.equal(days('fertile')[0], '2026-12-08'); assert.equal(days('fertile').at(-1), '2026-12-14');
  assert.equal(days('predPeriod')[0], '2026-12-27'); assert.equal(days('predPeriod')[5], '2027-01-24');
});

test('calendrier : un cycle passé utilise sa vraie durée', () => {
  const k = c.calendarKinds(['2026-10-01', '2026-11-05'], 28, 5, '2026-10-01', '2026-11-30');
  const fert = [...k.entries()].filter(([, v]) => v.fertile).map(([d]) => d);
  assert.equal(fert[0], c.addDays('2026-10-01', c.fertileRange(35)[0] - 1));
});

test('monthGrid : semaines complètes, lundi en premier', () => {
  const g = c.monthGrid(2026, 11);
  assert.equal(g.length % 7, 0); assert.equal(g[0].date, '2026-11-30'); assert.ok(!g[0].inMonth);
  assert.equal(g.filter((x) => x.inMonth).length, 31);
});

test('countdownFrom : même logique que todayInfo', () => {
  const i = c.todayInfo('2026-12-21', ['2026-12-01'], 28, 5);
  const j = c.countdownFrom('2026-12-21', i.nextStart, i.spread);
  assert.equal(j.daysToNext, i.daysToNext); assert.equal(j.low, i.low); assert.equal(j.high, i.high);
  assert.ok(c.countdownFrom('2026-12-29', '2026-12-29', 2).expectedToday);
});

test('periodFrom : règles en cours côté partenaire', () => {
  const p = c.periodFrom('2026-12-07', '2026-12-06', 5);
  assert.deepEqual([p.day, p.inPeriod, p.left, p.justEnded], [2, true, 3, false]);
  assert.equal(c.periodFrom('2026-12-10', '2026-12-06', 5).left, 0);
  assert.equal(c.periodFrom('2026-12-11', '2026-12-06', 5).justEnded, true);
  assert.equal(c.periodFrom('2026-12-20', '2026-12-06', 5).inPeriod, false);
});

test('phaseFrom : phase partagée, null si cycle dépassé', () => {
  assert.equal(c.phaseFrom('2026-12-07', '2026-12-06', 28, 5).phase, 'menstrual');
  const f = c.phaseFrom('2026-12-15', '2026-12-06', 28, 5);   // jour 10 = début de la fenêtre
  assert.deepEqual([f.phase, f.startsFertile], ['fertile', true]);
  assert.equal(c.phaseFrom('2027-01-20', '2026-12-06', 28, 5), null);
});

test('todayInfo : inPeriod / periodLeft', () => {
  const i = c.todayInfo('2026-12-07', ['2026-12-06'], 28, 5);
  assert.deepEqual([i.inPeriod, i.periodLeft], [true, 3]);
  assert.equal(c.todayInfo('2026-12-20', ['2026-12-06'], 28, 5).inPeriod, false);
});

test('cycles irréguliers : tous les écarts comptent, fourchette élargie', () => {
  const starts = ['2026-02-21','2026-03-07','2026-04-05','2026-05-03','2026-05-29','2026-06-10','2026-07-12','2026-07-23','2026-08-30','2026-10-23','2026-11-22','2026-12-06'];
  assert.equal(c.avgCycleLen(starts, 28), 30);
  const s = c.spreadDays(starts);
  assert.ok(s > 5 && s <= c.MAX_SPREAD, `spread=${s}`);
});

test('parseDates : JJ/MM avec année déduite, doublons et erreurs', () => {
  const r = c.parseDates('21/02\n07/03, 06/12/2026 06/12 abc 31/02 2026-10-23', '2026-12-07');
  assert.deepEqual(r.dates, ['2026-02-21', '2026-03-07', '2026-10-23', '2026-12-06']);
  assert.deepEqual(r.bad, ['abc', '31/02']);
  assert.deepEqual(c.parseDates('15/12', '2026-12-07').dates, ['2025-12-15']); // futur → année précédente
});

test('weatherForecast : tendance seulement si assez de données et assez régulière', () => {
  const starts = ['2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01'];
  const log = { '2026-09-11': 'rain', '2026-10-11': 'rain', '2026-11-12': 'rain', '2026-09-05': 'sun', '2026-12-05': 'wind' };
  const f = c.weatherForecast(log, starts, 30, '2026-12-05', 7);   // jour 5 du cycle en cours
  const hit = f.days.find((x) => x.date === '2026-12-11');          // jour 11
  assert.equal(hit.key, 'rain');
  assert.equal(f.days.some((x) => x.date === '2026-12-06'), false); // pas assez de données ce jour-là
  assert.equal(c.weatherForecast({}, starts, 30, '2026-12-05').days.length, 0);
  assert.deepEqual(c.weatherForecast({ '2026-09-11': 'rain' }, starts, 30, '2026-12-05').stats, { logged: 1, cycles: 1 });
});

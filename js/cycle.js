// Logique pure du cycle de Véga : aucune dépendance, testable sous Node.
// Toutes les dates sont des chaînes "AAAA-MM-JJ" (jour local, jamais d'heure).

const u = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const pad = (n) => String(n).padStart(2, '0');

export const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const diffDays = (a, b) => Math.round((u(b) - u(a)) / 864e5);
export const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return toStr(new Date(y, m - 1, d + n)); };
export const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toStr(parse(s)) === s;

export const MIN_SPREAD = 2;   // une prévision n'est jamais plus précise que ± 2 jours
export const MAX_SPREAD = 5;

// Écarts plausibles (18 à 60 jours) entre deux débuts de règles consécutifs.
export function gapsOf(starts) {
  const gaps = [];
  for (let i = 1; i < starts.length; i++) {
    const g = diffDays(starts[i - 1], starts[i]);
    if (g >= 18 && g <= 60) gaps.push(g);
  }
  return gaps.slice(-6);
}

// Durée moyenne des derniers cycles (au moins 2 écarts), sinon la valeur donnée à l'installation.
export function avgCycleLen(starts, fallback) {
  const gaps = gapsOf(starts);
  if (gaps.length < 2) return fallback;
  return Math.min(45, Math.max(20, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)));
}

// Marge d'erreur (± jours) : écart-type des derniers cycles, entre 2 et 5. Moins de 3 cycles : 2.
export function spreadDays(starts) {
  const gaps = gapsOf(starts);
  if (gaps.length < 3) return MIN_SPREAD;
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length);
  return Math.min(MAX_SPREAD, Math.max(MIN_SPREAD, Math.round(sd)));
}

// Ovulation estimée = prochaines règles - 14 jours. En numéro de jour du cycle : len - 13.
export const ovulationDay = (len) => len - 13;
// Fenêtre fertile estimée : 5 jours avant l'ovulation jusqu'à 1 jour après.
export const fertileRange = (len) => [ovulationDay(len) - 5, ovulationDay(len) + 1];
export const isFertile = (day, len) => { const [a, b] = fertileRange(len); return day >= a && day <= b; };

export function phaseOf(day, len, periodLen) {
  if (day <= periodLen) return 'menstrual';
  if (isFertile(day, len)) return 'fertile';
  if (day < fertileRange(len)[0]) return 'foll';
  return 'lut';
}

export const PHASE_LABEL = {
  menstrual: 'règles',
  foll: 'phase folliculaire',
  fertile: 'fenêtre fertile (estimée)',
  lut: 'phase lutéale',
  late: 'règles attendues',
};

// Ce qu'il faut afficher pour `today`. starts = débuts de règles triés (ordre croissant).
export function todayInfo(today, starts, fallbackLen, periodLen) {
  const past = starts.filter((s) => s <= today);
  if (!past.length) return null;
  const len = avgCycleLen(starts, fallbackLen);
  const spread = spreadDays(starts);
  const start = past[past.length - 1];
  const diff = diffDays(start, today);          // 0 le jour du début
  const day = diff + 1;
  const nextStart = addDays(start, len);
  const daysToNext = diffDays(today, nextStart); // négatif si les règles sont attendues depuis
  const overdue = daysToNext < 0 ? -daysToNext : 0;
  const expectedToday = daysToNext === 0;
  const late = daysToNext <= 0;
  const phase = late ? 'late' : phaseOf(day, len, periodLen);
  return {
    start, day, len, spread, phase, late, overdue, expectedToday, nextStart, daysToNext,
    low: Math.max(0, daysToNext - spread), high: daysToNext + spread,
  };
}

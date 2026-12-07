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
export const MAX_SPREAD = 12; // cycles très irréguliers (implant…) : on élargit la fourchette au lieu de la cacher
export const MIN_GAP = 4;      // moins de 4 jours : même saignement noté deux fois
export const MAX_GAP = 120;    // au-delà : des règles n'ont probablement pas été notées

// Écarts entre deux débuts de règles consécutifs. Tous comptent (cycles courts ou longs inclus) :
// Véga s'adapte à ton cycle réel, il ne le force pas dans une norme.
export function gapsOf(starts) {
  const gaps = [];
  for (let i = 1; i < starts.length; i++) {
    const g = diffDays(starts[i - 1], starts[i]);
    if (g >= MIN_GAP && g <= MAX_GAP) gaps.push(g);
  }
  return gaps.slice(-6);
}

// Durée moyenne des derniers cycles (au moins 2 écarts), sinon la valeur donnée à l'installation.
export function avgCycleLen(starts, fallback) {
  const gaps = gapsOf(starts);
  if (gaps.length < 2) return fallback;
  return Math.min(60, Math.max(15, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)));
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
    inPeriod: !late && day <= periodLen, periodLeft: periodLen - day,
    start, day, len, spread, phase, late, overdue, expectedToday, nextStart, daysToNext,
    low: Math.max(0, daysToNext - spread), high: daysToNext + spread,
  };
}

// Côté partenaire : règles en cours ? (calculé depuis le début partagé, reste juste d'un jour à l'autre)
export function periodFrom(today, start, periodLen) {
  const day = diffDays(start, today) + 1;
  const inPeriod = day >= 1 && day <= periodLen;
  return { day, inPeriod, left: inPeriod ? periodLen - day : 0, justEnded: day === periodLen + 1 };
}
// Phase du jour pour le partenaire (null si le cycle partagé est dépassé : on ne devine pas).
export function phaseFrom(today, start, len, periodLen) {
  const day = diffDays(start, today) + 1;
  if (day < 1 || day > len) return null;
  return { day, phase: phaseOf(day, len, periodLen), startsFertile: day === fertileRange(len)[0] };
}

// Import d'historique : lit des dates JJ/MM/AAAA, JJ/MM/AA, JJ/MM (année déduite : la plus récente
// qui ne soit pas dans le futur) ou AAAA-MM-JJ, séparées par des espaces, virgules ou retours à la ligne.
export function parseDates(text, today) {
  const dates = [], bad = [];
  const ty = Number(today.slice(0, 4));
  for (const tok of String(text).split(/[\s,;]+/).filter(Boolean)) {
    let m, y, mo, d;
    if ((m = tok.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = tok.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/))) {
      d = +m[1]; mo = +m[2];
      if (m[3]) y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
      else { y = ty; if (`${y}-${pad(mo)}-${pad(d)}` > today) y -= 1; }
    } else { bad.push(tok); continue; }
    const s = `${y}-${pad(mo)}-${pad(d)}`;
    if (!isDateStr(s) || s > today || diffDays(s, today) > 365 * 5) bad.push(tok); else dates.push(s);
  }
  return { dates: [...new Set(dates)].sort(), bad };
}

// Tendance météo : pour chacun des `days` prochains jours, regarde ce que tu as choisi les jours
// équivalents (même nombre de jours après le début des règles, ±1) lors des cycles PRÉCÉDENTS.
// Une tendance n'apparaît que si elle repose sur au moins 3 jours notés répartis sur 2 cycles et si
// une même météo revient au moins 60 % du temps. Sinon : pas de prévision (jamais de fausse certitude).
export function weatherForecast(log, starts, len, today, days = 7) {
  const startOf = (d) => { let s = null; for (const x of starts) { if (x <= d) s = x; else break; } return s; };
  const cur = startOf(today);
  const entries = Object.entries(log).filter(([d]) => d <= today);
  const cycles = new Set(entries.map(([d]) => startOf(d)).filter(Boolean));
  const stats = { logged: entries.length, cycles: cycles.size };
  if (!cur) return { stats, days: [] };
  const hist = entries.map(([d, k]) => ({ s: startOf(d), off: diffDays(startOf(d), d), k })).filter((e) => e.s && e.s !== cur);
  const out = [];
  for (let i = 1; i <= days; i++) {
    const f = addDays(today, i);
    const off = diffDays(cur, f) >= len ? diffDays(addDays(cur, len), f) : diffDays(cur, f);
    const near = hist.filter((e) => Math.abs(e.off - off) <= 1);
    const n = near.length, nc = new Set(near.map((e) => e.s)).size;
    if (n < 3 || nc < 2) continue;
    const counts = {}; near.forEach((e) => { counts[e.k] = (counts[e.k] || 0) + 1; });
    const [key, c] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (c / n >= 0.6) out.push({ date: f, key, n, share: c / n });
  }
  return { stats, days: out };
}

// ---------- Calendrier ----------
// Pour chaque jour entre `from` et `to` : règles notées, règles prévues, fenêtre fertile (estimée).
// Les règles notées viennent des débuts saisis ; le reste est une estimation (jamais présentée comme sûre).
export function calendarKinds(starts, fallbackLen, periodLen, from, to) {
  const len = avgCycleLen(starts, fallbackLen);
  const kinds = new Map();
  const mark = (d, k) => { if (d >= from && d <= to) { const v = kinds.get(d) || {}; v[k] = true; kinds.set(d, v); } };
  const span = (start, n, k) => { for (let i = 0; i < n; i++) mark(addDays(start, i), k); };
  starts.forEach((s, i) => {
    const next = starts[i + 1];
    const gap = next ? diffDays(s, next) : null;
    const cl = gap && gap >= MIN_GAP && gap <= MAX_GAP ? gap : len;
    const pl = gap ? Math.min(periodLen, gap) : periodLen;
    span(s, pl, 'period');
    if (next) { const [a, b] = fertileRange(cl); span(addDays(s, a - 1), b - a + 1, 'fertile'); }
  });
  if (starts.length) {
    const last = starts[starts.length - 1];
    const [a, b] = fertileRange(len);
    span(addDays(last, a - 1), b - a + 1, 'fertile');
    for (let k = 1; k <= 14; k++) {
      const ns = addDays(last, k * len);
      if (ns > to) break;
      span(ns, periodLen, 'predPeriod');
      span(addDays(ns, a - 1), b - a + 1, 'predFertile');
    }
  }
  return kinds;
}

// Pour la vue partenaire : même calcul que todayInfo, mais à partir de la date des prochaines règles.
export function countdownFrom(today, nextStart, spread) {
  const daysToNext = diffDays(today, nextStart);
  return {
    daysToNext, late: daysToNext <= 0, expectedToday: daysToNext === 0, overdue: daysToNext < 0 ? -daysToNext : 0,
    low: Math.max(0, daysToNext - spread), high: daysToNext + spread,
  };
}

// Jours du mois (grille commençant le lundi) : renvoie [{date, inMonth}] par semaines complètes.
export function monthGrid(year, month0) {
  const first = new Date(year, month0, 1);
  const lead = (first.getDay() + 6) % 7;
  const start = new Date(year, month0, 1 - lead);
  const cells = [];
  const total = Math.ceil((lead + new Date(year, month0 + 1, 0).getDate()) / 7) * 7;
  for (let i = 0; i < total; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({ date: toStr(d), inMonth: d.getMonth() === month0 });
  }
  return cells;
}

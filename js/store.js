// Stockage local : une copie sur le téléphone (localStorage). Si tu te connectes, la même copie est
// sauvegardée en ligne (cloud.js), protégée par ton compte Google.
import { isDateStr } from './cycle.js';

const KEY = 'vega.v1';
const CARD_KEY = 'vega.card';
export const CONTRACEPTIONS = ['none', 'pill', 'implant', 'patch', 'ring', 'injection', 'other'];
export const HORMONAL = ['pill', 'implant', 'patch', 'ring', 'injection'];
export const SYMPTOMS = [
  ['migraine', 'Migraine'], ['headache', 'Mal de tête'], ['cramps', 'Crampes'], ['fatigue', 'Fatigue'],
  ['bloating', 'Ballonnements'], ['nausea', 'Nausées'], ['back', 'Mal de dos'], ['breasts', 'Seins sensibles'],
  ['moodswing', 'Sautes d’humeur'], ['sleep', 'Mauvais sommeil'],
];
export const MOODS = [['calm', 'Calme'], ['happy', 'Joyeuse'], ['sensitive', 'Sensible'], ['irritable', 'Irritable'], ['anxious', 'Anxieuse'], ['sad', 'Triste']];
export const FLOWS = [[0, 'Aucun'], [1, 'Léger'], [2, 'Moyen'], [3, 'Abondant']];
const SYM_KEYS = SYMPTOMS.map(([k]) => k);
const MOOD_KEYS = MOODS.map(([k]) => k);
const WEATHER_KEYS = ['sun', 'fog', 'cloud', 'wind', 'rain', 'storm', 'libido'];

export const defaults = () => ({
  v: 1, role: 'owner', onboarded: false, cycleLen: 28, periodLen: 5, contraception: 'none', periods: [], days: {},
  weather: { date: '', key: '' }, weatherLog: {}, share: { countdown: true, weather: true, phase: false, words: '', gesture: '' }, updatedAt: 0,
});

const num = (v, min, max, dflt) => (Number.isInteger(v) && v >= min && v <= max ? v : dflt);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

export function cleanDay(d) {
  if (!d || typeof d !== 'object') return null;
  const flow = num(d.flow, 0, 3, 0);
  const symptoms = Array.isArray(d.symptoms) ? [...new Set(d.symptoms.filter((s) => SYM_KEYS.includes(s)))] : [];
  const mood = MOOD_KEYS.includes(d.mood) ? d.mood : '';
  const note = str(d.note, 500);
  return flow || symptoms.length || mood || note ? { flow, symptoms, mood, note } : null;
}

export function sanitize(d) {
  const base = defaults();
  if (!d || typeof d !== 'object') return base;
  const periods = Array.isArray(d.periods) ? [...new Set(d.periods.filter(isDateStr))].sort() : [];
  const days = {};
  if (d.days && typeof d.days === 'object') {
    for (const [k, v] of Object.entries(d.days)) { if (isDateStr(k)) { const c = cleanDay(v); if (c) days[k] = c; } }
  }
  const w = d.weather && typeof d.weather === 'object' ? d.weather : {};
  const weatherLog = {};
  if (d.weatherLog && typeof d.weatherLog === 'object') {
    for (const [k, v] of Object.entries(d.weatherLog)) { if (isDateStr(k) && WEATHER_KEYS.includes(v)) weatherLog[k] = v; }
  }
  if (isDateStr(w.date) && WEATHER_KEYS.includes(w.key) && !weatherLog[w.date]) weatherLog[w.date] = w.key;
  const sh = d.share && typeof d.share === 'object' ? d.share : {};
  return {
    v: 1,
    role: d.role === 'partner' ? 'partner' : 'owner',
    onboarded: d.onboarded === true && (periods.length > 0 || d.role === 'partner'),
    cycleLen: num(d.cycleLen, 21, 45, base.cycleLen),
    periodLen: num(d.periodLen, 2, 10, base.periodLen),
    contraception: CONTRACEPTIONS.includes(d.contraception) ? d.contraception : base.contraception,
    periods, days,
    weather: { date: isDateStr(w.date) ? w.date : '', key: WEATHER_KEYS.includes(w.key) ? w.key : '' },
    weatherLog,
    share: { countdown: sh.countdown !== false, weather: sh.weather !== false, phase: sh.phase === true, words: str(sh.words, 200), gesture: str(sh.gesture, 100) },
    updatedAt: Number.isFinite(d.updatedAt) ? d.updatedAt : 0,
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaults();
  } catch { return defaults(); }
}

// stamp = true : marque la copie comme « modifiée maintenant » (sert à choisir la plus récente en cas de synchro).
export function save(state, stamp = true) {
  if (stamp) state.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function clear() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(CARD_KEY); } catch { /* rien à faire */ }
}

// Dernière carte reçue (vue partenaire hors ligne)
export function loadCard() { try { return JSON.parse(localStorage.getItem(CARD_KEY)) || null; } catch { return null; } }
export function saveCard(c) { try { localStorage.setItem(CARD_KEY, JSON.stringify(c)); } catch { /* rien */ } }

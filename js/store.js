// Stockage local : tout reste sur le téléphone (localStorage), rien n'est envoyé nulle part.
import { isDateStr } from './cycle.js';

const KEY = 'vega.v1';
export const CONTRACEPTIONS = ['none', 'pill', 'implant', 'patch', 'ring', 'injection', 'other'];
export const HORMONAL = ['pill', 'implant', 'patch', 'ring', 'injection'];

export const defaults = () => ({ v: 1, onboarded: false, cycleLen: 28, periodLen: 5, contraception: 'none', periods: [] });

const num = (v, min, max, dflt) => (Number.isInteger(v) && v >= min && v <= max ? v : dflt);

function sanitize(d) {
  const base = defaults();
  if (!d || typeof d !== 'object') return base;
  const periods = Array.isArray(d.periods) ? [...new Set(d.periods.filter(isDateStr))].sort() : [];
  return {
    v: 1,
    onboarded: d.onboarded === true && periods.length > 0,
    cycleLen: num(d.cycleLen, 21, 45, base.cycleLen),
    periodLen: num(d.periodLen, 2, 10, base.periodLen),
    contraception: CONTRACEPTIONS.includes(d.contraception) ? d.contraception : base.contraception,
    periods,
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaults();
  } catch { return defaults(); }
}

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function clear() {
  try { localStorage.removeItem(KEY); } catch { /* rien à faire */ }
}

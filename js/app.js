// Véga, étape 1 : premier lancement + écran « Aujourd'hui ». Tout est local.
import { ic, logo } from './icons.js';
import * as cy from './cycle.js';
import { load, save, clear, HORMONAL } from './store.js';

const $app = document.getElementById('app');
const COL = { coral: '#B83A55', teal: '#1F7A74', lav: '#A99BD6', fol: '#E4DCD3', ink: '#1D2B53', muted: '#4A5578' };
const TABS = [['today', 'Aujourd’hui'], ['cal', 'Calendrier'], ['duo', 'Duo'], ['sett', 'Réglages']];
const CONTRA = [['none', 'Aucune'], ['pill', 'Pilule'], ['implant', 'Implant'], ['patch', 'Patch'],
  ['ring', 'Anneau'], ['injection', 'Injection'], ['other', 'Autre ou je ne sais pas']];
const CONTRA_NAME = Object.fromEntries(CONTRA.map(([k, v]) => [k, v]));

const todayStr = () => cy.toStr(new Date());
const fmt = (s, opts) => new Intl.DateTimeFormat('fr-FR', opts).format(cy.parse(s));
const plural = (n, one, many) => (n > 1 ? many : one);

let state = load();
let ui = {
  screen: state.onboarded ? 'main' : 'welcome',
  tab: 'today',
  sheet: false,
  draft: { start: '', cycleLen: 28, periodLen: 5, contraception: 'none' },
  toast: '',
};

/* ---------- briques ---------- */
const btnFill = (label, act, extra = '') =>
  `<button type="button" class="btn-fill" data-act="${act}" ${extra}>${label}</button>`;
const btnLine = (label, act, extra = '') =>
  `<button type="button" class="btn-line" data-act="${act}" ${extra}>${label}</button>`;

function tabbar(active) {
  return `<nav class="tabbar" aria-label="Navigation principale">${TABS.map(([k, t]) =>
    `<button type="button" class="tab${k === active ? ' on' : ''}" data-act="tab" data-tab="${k}"${k === active ? ' aria-current="page"' : ''}>${ic(k, 22)}${t}</button>`).join('')}</nav>`;
}

function topbar(back, step) {
  const bar = step ? `<div class="progress" role="img" aria-label="Étape ${step} sur 2">${[1, 2].map((i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div><span class="muted small">${step}/2</span>` : '';
  return `<div class="topbar">${back ? `<button type="button" class="icon-btn" data-act="back" aria-label="Retour">${ic('chevl', 24)}</button>` : ''}${bar}</div>`;
}

/* ---------- premier lancement ---------- */
function viewWelcome() {
  const line = (icon, text) => `<div class="feat"><span class="feat-ic">${ic(icon, 22)}</span><span>${text}</span></div>`;
  return `<main class="screen" id="main"><div class="content center-col">
    <div class="hero">${logo(116, COL.ink, COL.coral, 'Logo véga')}<span class="wordmark">véga</span>
      <h1 class="title" tabindex="-1" data-focus>Ton cycle, compris à deux.</h1></div>
    <div class="feats">${line('phone', 'Tout reste sur ton téléphone. Pas de compte.')}${line('eye', 'Tu choisis ce que Samuel voit, et seulement ça.')}${line('range', 'Des fourchettes honnêtes, pas de fausse précision.')}</div>
    ${btnFill('Commencer', 'start')}
    <p class="center muted small">Gratuit · sans pub</p></div></main>`;
}

function stepper(field, value, unit, min, max) {
  const btn = (d, name, icon, dis) => `<button type="button" class="step-btn" data-act="step" data-field="${field}" data-delta="${d}" aria-label="${name}"${dis ? ' disabled' : ''}>${ic(icon, 20)}</button>`;
  return `<div class="stepper">${btn(-1, 'Diminuer', 'minus', value <= min)}<span class="step-val" aria-live="polite">${value} ${unit}</span>${btn(1, 'Augmenter', 'plus', value >= max)}</div>`;
}

function viewDates() {
  const d = ui.draft, t = todayStr();
  return `<main class="screen" id="main"><div class="content">
    ${topbar(true, 1)}<h1 class="title" tabindex="-1" data-focus>Tes dates</h1>
    <p class="muted">Trois infos suffisent. Tu pourras tout modifier ensuite.</p>
    <div class="card"><label class="label" for="start">Début de tes dernières règles</label>
      <div class="field">${ic('cal', 20)}<input id="start" type="date" value="${d.start}" min="${cy.addDays(t, -180)}" max="${t}" aria-describedby="start-help"></div>
      <p class="muted small" id="start-help">Le premier jour où tu as saigné.</p></div>
    <div class="card"><div class="label">Durée habituelle de ton cycle</div>${stepper('cycleLen', d.cycleLen, 'jours', 21, 45)}
      <p class="muted small">Pas sûre ? Garde 28 : Véga s’ajuste avec tes vrais cycles.</p></div>
    <div class="card"><div class="label">Durée de tes règles</div>${stepper('periodLen', d.periodLen, 'jours', 2, 10)}</div>
    <div class="grow"></div>${btnFill('Continuer', 'to-contra', cy.isDateStr(d.start) && d.start <= t && d.start >= cy.addDays(t, -180) ? '' : 'disabled id="next-dates"')}
  </div></main>`;
}

function viewContra() {
  const rows = CONTRA.map(([k, name]) => {
    const on = ui.draft.contraception === k;
    return `<button type="button" class="radio-row${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-act="pick-contra" data-k="${k}">${name}<span class="radio-mark">${on ? ic('check', 15, '#fff') : ''}</span></button>`;
  }).join('');
  return `<main class="screen" id="main"><div class="content">
    ${topbar(true, 2)}<h1 class="title" tabindex="-1" data-focus>Ta contraception</h1>
    <p class="muted">Elle change ce que Véga calcule et affiche.</p>
    <div class="radios" role="radiogroup" aria-label="Contraception">${rows}</div>
    <div class="note">${ic('info', 20)}<span>Avec une contraception hormonale (pilule, implant, patch, anneau, injection), Véga masque les phases naturelles et la fenêtre fertile.</span></div>
    <div class="grow"></div>${btnFill('Terminer', 'finish')}
  </div></main>`;
}

/* ---------- Aujourd'hui ---------- */
function dotColor(d, info, hormonal) {
  if (d <= state.periodLen) return COL.coral;
  if (hormonal) return COL.fol;
  if (d > info.len) return COL.lav;
  if (cy.isFertile(d, info.len)) return COL.teal;
  return d < cy.fertileRange(info.len)[0] ? COL.fol : COL.lav;
}

function ring(info, hormonal) {
  const N = Math.max(info.len, info.day);
  const cur = Math.min(info.day, N);
  let dots = '';
  for (let i = 0; i < N; i++) {
    const d = i + 1, a = (-90 + (i * 360) / N) * Math.PI / 180;
    const x = 130 + 108 * Math.cos(a), y = 130 + 108 * Math.sin(a);
    if (d === cur) {
      const s = (v) => v.toFixed(1), q = 2.42, r = 11;
      dots += `<circle cx="${s(x)}" cy="${s(y)}" r="17" fill="${COL.ink}"/><path d="M${s(x)} ${s(y - r)}Q${s(x + q)} ${s(y - q)} ${s(x + r)} ${s(y)}Q${s(x + q)} ${s(y + q)} ${s(x)} ${s(y + r)}Q${s(x - q)} ${s(y + q)} ${s(x - r)} ${s(y)}Q${s(x - q)} ${s(y - q)} ${s(x)} ${s(y - r)}Z" fill="#fff"/>`;
    } else {
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${dotColor(d, info, hormonal)}"/>`;
    }
  }
  let center, label;
  if (info.late) {
    if (info.expectedToday) {
      center = `<text x="130" y="100" font-size="14">Règles</text><text x="130" y="140" font-size="30" font-weight="600">attendues</text><text x="130" y="172" font-size="30" font-weight="600">aujourd’hui</text>`;
      label = 'Règles attendues aujourd’hui.';
    } else {
      center = `<text x="130" y="92" font-size="14">Attendues il y a</text><text x="130" y="160" font-size="76" font-weight="600">${info.overdue}</text><text x="130" y="186" font-size="15">${plural(info.overdue, 'jour', 'jours')}</text>`;
      label = `Règles attendues il y a ${info.overdue} jours.`;
    }
  } else {
    const n = info.daysToNext;
    const range = info.low === 0 ? `d’ici ${info.high} jours` : `entre ${info.low} et ${info.high}`;
    center = `<text x="130" y="92" font-size="14">Règles dans</text><text x="130" y="160" font-size="76" font-weight="600">~${n}</text><text x="130" y="184" font-size="15">${plural(n, 'jour', 'jours')}</text><text x="130" y="207" font-size="13" fill="${COL.muted}">${range}</text>`;
    label = `Règles dans environ ${n} jours, ${info.low === 0 ? 'd’ici ' + info.high : 'entre ' + info.low + ' et ' + info.high} jours.`;
  }
  return `<svg class="ring" width="280" height="280" viewBox="0 0 260 260" role="img" aria-label="Jour ${info.day}. ${label}">${dots}<g text-anchor="middle" font-family="Outfit,sans-serif" fill="${COL.ink}">${center}</g></svg>`;
}

function legend(items) {
  return `<div class="legend">${items.map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;
}

function viewToday() {
  const t = todayStr();
  const hormonal = HORMONAL.includes(state.contraception);
  const info = cy.todayInfo(t, state.periods, state.cycleLen, state.periodLen);
  const head = `<header class="apphead"><span class="brand">${logo(28)}véga</span><span class="muted small">${fmt(t, { weekday: 'short', day: 'numeric', month: 'short' })}</span></header>`;
  if (!info) {
    return `<main class="screen" id="main"><div class="content">${head}<h1 class="title" tabindex="-1" data-focus>Aujourd’hui</h1>
      <div class="card"><p>Note le début de tes dernières règles pour commencer.</p></div><div class="grow"></div>${btnFill('Noter mes règles', 'open-log')}</div>${tabbar('today')}</main>`;
  }
  const title = info.late ? `Jour ${info.day} · règles attendues`
    : hormonal ? `Jour ${info.day} du cycle` : `Jour ${info.day} · ${cy.PHASE_LABEL[info.phase]}`;
  const leg = hormonal ? legend([['Règles (estimées)', COL.coral], ['Autres jours', COL.fol]])
    : legend([['Règles', COL.coral], ['Folliculaire', COL.fol], ['Fertile (estimé)', COL.teal], ['Lutéale', COL.lav]]);
  const hint = hormonal
    ? `Sous contraception hormonale, les phases naturelles et la fenêtre fertile ne sont pas affichées.`
    : `Estimation d’après un cycle de ${info.len} jours. Plus tu notes de cycles, plus la fourchette se resserre.`;
  const tag = hormonal ? `<div class="tag">Contraception : ${CONTRA_NAME[state.contraception].toLowerCase()}</div>` : '';
  return `<main class="screen" id="main"><div class="content">${head}${tag}${ring(info, hormonal)}
    <h1 class="today-title" tabindex="-1" data-focus>${title}</h1>${leg}
    <p class="center muted small hint">${hint}</p><div class="grow"></div>${btnFill(`${ic('flux', 18, '#fff')}Noter mes règles`, 'open-log')}</div>${tabbar('today')}</main>`;
}

/* ---------- autres onglets (arrivent aux étapes suivantes) ---------- */
function viewSoon(tab) {
  const m = { cal: ['Calendrier', 'Étape 2', 'le mois avec tes règles et leur estimation, plus ta journée à noter.'],
    duo: ['Duo', 'Étape 4', 'ta météo du jour et la carte que reçoit Samuel.'] }[tab];
  return `<main class="screen" id="main"><div class="content"><h1 class="title" tabindex="-1" data-focus>${m[0]}</h1>
    <div class="card"><div class="label">Arrive à l’${m[1].toLowerCase()}</div><p class="muted">Ici : ${m[2]}</p></div></div>${tabbar(tab)}</main>`;
}

function viewSettings() {
  const row = (a, b) => `<div class="row"><span>${a}</span><span class="muted">${b}</span></div>`;
  return `<main class="screen" id="main"><div class="content"><h1 class="title" tabindex="-1" data-focus>Réglages</h1>
    <div class="group"><div class="gtitle">Mon cycle</div><div class="card flush">
      ${row('Contraception', CONTRA_NAME[state.contraception])}${row('Durée du cycle', state.cycleLen + ' jours')}${row('Durée des règles', state.periodLen + ' jours')}</div>
      <p class="muted small">Modifiable à l’étape 5.</p></div>
    <div class="group"><div class="gtitle">Mes données</div><div class="card flush">
      <div class="row"><span class="with-ic">${ic('phone', 20)}Stockées sur ce téléphone uniquement</span></div>
      <div class="row"><button type="button" class="danger" data-act="wipe">${ic('trash', 20, COL.coral)}Effacer toutes mes données</button></div></div></div>
    <div class="group"><div class="gtitle">À propos</div><div class="card flush">${row('Véga', 'étape 1 · version test')}</div></div>
  </div>${tabbar('sett')}</main>`;
}

function sheet() {
  const t = todayStr();
  return `<div class="overlay" data-act="close-log-bg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t">
    <h2 id="sheet-t" class="sheet-title">Quand ont-elles commencé ?</h2>
    <div class="field">${ic('cal', 20)}<input id="log-date" type="date" value="${t}" min="${cy.addDays(t, -180)}" max="${t}" aria-label="Premier jour des règles"></div>
    ${btnFill('Enregistrer', 'save-log')}${btnLine('Annuler', 'close-log')}</div></div>`;
}

/* ---------- rendu ---------- */
function view() {
  switch (ui.screen) {
    case 'welcome': return viewWelcome();
    case 'dates': return viewDates();
    case 'contra': return viewContra();
    default:
      if (ui.tab === 'today') return viewToday();
      if (ui.tab === 'sett') return viewSettings();
      return viewSoon(ui.tab);
  }
}

function render({ focus = true } = {}) {
  $app.innerHTML = view() + (ui.sheet ? sheet() : '') + (ui.toast ? `<div class="toast" role="status">${ui.toast}</div>` : '');
  if (ui.sheet) $app.querySelector('#log-date')?.focus();
  else if (focus) $app.querySelector('[data-focus]')?.focus({ preventScroll: true });
}

function toast(msg) {
  ui.toast = msg; render({ focus: false });
  setTimeout(() => { ui.toast = ''; render({ focus: false }); }, 3500);
}

/* ---------- actions ---------- */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const validStart = (v) => { const t = todayStr(); return cy.isDateStr(v) && v <= t && v >= cy.addDays(t, -180); };

const actions = {
  start() { ui.screen = 'dates'; render(); },
  back() { ui.screen = ui.screen === 'contra' ? 'dates' : 'welcome'; render(); },
  'to-contra'() { if (validStart(ui.draft.start)) { ui.screen = 'contra'; render(); } },
  step(el) {
    const f = el.dataset.field, d = Number(el.dataset.delta);
    ui.draft[f] = f === 'cycleLen' ? clamp(ui.draft[f] + d, 21, 45) : clamp(ui.draft[f] + d, 2, 10);
    render({ focus: false });
    $app.querySelector(`[data-field="${f}"][data-delta="${d}"]`)?.focus();
  },
  'pick-contra'(el) { ui.draft.contraception = el.dataset.k; render({ focus: false }); $app.querySelector(`[data-k="${el.dataset.k}"]`)?.focus(); },
  finish() {
    state = { ...state, onboarded: true, cycleLen: ui.draft.cycleLen, periodLen: ui.draft.periodLen,
      contraception: ui.draft.contraception, periods: [ui.draft.start] };
    const ok = save(state);
    ui.screen = 'main'; ui.tab = 'today'; render();
    if (!ok) toast('Impossible d’enregistrer sur ce téléphone (stockage bloqué).');
  },
  tab(el) { ui.tab = el.dataset.tab; render(); },
  'open-log'() { ui.sheet = true; render(); },
  'close-log'() { ui.sheet = false; render({ focus: false }); },
  'save-log'() {
    const v = $app.querySelector('#log-date')?.value;
    if (!validStart(v)) { toast('Choisis une date valide, pas dans le futur.'); ui.sheet = true; render({ focus: false }); return; }
    state = { ...state, periods: [...new Set([...state.periods, v])].sort() };
    const ok = save(state);
    ui.sheet = false; render({ focus: false });
    if (!ok) toast('Impossible d’enregistrer sur ce téléphone (stockage bloqué).');
  },
  wipe() {
    if (!window.confirm('Effacer toutes tes données Véga sur ce téléphone ? Cette action est définitive.')) return;
    clear(); state = load();
    ui = { screen: 'welcome', tab: 'today', sheet: false, draft: { start: '', cycleLen: 28, periodLen: 5, contraception: 'none' }, toast: '' };
    render();
  },
};

$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.dataset.act === 'close-log-bg') { if (e.target === el) actions['close-log'](); return; }
  actions[el.dataset.act]?.(el);
});

$app.addEventListener('input', (e) => {
  if (e.target.id !== 'start') return;
  ui.draft.start = e.target.value;
  const next = $app.querySelector('[data-act="to-contra"]');
  if (next) next.disabled = !validStart(ui.draft.start);
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.sheet) actions['close-log'](); });

render({ focus: false });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}

// Véga : appli de suivi de cycle à deux. Les données restent sur le téléphone ; connectée à Google, elles sont
// aussi sauvegardées en ligne. Le partenaire ne voit que la « carte » choisie par la personne qui suit son cycle.
import { ic, logo } from './icons.js';
import * as cy from './cycle.js';
import * as store from './store.js';
import * as cloud from './cloud.js';
import { VERSION } from './version.js';
import { WEATHER, WEATHER_BY_KEY, tipOf, knowOf, PHASE_TEXT, PHASE_THEORY } from './weather.js';

const { HORMONAL, SYMPTOMS, MOODS, FLOWS } = store;
const $app = document.getElementById('app');
const COL = { coral: '#B83A55', teal: '#1F7A74', lav: '#A99BD6', fol: '#E4DCD3', ink: '#1D2B53', muted: '#4A5578' };
const CONTRA = [['none', 'Aucune'], ['pill', 'Pilule'], ['implant', 'Implant'], ['patch', 'Patch'],
  ['ring', 'Anneau'], ['injection', 'Injection'], ['other', 'Autre ou je ne sais pas']];
const CONTRA_NAME = Object.fromEntries(CONTRA);
const SYM_NAME = Object.fromEntries(SYMPTOMS);
const MOOD_NAME = Object.fromEntries(MOODS);
const DOW = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const todayStr = () => cy.toStr(new Date());
const fmt = (s, opts) => new Intl.DateTimeFormat('fr-FR', opts).format(cy.parse(s));
const plural = (n, one, many) => (n > 1 ? many : one);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const validStart = (v) => { const t = todayStr(); return cy.isDateStr(v) && v <= t && v >= cy.addDays(t, -180); };

let state = store.load();
const freshDraft = () => ({ start: '', cycleLen: 28, periodLen: 5, contraception: 'none' });
let ui = {
  screen: state.onboarded ? 'main' : 'welcome', tab: 'today', sheet: null, draft: freshDraft(), toast: '',
  user: null, sync: '', cal: (() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; })(),
  links: [], invite: '', card: store.loadCard(), cardState: '', busy: false,
};
const isPartner = () => state.role === 'partner';

/* ---------- briques ---------- */
const btnFill = (label, act, extra = '') => `<button type="button" class="btn-fill" data-act="${act}" ${extra}>${label}</button>`;
const btnLine = (label, act, extra = '') => `<button type="button" class="btn-line" data-act="${act}" ${extra}>${label}</button>`;
const switchRow = (label, on, k, sub = '') => `<button type="button" class="switch-row" role="switch" aria-checked="${on}" data-act="toggle-share" data-k="${k}"><span><span class="sw-l">${label}</span>${sub ? `<span class="sw-s">${sub}</span>` : ''}</span><span class="sw${on ? ' on' : ''}"><i></i></span></button>`;

function tabbar(active) {
  const tabs = isPartner() ? [['today', 'Elle'], ['sett', 'Réglages']] : [['today', 'Aujourd’hui'], ['cal', 'Calendrier'], ['duo', 'Duo'], ['sett', 'Réglages']];
  const icon = (k) => (k === 'today' && isPartner() ? 'heart' : k);
  return `<nav class="tabbar no-print" aria-label="Navigation principale" style="grid-template-columns:repeat(${tabs.length},minmax(0,1fr))">${tabs.map(([k, t]) =>
    `<button type="button" class="tab${k === active ? ' on' : ''}" data-act="tab" data-tab="${k}"${k === active ? ' aria-current="page"' : ''}>${ic(icon(k), 22)}${t}</button>`).join('')}</nav>`;
}

function topbar(back, step, total = 2) {
  const bar = step ? `<div class="progress" role="img" aria-label="Étape ${step} sur ${total}">${Array.from({ length: total }, (_, i) => `<span class="${i + 1 <= step ? 'on' : ''}"></span>`).join('')}</div><span class="muted small">${step}/${total}</span>` : '';
  return `<div class="topbar no-print">${back ? `<button type="button" class="icon-btn" data-act="back" aria-label="Retour">${ic('chevl', 24)}</button>` : ''}${bar}</div>`;
}

const firstName = () => {
  const m = ui.user?.user_metadata || {};
  return (m.given_name || (m.full_name || m.name || '').split(' ')[0] || '').slice(0, 30) || 'Elle';
};

/* ---------- premier lancement ---------- */
function viewWelcome() {
  const line = (icon, text) => `<div class="feat"><span class="feat-ic">${ic(icon, 22)}</span><span>${text}</span></div>`;
  return `<main class="screen" id="main"><div class="content center-col">
    <div class="hero">${logo(104, COL.ink, COL.coral, 'Logo véga')}<span class="wordmark">véga</span>
      <h1 class="title" tabindex="-1" data-focus>Ton cycle, compris à deux.</h1></div>
    <div class="feats">${line('lock', 'Tes données sont à toi : sauvegardées avec ton compte Google, lues par personne d’autre.')}${line('eye', 'Tu choisis ce que ton partenaire voit, et seulement ça.')}${line('range', 'Des fourchettes honnêtes, pas de fausse précision.')}</div>
    <div class="stack">${btnFill('Commencer', 'start')}${btnLine('Retrouver mes données (Google)', 'login-restore')}
    <button type="button" class="link-btn" data-act="partner-start">Je suis partenaire : j’ai un code</button></div>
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
    <div class="grow"></div>${btnFill('Continuer', 'to-contra', validStart(d.start) ? '' : 'disabled')}
  </div></main>`;
}

function radioRows(current, act) {
  return `<div class="radios" role="radiogroup" aria-label="Contraception">${CONTRA.map(([k, name]) => {
    const on = current === k;
    return `<button type="button" class="radio-row${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-act="${act}" data-k="${k}">${name}<span class="radio-mark">${on ? ic('check', 15, '#fff') : ''}</span></button>`;
  }).join('')}</div>`;
}

function viewContra() {
  return `<main class="screen" id="main"><div class="content">
    ${topbar(true, 2)}<h1 class="title" tabindex="-1" data-focus>Ta contraception</h1>
    <p class="muted">Elle change ce que Véga calcule et affiche.</p>${radioRows(ui.draft.contraception, 'pick-contra')}
    <div class="note">${ic('info', 20)}<span>Avec une contraception hormonale (pilule, implant, patch, anneau, injection), l’ovulation est en principe bloquée. Véga affiche quand même les phases, comme repère théorique pour tes émotions.</span></div>
    <div class="grow"></div>${btnFill('Terminer', 'finish')}
  </div></main>`;
}

function viewPartnerJoin() {
  const body = ui.user
    ? `<div class="card"><label class="label" for="code">Code d’invitation</label><div class="field"><input id="code" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="12" placeholder="Ex. 3F9A2C7B1D" aria-describedby="code-help"></div>
       <p class="muted small" id="code-help">Elle le génère dans Véga, onglet Duo. Valable 24 h, une seule fois.</p></div><div class="grow"></div>${btnFill('Rejoindre', 'redeem', ui.busy ? 'disabled' : '')}`
    : `<div class="card"><p>Connecte-toi avec Google pour recevoir la carte qu’elle choisit de partager avec toi.</p><p class="muted small">Elle verra seulement que tu es lié, pas ton compte.</p></div><div class="grow"></div>${btnFill(`${ic('google', 20, '#fff')}Continuer avec Google`, 'login-partner')}`;
  return `<main class="screen" id="main"><div class="content">${topbar(true, 0)}<h1 class="title" tabindex="-1" data-focus>Rejoindre en partenaire</h1>
    <p class="muted">Tu verras où elle en est, sans qu’elle ait à te l’expliquer.</p>${body}</div></main>`;
}

/* ---------- Aujourd'hui (elle) ---------- */
function dotColor(d, info) {
  if (d <= state.periodLen) return COL.coral;
  if (d > info.len) return COL.lav;
  if (cy.isFertile(d, info.len)) return COL.teal;
  return d < cy.fertileRange(info.len)[0] ? COL.fol : COL.lav;
}

function ring(info) {
  const N = Math.max(info.len, info.day);
  const cur = Math.min(info.day, N);
  let dots = '';
  for (let i = 0; i < N; i++) {
    const d = i + 1, a = (-90 + (i * 360) / N) * Math.PI / 180;
    const x = 130 + 108 * Math.cos(a), y = 130 + 108 * Math.sin(a);
    if (d === cur) {
      const s = (v) => v.toFixed(1), q = 2.42, r = 11;
      dots += `<circle cx="${s(x)}" cy="${s(y)}" r="17" fill="${COL.ink}"/><path d="M${s(x)} ${s(y - r)}Q${s(x + q)} ${s(y - q)} ${s(x + r)} ${s(y)}Q${s(x + q)} ${s(y + q)} ${s(x)} ${s(y + r)}Q${s(x - q)} ${s(y + q)} ${s(x - r)} ${s(y)}Q${s(x - q)} ${s(y - q)} ${s(x)} ${s(y - r)}Z" fill="#fff"/>`;
    } else dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${dotColor(d, info)}"/>`;
  }
  let center, label;
  if (info.inPeriod) {
    if (info.periodLeft > 0) {
      center = `<text x="130" y="92" font-size="14">Règles en cours, fin dans</text><text x="130" y="160" font-size="76" font-weight="600">~${info.periodLeft}</text><text x="130" y="184" font-size="15">${plural(info.periodLeft, 'jour', 'jours')}</text>`;
      label = `Règles en cours, fin dans environ ${info.periodLeft} jours.`;
    } else {
      center = `<text x="130" y="100" font-size="14">Règles en cours</text><text x="130" y="140" font-size="30" font-weight="600">dernier</text><text x="130" y="172" font-size="30" font-weight="600">jour prévu</text>`;
      label = 'Règles en cours, dernier jour prévu.';
    }
  } else if (info.late) {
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

const legend = (items) => `<div class="legend">${items.map(([t, c]) => `<span><i style="background:${c}${c === '#fff' ? `;border:2px dashed ${COL.coral}` : ''}"></i>${t}</span>`).join('')}</div>`;

function viewToday() {
  const t = todayStr();
  const hormonal = HORMONAL.includes(state.contraception);
  const info = cy.todayInfo(t, state.periods, state.cycleLen, state.periodLen);
  const head = `<header class="apphead"><span class="brand">${logo(28)}véga</span><span class="head-r"><span class="muted small">${fmt(t, { weekday: 'short', day: 'numeric', month: 'short' })}</span><button type="button" class="icon-btn" data-act="open-help" aria-label="Comprendre cet écran">${ic('help', 22)}</button></span></header>`;
  const btns = `${btnFill(`${ic('flux', 18, '#fff')}Noter mes règles`, 'open-period')}${btnLine('Noter ma journée', 'open-day', `data-date="${t}"`)}`;
  if (!info) return `<main class="screen" id="main"><div class="content">${head}<h1 class="title" tabindex="-1" data-focus>Aujourd’hui</h1><div class="card"><p>Note le début de tes dernières règles pour commencer.</p></div><div class="grow"></div>${btns}</div>${tabbar('today')}</main>`;
  const fertLabel = hormonal ? 'Fertile (théorique)' : 'Fertile (estimé)';
  const title = info.late ? `Jour ${info.day} · règles attendues` : `Jour ${info.day} · ${cy.PHASE_LABEL[info.phase]}`;
  const leg = legend([['Règles', COL.coral], ['Folliculaire', COL.fol], [fertLabel, COL.teal], ['Lutéale', COL.lav]]);
  const irr = info.spread >= 6 ? 'Tes cycles sont très irréguliers : la fourchette est large, c’est normal. Véga s’adapte à ce que tu notes. ' : '';
  const next = irr + (info.inPeriod ? `Prochaines règles dans ~${info.daysToNext} jours (entre ${info.low} et ${info.high}). ` : '');
  const hint = next + (hormonal ? 'Avec ton implant, ces phases sont théoriques : l’ovulation est en principe bloquée. C’est un repère pour tes émotions.'
    : `Estimation d’après un cycle de ${info.len} jours. Plus tu notes de cycles, plus la fourchette se resserre.`);
  const tag = hormonal ? `<div class="tag">Contraception : ${CONTRA_NAME[state.contraception].toLowerCase()} · phases théoriques</div>` : '';
  const w = state.weather.date === t && state.weather.key ? WEATHER_BY_KEY[state.weather.key] : null;
  const fc = cy.weatherForecast(state.weatherLog, state.periods, info.len, t);
  const trend = fc.days.length
    ? `<div class="card"><div class="label">Tendance des 7 prochains jours</div><div class="trend">${fc.days.map((x) => `<div class="tr"><span style="color:${WEATHER_BY_KEY[x.key].color}">${ic(x.key, 26)}</span><b>${fmt(x.date, { weekday: 'short', day: 'numeric' })}</b><span>${WEATHER_BY_KEY[x.key].label}</span></div>`).join('')}</div><p class="muted small">D’après tes cycles précédents : une tendance, pas une certitude.</p></div>`
    : `<div class="card"><div class="label">Tendance des 7 prochains jours</div><p class="muted small">Pas encore assez de données : ${fc.stats.logged} ${plural(fc.stats.logged, 'météo notée', 'météos notées')} sur ${fc.stats.cycles} ${plural(fc.stats.cycles, 'cycle', 'cycles')}. Il en faut environ 3 cycles. Choisis ta météo chaque jour dans Duo, Véga apprend.</p></div>`;
  const wline = w ? `<div class="tag">${ic(w.key, 16)} Météo du jour : ${w.label}</div>` : '';
  return `<main class="screen" id="main"><div class="content">${head}${tag}${ring(info)}
    <h1 class="today-title" tabindex="-1" data-focus>${title}</h1>${wline}${leg}
    <p class="center muted small hint">${hint}</p>${trend}<div class="grow"></div>${btns}</div>${tabbar('today')}</main>`;
}

/* ---------- Calendrier + santé ---------- */
function viewCal() {
  const { y, m } = ui.cal, t = todayStr();
  const hormonal = HORMONAL.includes(state.contraception);
  const cells = cy.monthGrid(y, m);
  const kinds = cy.calendarKinds(state.periods, state.cycleLen, state.periodLen, cells[0].date, cells[cells.length - 1].date);
  const label = fmt(`${y}-${String(m + 1).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' });
  const grid = cells.map(({ date, inMonth }) => {
    const k = kinds.get(date) || {}, e = state.days[date];
    const cls = ['cell', inMonth ? '' : 'out', date === t ? 'today' : '', k.period ? 'period' : '', !k.period && k.predPeriod ? 'pred' : '',
      !k.period && k.fertile ? 'fert' : '', !k.period && !k.predPeriod && k.predFertile ? 'pfert' : ''].filter(Boolean).join(' ');
    const dot = e && (e.symptoms.length || e.mood || e.note) ? `<i class="dot${e.symptoms.includes('migraine') ? ' mig' : ''}"></i>` : '';
    const d = Number(date.slice(8));
    const desc = [fmt(date, { day: 'numeric', month: 'long' }), k.period ? 'règles' : k.predPeriod ? 'règles prévues' : '', k.fertile || k.predFertile ? (hormonal ? 'fenêtre fertile théorique' : 'fenêtre fertile estimée') : '', e ? 'journée notée' : ''].filter(Boolean).join(', ');
    return `<button type="button" class="${cls}" data-act="open-day" data-date="${date}" aria-label="${desc}">${d}${dot}</button>`;
  }).join('');
  const prefix = `${y}-${String(m + 1).padStart(2, '0')}-`;
  const month = Object.entries(state.days).filter(([d]) => d.startsWith(prefix));
  const count = (key) => month.filter(([, e]) => e.symptoms.includes(key)).length;
  const stat = (n, one, many) => `<div class="stat"><b>${n}</b><span>${plural(n, one, many)}</span></div>`;
  const leg = legend([['Règles', COL.coral], ['Prévues', '#fff'], ['Fertile (' + (hormonal ? 'théorique' : 'estimé') + ')', COL.teal], ['Journée notée', COL.ink]]);
  return `<main class="screen" id="main"><div class="content">
    <div class="cal-head"><button type="button" class="icon-btn" data-act="cal-prev" aria-label="Mois précédent">${ic('chevl', 22)}</button>
      <h1 class="cal-title" tabindex="-1" data-focus>${label}</h1><button type="button" class="icon-btn" data-act="cal-next" aria-label="Mois suivant">${ic('chev', 22)}</button></div>
    <div class="cal-grid" role="grid">${DOW.map((d) => `<span class="dow" aria-hidden="true">${d}</span>`).join('')}${grid}</div>${leg}
    <div class="card"><div class="label">Santé du mois</div>
      <div class="stats">${stat(count('migraine'), 'jour de migraine', 'jours de migraine')}${stat(count('headache'), 'jour de mal de tête', 'jours de mal de tête')}${stat(count('moodswing'), 'jour de sautes d’humeur', 'jours de sautes d’humeur')}</div>
      <p class="muted small">${month.length ? `${month.length} ${plural(month.length, 'journée notée', 'journées notées')} ce mois-ci.` : 'Touche un jour pour noter ta journée.'}</p></div>
  </div>${tabbar('cal')}</main>`;
}

/* ---------- Duo : météo + carte + lien (elle) ---------- */
function buildCard() {
  const t = todayStr();
  const info = cy.todayInfo(t, state.periods, state.cycleLen, state.periodLen);
  const sh = state.share;
  return {
    v: 1, name: firstName(), date: t,
    weather: sh.weather && state.weather.date === t && state.weather.key ? { key: state.weather.key, date: t } : null,
    countdown: sh.countdown && info ? { nextStart: info.nextStart, spread: info.spread, start: info.start, periodLen: state.periodLen } : null,
    phase: sh.phase && info && !info.late ? { start: info.start, len: info.len, periodLen: state.periodLen, theory: HORMONAL.includes(state.contraception) } : null,
    words: sh.words, gesture: sh.gesture,
  };
}

// Ce que voit le partenaire (même rendu pour l'aperçu de la propriétaire)
function cardView(card, today) {
  if (!card) return `<div class="card"><p class="muted">Pas encore de carte partagée.</p></div>`;
  const parts = [];
  const w = card.weather && card.weather.date === today ? WEATHER_BY_KEY[card.weather.key] : null;
  if (w) parts.push(`<div class="card wcard"><span class="wbig" style="color:${w.color}">${ic(w.key, 46)}</span><div><div class="label">${w.label}</div><p>${esc(tipOf(w, today))}</p></div></div>`);
  else if (card.weather !== undefined) parts.push(`<div class="card"><p class="muted">Pas de météo partagée aujourd’hui.</p></div>`);
  const cdn = card.countdown;
  const per = cdn && cy.isDateStr(cdn.start) && Number.isInteger(cdn.periodLen) ? cy.periodFrom(today, cdn.start, cdn.periodLen) : null;
  const ph = card.phase && cy.isDateStr(card.phase.start) && Number.isInteger(card.phase.len) && Number.isInteger(card.phase.periodLen) ? cy.phaseFrom(today, card.phase.start, card.phase.len, card.phase.periodLen) : null;
  const news = per && per.day === 1 ? 'Ses règles ont commencé aujourd’hui.' : per && per.day === 2 ? 'Ses règles ont commencé hier.'
    : per && per.justEnded ? 'Ses règles sont normalement finies.' : ph && ph.startsFertile ? 'Elle entre dans la période d’ovulation.' : '';
  if (news) parts.unshift(`<div class="note news">${ic('info', 20)}<span><b>${news}</b></span></div>`);
  if (cdn) {
    const c = cy.countdownFrom(today, cdn.nextStart, cdn.spread);
    let big, sub, lab = 'Ses règles dans';
    if (per && per.inPeriod) {
      lab = 'Ses règles'; big = 'En cours';
      sub = `Jour ${per.day} · ${per.left === 0 ? 'fin prévue aujourd’hui' : `fin dans ~${per.left} ${plural(per.left, 'jour', 'jours')}`}.`;
    } else if (c.late) { big = c.expectedToday ? 'Attendues<br>aujourd’hui' : `Depuis<br>${c.overdue} ${plural(c.overdue, 'jour', 'jours')}`; sub = c.expectedToday ? 'Elles peuvent arriver d’un moment à l’autre.' : 'Un retard de quelques jours est courant.'; }
    else { big = `~${c.daysToNext}<small> ${plural(c.daysToNext, 'jour', 'jours')}</small>`; sub = c.low === 0 ? `Plutôt d’ici ${c.high} jours.` : `Entre ${c.low} et ${c.high} jours.`; }
    parts.push(`<div class="card cd"><span class="cd-star">${logo(46, COL.ink, COL.coral)}</span><div><div class="label">${lab}</div><div class="cd-big${per && per.inPeriod ? ' sm' : ''}">${big}</div><p class="muted small">${sub}</p></div></div>`);
  }
  if (ph) parts.push(`<div class="card"><div class="label">Où elle en est</div><p>${PHASE_TEXT[ph.phase]}</p>${card.phase.theory ? `<p class="muted small">${PHASE_THEORY}</p>` : ''}</div>`);
  if (card.words) parts.push(`<div class="card"><div class="label">Ce qui l’aide</div><p>${esc(card.words)}</p></div>`);
  if (card.gesture) parts.push(`<div class="card"><div class="label">Un geste qui lui ferait du bien</div><p>${esc(card.gesture)}</p></div>`);
  parts.push(`<div class="note">${ic('info', 20)}<span><b>À savoir.</b> ${knowOf(today)}</span></div>`);
  return parts.join('');
}

function viewDuo() {
  const t = todayStr(), sh = state.share;
  const day = state.days[t];
  const suggest = day && day.symptoms.includes('migraine') && !(state.weather.date === t && state.weather.key === 'storm')
    ? `<div class="note ask">${ic('info', 20)}<span>Tu as noté une migraine aujourd’hui. Mettre « Migraine » comme météo ?</span><button type="button" class="mini" data-act="weather" data-k="storm">Oui</button></div>` : '';
  const tiles = WEATHER.map((w) => {
    const on = state.weather.date === t && state.weather.key === w.key;
    return `<button type="button" class="wtile${on ? ' on' : ''}" aria-pressed="${on}" data-act="weather" data-k="${w.key}"><span style="color:${w.color}">${ic(w.key, 30)}</span>${w.label}</button>`;
  }).join('');
  const mine = ui.links.filter((l) => l.owner_id === ui.user?.id);
  let link;
  if (!ui.user) link = `<p class="muted">Pour qu’il ou elle voie ta carte, connecte-toi d’abord avec Google.</p>${btnLine(`${ic('google', 20)}Se connecter avec Google`, 'login')}`;
  else if (mine.length) link = `<p>${ic('link', 18)} Lien actif avec ${mine.length} ${plural(mine.length, 'personne', 'personnes')}.</p><p class="muted small">Tu peux couper le lien à tout moment : plus rien n’est visible aussitôt.</p>${btnLine('Couper le lien', 'unlink-all')}`;
  else link = ui.invite
    ? `<p class="muted">Donne ce code à ton partenaire. Il l’entre dans Véga, « Je suis partenaire ».</p><div class="code" aria-live="polite">${ui.invite}</div><p class="muted small">Valable 24 h, une seule utilisation.</p>${btnLine('Nouveau code', 'invite')}`
    : `<p class="muted">Aucun lien pour l’instant.</p>${btnLine('Inviter mon partenaire', 'invite', ui.busy ? 'disabled' : '')}`;
  return `<main class="screen" id="main"><div class="content"><h1 class="title" tabindex="-1" data-focus>Duo</h1>
    <div class="card"><div class="label">Ma météo du jour</div><p class="muted small">C’est toi qui choisis. Jamais déduite.</p>${suggest}<div class="wgrid">${tiles}</div></div>
    <div class="card"><div class="label">Ce qu’il ou elle voit</div><p class="muted small">Jamais ton journal, tes notes, ni tes dates de fertilité.</p>
      ${switchRow('Compte à rebours', sh.countdown, 'countdown', '« Règles dans ~8 jours »')}${switchRow('Ma météo', sh.weather, 'weather', 'Seulement le jour où tu la choisis')}${switchRow('Ma phase du cycle', sh.phase, 'phase', 'Un texte doux, jamais de dates de fertilité')}
      <label class="label" for="words">Ce qui m’aide (mes mots)</label><textarea id="words" rows="2" maxlength="200" placeholder="Ex. Un thé, du calme, pas de questions.">${esc(sh.words)}</textarea>
      <label class="label" for="gesture">Un geste qui me ferait du bien</label><div class="field"><input id="gesture" type="text" maxlength="100" value="${esc(sh.gesture)}" placeholder="Ex. Un massage du dos"></div></div>
    <div class="card"><div class="label">Aperçu de sa vue</div>${cardView(buildCard(), t)}</div>
    <div class="card"><div class="label">Lien</div>${link}</div></div>${tabbar('duo')}</main>`;
}

/* ---------- Vue partenaire ---------- */
function viewPartner() {
  const t = todayStr();
  const name = ui.card?.name || 'Elle';
  const stale = ui.cardState === 'offline' ? `<p class="muted small center">Hors ligne : dernière carte reçue.</p>` : '';
  const body = ui.card ? cardView(ui.card, t) : `<div class="card"><p class="muted">${ui.cardState === 'loading' ? 'Chargement…' : 'Rien à voir pour l’instant : elle n’a encore rien partagé.'}</p></div>`;
  return `<main class="screen" id="main"><div class="content"><header class="apphead"><span class="brand">${logo(28)}véga</span>
    <button type="button" class="icon-btn" data-act="refresh" aria-label="Actualiser">${ic('refresh', 22)}</button></header>
    <h1 class="title" tabindex="-1" data-focus>Chez ${esc(name)}</h1>${stale}${body}</div>${tabbar('today')}</main>`;
}

/* ---------- Réglages ---------- */
function accountCard() {
  if (!ui.user) return `<div class="card"><div class="label">Compte</div><p class="muted">Pas connecté : tes données restent sur ce téléphone seulement.</p>${btnFill(`${ic('google', 20, '#fff')}Se connecter avec Google`, 'login')}</div>`;
  return `<div class="card"><div class="label">Compte</div><p>${esc(ui.user.email || 'Connecté')}</p><p class="muted small" data-sync>${esc(ui.sync || 'Connecté')}</p>${btnLine('Se déconnecter', 'logout')}</div>`;
}

function viewSettings() {
  const row = (a, b, act, extra = '') => `<button type="button" class="row rowbtn" data-act="${act}" ${extra}><span>${a}</span><span class="muted">${b}${ic('chev', 18)}</span></button>`;
  if (isPartner()) {
    return `<main class="screen" id="main"><div class="content"><h1 class="title" tabindex="-1" data-focus>Réglages</h1>${accountCard()}
      <div class="card flush"><div class="row"><button type="button" class="danger" data-act="leave">${ic('link', 20, COL.coral)}Quitter le lien avec elle</button></div></div></div>${tabbar('sett')}</main>`;
  }
  return `<main class="screen" id="main"><div class="content"><h1 class="title" tabindex="-1" data-focus>Réglages</h1>${accountCard()}
    <div class="group"><div class="gtitle">Mon cycle</div><div class="card flush">
      ${row('Contraception', CONTRA_NAME[state.contraception], 'edit', 'data-field="contraception"')}${row('Durée du cycle', state.cycleLen + ' jours', 'edit', 'data-field="cycleLen"')}${row('Durée des règles', state.periodLen + ' jours', 'edit', 'data-field="periodLen"')}</div></div>
    <div class="group"><div class="gtitle">Mes données</div><div class="card flush">
      ${row('Importer mon historique', '', 'open-import')}
      ${row(`${ic('print', 20)} Exporter mon journal (PDF)`, '', 'export')}
      <div class="row"><button type="button" class="danger" data-act="wipe">${ic('trash', 20, COL.coral)}Effacer toutes mes données</button></div></div></div>
    <div class="group"><div class="gtitle">À propos</div><div class="card flush"><div class="row"><span>Véga</span><span class="muted">version ${VERSION}</span></div></div></div></div>${tabbar('sett')}</main>`;
}

/* ---------- Export imprimable ---------- */
function viewExport() {
  const starts = state.periods, len = cy.avgCycleLen(starts, state.cycleLen);
  const gaps = cy.gapsOf(starts);
  const entries = Object.entries(state.days).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const f = (s) => fmt(s, { day: 'numeric', month: 'long', year: 'numeric' });
  const rows = entries.map(([d, e]) => `<tr><td>${f(d)}</td><td>${FLOWS[e.flow][1]}</td><td>${esc(e.symptoms.map((s) => SYM_NAME[s]).join(', '))}</td><td>${e.mood ? MOOD_NAME[e.mood] : ''}</td><td>${esc(e.note)}</td></tr>`).join('');
  return `<main class="screen print-page" id="main"><div class="content">${topbar(true, 0)}
    <h1 class="title" tabindex="-1" data-focus>Mon journal Véga</h1><p class="muted small">Exporté le ${f(todayStr())}. Estimations non médicales.</p>
    <div class="card"><div class="label">Cycles</div><p>Début des règles : ${starts.length ? starts.map(f).join(' · ') : 'aucun noté'}.</p>
      <p>Cycle moyen : ${len} jours${gaps.length ? ` (sur ${gaps.length} ${plural(gaps.length, 'cycle', 'cycles')} notés : ${gaps.join(', ')} j)` : ' (valeur déclarée)'}. Contraception : ${CONTRA_NAME[state.contraception]}.</p></div>
    <div class="card"><div class="label">Journées notées</div>${rows ? `<table class="tbl"><thead><tr><th>Date</th><th>Flux</th><th>Symptômes</th><th>Humeur</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="muted">Aucune journée notée.</p>'}</div>
    <div class="grow"></div>${btnFill(`${ic('print', 18, '#fff')}Imprimer ou enregistrer en PDF`, 'print')}</div></main>`;
}

/* ---------- feuilles ---------- */
function sheetHtml() {
  const s = ui.sheet; if (!s) return '';
  const t = todayStr();
  let inner = '';
  if (s.type === 'period') {
    inner = `<h2 id="sheet-t" class="sheet-title">Quand ont-elles commencé ?</h2><div class="field">${ic('cal', 20)}<input id="log-date" type="date" value="${t}" min="${cy.addDays(t, -180)}" max="${t}" aria-label="Premier jour des règles"></div>${btnFill('Enregistrer', 'save-period')}${btnLine('Annuler', 'close-sheet')}`;
  } else if (s.type === 'day') {
    const d = s.draft;
    const chips = (list, sel, act, multi) => `<div class="chips">${list.map(([k, n]) => { const on = multi ? sel.includes(k) : sel === k; return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-act="${act}" data-k="${k}">${n}</button>`; }).join('')}</div>`;
    const isStart = state.periods.includes(s.date);
    inner = `<h2 id="sheet-t" class="sheet-title">${fmt(s.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <div class="label">Flux</div><div class="seg" role="radiogroup" aria-label="Flux">${FLOWS.map(([k, n]) => `<button type="button" role="radio" aria-checked="${d.flow === k}" class="${d.flow === k ? 'on' : ''}" data-act="d-flow" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="label">Symptômes</div>${chips(SYMPTOMS, d.symptoms, 'd-sym', true)}
      <div class="label">Humeur</div>${chips(MOODS, d.mood, 'd-mood', false)}
      <label class="label" for="day-note">Note (reste privée)</label><textarea id="day-note" rows="2" maxlength="500">${esc(d.note)}</textarea>
      ${isStart ? `<p class="muted small">${ic('flux', 14)} Premier jour de tes règles.</p>` : `<button type="button" class="switch-row" role="switch" aria-checked="${!!d.firstDay}" data-act="d-first"><span class="sw-l">C’est le premier jour de mes règles</span><span class="sw${d.firstDay ? ' on' : ''}"><i></i></span></button>`}
      ${btnFill('Enregistrer', 'save-day')}${btnLine('Annuler', 'close-sheet')}`;
  } else if (s.type === 'import') {
    inner = `<h2 id="sheet-t" class="sheet-title">Importer mon historique</h2>
      <p class="muted small">Colle les dates de premier jour de tes règles, une par ligne : 21/02, 07/03/2026… Les dates déjà notées sont ignorées.</p>
      <textarea id="imp-text" rows="8" aria-label="Dates à importer" placeholder="21/02&#10;07/03&#10;05/04"></textarea>
      ${btnFill('Importer', 'do-import')}${btnLine('Annuler', 'close-sheet')}`;
  } else if (s.type === 'help') {
    const hormonal = HORMONAL.includes(state.contraception);
    const row = (c, t, d) => `<div class="help-row"><i style="background:${c}"></i><div><b>${t}</b><span>${d}</span></div></div>`;
    inner = `<h2 id="sheet-t" class="sheet-title">Comment lire cet écran</h2>
      <div class="help-row"><b class="tilde">~</b><div><b>Environ</b><span>Une date de règles ne se prévoit jamais au jour près. « ~27 jours, entre 25 et 29 » veut dire : probablement dans 27 jours, mais entre 25 et 29.</span></div></div>
      <div class="help-row">${ic('today', 22)}<div><b>Le rond</b><span>Ton cycle, un point par jour. L’étoile, c’est aujourd’hui.</span></div></div>
      ${row(COL.coral, 'Règles', 'Du premier jour jusqu’à la fin des saignements.')}
      ${row(COL.fol, 'Folliculaire', 'Après les règles : le corps se prépare à ovuler, l’énergie remonte souvent.')}
      ${row(COL.teal, hormonal ? 'Fertile (théorique)' : 'Fertile (estimé)', hormonal ? 'Autour de l’ovulation. Avec ton implant, elle est en principe bloquée : c’est un repère, pas une réalité.' : 'Les jours autour de l’ovulation, où une grossesse est possible. Estimation, pas une certitude.')}
      ${row(COL.lav, 'Lutéale', 'Après l’ovulation jusqu’aux règles : fatigue et émotions parfois plus vives.')}
      ${btnFill('Compris', 'close-sheet')}`;
  } else if (s.type === 'edit') {
    if (s.field === 'contraception') inner = `<h2 id="sheet-t" class="sheet-title">Contraception</h2>${radioRows(s.value, 'edit-contra')}${btnFill('Enregistrer', 'save-edit')}${btnLine('Annuler', 'close-sheet')}`;
    else inner = `<h2 id="sheet-t" class="sheet-title">${s.field === 'cycleLen' ? 'Durée du cycle' : 'Durée des règles'}</h2>${stepper(s.field, s.value, 'jours', s.field === 'cycleLen' ? 21 : 2, s.field === 'cycleLen' ? 45 : 10)}${btnFill('Enregistrer', 'save-edit')}${btnLine('Annuler', 'close-sheet')}`;
  }
  return `<div class="overlay no-print" data-act="close-bg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t">${inner}</div></div>`;
}

/* ---------- rendu ---------- */
function view() {
  switch (ui.screen) {
    case 'welcome': return viewWelcome();
    case 'dates': return viewDates();
    case 'contra': return viewContra();
    case 'pjoin': return viewPartnerJoin();
    case 'export': return viewExport();
    default:
      if (ui.tab === 'sett') return viewSettings();
      if (isPartner()) return viewPartner();
      if (ui.tab === 'cal') return viewCal();
      if (ui.tab === 'duo') return viewDuo();
      return viewToday();
  }
}

function render({ focus = true } = {}) {
  $app.innerHTML = view() + sheetHtml() + (ui.toast ? `<div class="toast no-print" role="status">${esc(ui.toast)}</div>` : '');
  if (ui.sheet?.type === 'period') $app.querySelector('#log-date')?.focus();
  else if (ui.sheet) $app.querySelector('.sheet button')?.focus({ preventScroll: true });
  else if (focus) $app.querySelector('[data-focus]')?.focus({ preventScroll: true });
}

let toastTimer;
function toast(msg) {
  ui.toast = msg; render({ focus: false });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast = ''; render({ focus: false }); }, 3500);
}

function setSync(text) {
  ui.sync = text;
  const el = $app.querySelector('[data-sync]'); if (el) el.textContent = text;
}

/* ---------- synchro ---------- */
let pushTimer;
function persist() {
  const ok = store.save(state);
  if (!ok) toast('Impossible d’enregistrer sur ce téléphone (stockage bloqué).');
  schedulePush();
}
function schedulePush() {
  if (!ui.user || isPartner() || !state.onboarded) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushAll, 1200);
}
async function pushAll() {
  if (!ui.user || isPartner() || !state.onboarded) return;
  setSync('Sauvegarde…');
  const [a, b] = await Promise.all([cloud.pushData(ui.user.id, state), cloud.pushCard(ui.user.id, buildCard())]);
  setSync(a.ok && b.ok ? 'Sauvegardé en ligne' : 'Hors ligne : sera sauvegardé plus tard');
}

async function loadLinks() {
  const r = await cloud.myLinks();
  if (r.ok) ui.links = r.rows;
}

async function loadPartnerCard() {
  if (!ui.user) return;
  ui.cardState = 'loading';
  const r = await cloud.pullCards();
  if (r.ok) {
    const row = r.rows.find((x) => x.owner_id !== ui.user.id);
    if (row) { ui.card = row.card; store.saveCard(row.card); }
    ui.cardState = 'ok';
  } else ui.cardState = 'offline';
}

async function afterLogin() {
  const uid = ui.user.id;
  setSync('Synchronisation…');
  const [rd, rl] = await Promise.all([cloud.pullData(uid), cloud.myLinks()]);
  if (rl.ok) ui.links = rl.rows;
  const asPartner = rl.ok && rl.rows.some((l) => l.partner_id === uid);
  const intent = sessionStorage.getItem('vega.intent');
  sessionStorage.removeItem('vega.intent');
  if (rd.ok && rd.row?.data && !isPartner()) {
    const remote = store.sanitize(rd.row.data);
    if (remote.updatedAt > state.updatedAt) { state = remote; store.save(state, false); }
    else if (state.onboarded) await pushAll();
  } else if (rd.ok && state.onboarded && !isPartner()) await pushAll();
  else if (rd.ok && !state.onboarded && asPartner) { state = store.sanitize({ ...state, role: 'partner', onboarded: true }); store.save(state, false); }
  if (state.onboarded) {
    ui.screen = 'main';
    if (isPartner()) await loadPartnerCard();
  } else if (intent === 'partner') ui.screen = 'pjoin';
  else if (intent === 'restore') ui.toast = 'Aucune sauvegarde trouvée pour ce compte : tu peux commencer.';
  if (state.onboarded && !isPartner()) setSync('Sauvegardé en ligne');
  render();
}

/* ---------- actions ---------- */
function setWeather(key) {
  state.weather = { date: todayStr(), key };
  state.weatherLog = { ...state.weatherLog, [todayStr()]: key };
  persist(); render({ focus: false });
}

const actions = {
  start() { ui.screen = 'dates'; render(); },
  'partner-start'() { ui.screen = 'pjoin'; render(); },
  back() { ui.screen = ui.screen === 'contra' ? 'dates' : ui.screen === 'export' ? 'main' : 'welcome'; render(); },
  'to-contra'() { if (validStart(ui.draft.start)) { ui.screen = 'contra'; render(); } },
  step(el) {
    const f = el.dataset.field, d = Number(el.dataset.delta);
    const [lo, hi] = f === 'cycleLen' ? [21, 45] : [2, 10];
    if (ui.sheet?.type === 'edit') ui.sheet.value = clamp(ui.sheet.value + d, lo, hi); else ui.draft[f] = clamp(ui.draft[f] + d, lo, hi);
    render({ focus: false });
    $app.querySelector(`[data-field="${f}"][data-delta="${d}"]`)?.focus();
  },
  'pick-contra'(el) { ui.draft.contraception = el.dataset.k; render({ focus: false }); $app.querySelector(`[data-k="${el.dataset.k}"]`)?.focus(); },
  'edit-contra'(el) { ui.sheet.value = el.dataset.k; render({ focus: false }); $app.querySelector(`.sheet [data-k="${el.dataset.k}"]`)?.focus(); },
  finish() {
    state = { ...state, onboarded: true, role: 'owner', cycleLen: ui.draft.cycleLen, periodLen: ui.draft.periodLen, contraception: ui.draft.contraception, periods: [ui.draft.start] };
    ui.screen = 'main'; ui.tab = 'today'; persist(); render();
    if (ui.user) pushAll();
  },
  tab(el) { ui.tab = el.dataset.tab; render(); if (ui.tab === 'duo' && ui.user) loadLinks().then(() => ui.tab === 'duo' && render({ focus: false })); if (ui.tab === 'today' && isPartner()) refresh(); },
  'cal-prev'() { const c = ui.cal; ui.cal = c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }; render(); },
  'cal-next'() { const c = ui.cal; ui.cal = c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }; render(); },
  'open-import'() { ui.sheet = { type: 'import' }; render(); },
  'do-import'() {
    const { dates, bad } = cy.parseDates($app.querySelector('#imp-text')?.value || '', todayStr());
    if (!dates.length) { toast(bad.length ? 'Aucune date reconnue. Exemple : 21/02' : 'Colle d’abord tes dates.'); return; }
    const before = new Set(state.periods);
    const fresh = dates.filter((d) => !before.has(d));
    state.periods = [...new Set([...state.periods, ...dates])].sort();
    ui.sheet = null; persist(); render({ focus: false });
    toast(`${fresh.length} ${plural(fresh.length, 'date ajoutée', 'dates ajoutées')}${dates.length - fresh.length ? `, ${dates.length - fresh.length} déjà là` : ''}${bad.length ? `, ${bad.length} non reconnue${bad.length > 1 ? 's' : ''}` : ''}.`);
  },
  'open-help'() { ui.sheet = { type: 'help' }; render(); },
  'open-period'() { ui.sheet = { type: 'period' }; render(); },
  'open-day'(el) {
    const date = el.dataset.date;
    if (date > todayStr()) { toast('Ce jour n’est pas encore arrivé.'); return; }
    const e = state.days[date] || { flow: 0, symptoms: [], mood: '', note: '' };
    ui.sheet = { type: 'day', date, draft: { flow: e.flow, symptoms: [...e.symptoms], mood: e.mood, note: e.note, firstDay: false } };
    render();
  },
  'close-sheet'() { ui.sheet = null; render({ focus: false }); },
  'close-bg'(el, e) { if (e.target === el) actions['close-sheet'](); },
  'save-period'() {
    const v = $app.querySelector('#log-date')?.value;
    if (!validStart(v)) { toast('Choisis une date valide, pas dans le futur.'); return; }
    state.periods = [...new Set([...state.periods, v])].sort();
    ui.sheet = null; persist(); render({ focus: false });
  },
  'd-flow'(el) { ui.sheet.draft.flow = Number(el.dataset.k); render({ focus: false }); $app.querySelector(`[data-act="d-flow"][data-k="${el.dataset.k}"]`)?.focus(); },
  'd-sym'(el) {
    const d = ui.sheet.draft, k = el.dataset.k;
    d.symptoms = d.symptoms.includes(k) ? d.symptoms.filter((x) => x !== k) : [...d.symptoms, k];
    render({ focus: false }); $app.querySelector(`[data-act="d-sym"][data-k="${k}"]`)?.focus();
  },
  'd-mood'(el) { const d = ui.sheet.draft; d.mood = d.mood === el.dataset.k ? '' : el.dataset.k; render({ focus: false }); $app.querySelector(`[data-act="d-mood"][data-k="${el.dataset.k}"]`)?.focus(); },
  'd-first'() { ui.sheet.draft.firstDay = !ui.sheet.draft.firstDay; render({ focus: false }); $app.querySelector('[data-act="d-first"]')?.focus(); },
  'save-day'() {
    const { date, draft } = ui.sheet;
    const clean = store.cleanDay(draft);
    const days = { ...state.days };
    if (clean) days[date] = clean; else delete days[date];
    state.days = days;
    if (draft.firstDay && !state.periods.includes(date)) state.periods = [...state.periods, date].sort();
    ui.sheet = null; persist(); render({ focus: false });
  },
  edit(el) {
    const field = el.dataset.field;
    ui.sheet = { type: 'edit', field, value: state[field] }; render();
  },
  'save-edit'() {
    const { field, value } = ui.sheet;
    state[field] = value; ui.sheet = null; persist(); render({ focus: false });
  },
  weather(el) { setWeather(el.dataset.k); },
  'toggle-share'(el) {
    const k = el.dataset.k; state.share[k] = !state.share[k];
    persist(); render({ focus: false }); $app.querySelector(`[data-act="toggle-share"][data-k="${k}"]`)?.focus();
  },
  async login() { sessionStorage.setItem('vega.intent', 'login'); const r = await cloud.signIn(); if (!r.ok) toast('Connexion impossible pour l’instant (es-tu en ligne ?).'); },
  async 'login-restore'() { sessionStorage.setItem('vega.intent', 'restore'); const r = await cloud.signIn(); if (!r.ok) toast('Connexion impossible pour l’instant (es-tu en ligne ?).'); },
  async 'login-partner'() { sessionStorage.setItem('vega.intent', 'partner'); const r = await cloud.signIn(); if (!r.ok) toast('Connexion impossible pour l’instant (es-tu en ligne ?).'); },
  async logout() { clearTimeout(pushTimer); await cloud.signOut(); ui.user = null; ui.sync = ''; ui.links = []; ui.invite = ''; if (isPartner()) { state = store.defaults(); store.clear(); ui.screen = 'welcome'; ui.card = null; } render(); },
  async invite() {
    ui.busy = true; render({ focus: false });
    const r = await cloud.createInvite();
    ui.busy = false;
    if (r.ok) ui.invite = r.code; else toast('Impossible de créer le code. Réessaie en ligne.');
    render({ focus: false });
  },
  async redeem() {
    const code = $app.querySelector('#code')?.value.trim();
    if (!code) { toast('Entre le code reçu.'); return; }
    ui.busy = true; render({ focus: false });
    const r = await cloud.redeem(code);
    ui.busy = false;
    if (r.ok && r.joined) {
      state = store.sanitize({ ...store.defaults(), role: 'partner', onboarded: true }); store.save(state, false);
      ui.screen = 'main'; ui.tab = 'today'; await loadPartnerCard(); render();
    } else { toast(r.ok ? 'Code invalide ou expiré.' : 'Connexion impossible. Réessaie en ligne.'); render({ focus: false }); }
  },
  async 'unlink-all'() {
    if (!window.confirm('Couper le lien ? Il ou elle ne verra plus rien de ta carte.')) return;
    for (const l of ui.links.filter((x) => x.owner_id === ui.user.id)) await cloud.unlink(l.owner_id, l.partner_id);
    await loadLinks(); ui.invite = ''; render({ focus: false });
  },
  async leave() {
    if (!window.confirm('Quitter le lien ? Tu ne verras plus sa carte.')) return;
    for (const l of ui.links.filter((x) => x.partner_id === ui.user.id)) await cloud.unlink(l.owner_id, l.partner_id);
    store.clear(); state = store.defaults(); ui.card = null; ui.links = []; ui.screen = 'welcome'; render();
  },
  async refresh() { await refresh(); },
  export() { ui.screen = 'export'; render(); },
  print() { window.print(); },
  async wipe() {
    if (!window.confirm('Effacer toutes tes données Véga (sur ce téléphone et en ligne) ? Cette action est définitive.')) return;
    if (ui.user) { const r = await cloud.wipeRemote(ui.user.id); if (!r.ok) { toast('Impossible d’effacer en ligne maintenant. Réessaie connectée.'); return; } }
    store.clear(); state = store.defaults();
    ui = { ...ui, screen: 'welcome', tab: 'today', sheet: null, draft: freshDraft(), toast: '', links: [], invite: '', card: null };
    render();
  },
};

async function refresh() {
  if (!ui.user) return;
  await loadPartnerCard(); render({ focus: false });
}

$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  actions[el.dataset.act]?.(el, e);
});

$app.addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'start') { ui.draft.start = e.target.value; const n = $app.querySelector('[data-act="to-contra"]'); if (n) n.disabled = !validStart(ui.draft.start); }
  else if (id === 'day-note' && ui.sheet?.draft) ui.sheet.draft.note = e.target.value;
});

$app.addEventListener('change', (e) => {
  if (e.target.id === 'words') { state.share.words = e.target.value.slice(0, 200); persist(); }
  else if (e.target.id === 'gesture') { state.share.gesture = e.target.value.slice(0, 100); persist(); }
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.sheet) actions['close-sheet'](); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ui.user && isPartner() && ui.screen === 'main' && ui.tab === 'today') refresh(); });

async function boot() {
  render({ focus: false });
  if (!cloud.available()) return;
  const u = await cloud.getUser();
  // setTimeout : on n'appelle pas Supabase directement dans le callback d'authentification (risque de blocage).
  cloud.onAuth((user) => setTimeout(async () => {
    if (user && !ui.user) { ui.user = user; await afterLogin(); }
    else if (!user && ui.user) { ui.user = null; render({ focus: false }); }
  }, 0));
  if (u && !ui.user) { ui.user = u; await afterLogin(); }
}
boot();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}

// Range toutes les icônes et tous les logos de l'appli en fichiers SVG dans icons/ (ui/ et logo/).
// La source reste js/icons.js (l'appli garde ses icônes dans le code : plus rapide et hors ligne).
// Après avoir changé une icône : node scripts/export-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { ic, logo, ICON_NAMES } from '../js/icons.js';

const INK = '#1D2B53', CORAL = '#B83A55';
const ns = (svg) => svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', '');
const root = new URL('../icons/', import.meta.url);
mkdirSync(new URL('ui/', root), { recursive: true });
mkdirSync(new URL('logo/', root), { recursive: true });

for (const name of ICON_NAMES) writeFileSync(new URL(`ui/${name}.svg`, root), ns(ic(name, 24, INK)) + '\n');
writeFileSync(new URL('logo/vega-logo.svg', root), ns(logo(512, INK, CORAL, 'Véga')) + '\n');
writeFileSync(new URL('logo/vega-logo-blanc.svg', root), ns(logo(512, '#FFFFFF', CORAL, 'Véga')) + '\n');
writeFileSync(new URL('logo/vega-logo-mono.svg', root), ns(logo(512, INK, INK, 'Véga')) + '\n');
console.log(`${ICON_NAMES.length} icônes + 3 logos exportés dans icons/`);

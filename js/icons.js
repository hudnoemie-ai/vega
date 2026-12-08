// Icônes de la charte Véga : trait fin de 1,8, bouts ronds, jamais d'emoji.
const P = {
  today: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10H20M9 3V7M15 3V7"/>',
  duo: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  sett: '<path d="M4 8H14M18 8H20M4 16H6M10 16H20"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>',
  flux: '<path d="M12 3C15 8 18 11 18 15a6 6 0 0 1-12 0C6 11 9 8 12 3Z"/>',
  chev: '<path d="M9 6L15 12L9 18"/>',
  chevl: '<path d="M15 6L9 12L15 18"/>',
  check: '<path d="M5 12.5L10 17L19 7.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11V16M12 8V8.2"/>',
  minus: '<path d="M6 12H18"/>',
  plus: '<path d="M6 12H18M12 6V18"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0V11"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="3"/><path d="M11 18H13"/>',
  eye: '<path d="M3 12C5.5 7.5 8.7 5.5 12 5.5S18.5 7.5 21 12C18.5 16.5 15.3 18.5 12 18.5S5.5 16.5 3 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  range: '<path d="M4 12H20M4 8V16M20 8V16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3V5M12 19V21M3 12H5M19 12H21M5.6 5.6L7 7M17 17L18.4 18.4M5.6 18.4L7 17M17 7L18.4 5.6"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9.5a4.25 4.25 0 0 1 0 8.5Z"/>',
  fog: '<path d="M7 13a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 4.5a4.25 4.25 0 0 1 .5 8.5M4 17H20M7 21H17"/>',
  wind: '<path d="M3 9H13a3 3 0 1 0-3-3M3 15H17a3 3 0 1 1-3 3M3 12H9"/>',
  rain: '<path d="M7 14a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 5.5a4.25 4.25 0 0 1 .5 8.5M8 17L7 20M12 17L11 20M16 17L15 20"/>',
  storm: '<path d="M7 14a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 5.5a4.25 4.25 0 0 1 .5 8.5M12.5 12L10 17H14L11.5 22"/>',
  google: '<circle cx="12" cy="12" r="8"/><path d="M12 12H19"/>',
  refresh: '<path d="M20 11A8 8 0 0 0 5.6 6.5L4 8M4 4V8H8M4 13A8 8 0 0 0 18.4 17.5L20 16M20 20V16H16"/>',
  heart: '<path d="M12 20S4 15 4 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20Z"/>',
  print: '<path d="M7 9V4H17V9M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1H19a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H17M7 14H17V21H7Z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0L19 10.7A4 4 0 0 0 13.3 5L12 6.3M14 10a4 4 0 0 0-5.7 0L5 13.3A4 4 0 0 0 10.7 19L12 17.7"/>',
  libido: '<path d="M12 3C13 7.5 17.5 9.5 17.5 14.5a5.5 5.5 0 0 1-11 0c0-2.2 1-3.8 2.3-5 .2 1.7 1 2.7 2.2 3C10.6 9.5 10.8 6 12 3Z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 17V17.2"/>',
  trash: '<path d="M5 7H19M10 7V4H14V7M7 7L8 20H16L17 7M10 11V16M14 11V16"/>',
};

export const ICON_NAMES = Object.keys(P);

export function ic(name, size = 22, color = 'currentColor') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
}

// Logo 3a : V effilé + étoile à 4 branches.
export function logo(size, ink = '#1D2B53', accent = '#B83A55', label = '') {
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" ${aria}>` +
    `<path d="M12 18Q16 12 23 15Q44 34 51 62L49 66Q36 40 14 27Q9 23 12 18Z" fill="${ink}"/>` +
    `<path d="M88 18Q84 12 77 15Q56 34 49 62L51 66Q64 40 86 27Q91 23 88 18Z" fill="${ink}"/>` +
    `<path d="M50 57Q54.18 71.82 69 76Q54.18 80.18 50 95Q45.82 80.18 31 76Q45.82 71.82 50 57Z" fill="${accent}"/></svg>`;
}

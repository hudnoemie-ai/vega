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
  trash: '<path d="M5 7H19M10 7V4H14V7M7 7L8 20H16L17 7M10 11V16M14 11V16"/>',
};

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

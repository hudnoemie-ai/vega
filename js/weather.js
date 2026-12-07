// Les 6 météos de Noemi (choisies par elle, jamais déduites) + ce qu'elles disent à son partenaire.
export const WEATHER = [
  { key: 'sun', label: 'Ça va', color: '#B8860B', tip: 'Profitez-en : une sortie, un moment à deux, un plan simple.' },
  { key: 'fog', label: 'Dans le brouillard', color: '#6B7894', tip: 'Elle a du mal à se concentrer. Prends les petites décisions à sa place, sans en faire un sujet.' },
  { key: 'cloud', label: 'Besoin de calme', color: '#4A5578', tip: 'Laisse-lui du calme, sans le prendre pour toi. Reste dispo si elle veut parler.' },
  { key: 'wind', label: 'À fleur de peau', color: '#1F7A74', tip: 'Écoute avant de proposer des solutions. Évite les blagues sur son humeur.' },
  { key: 'rain', label: 'Journée dure', color: '#1D2B53', tip: 'Un thé, un plaid, des mots doux. Prends un truc du quotidien en charge (repas, courses).' },
  { key: 'storm', label: 'Migraine', color: '#B83A55', tip: 'Lumière douce, silence, un verre d’eau. Ne lui demande pas de décider, propose de gérer le repas.' },
];
export const WEATHER_BY_KEY = Object.fromEntries(WEATHER.map((w) => [w.key, w]));
export const KNOW = 'Évite « T’as tes règles ? » : ça n’aide jamais. Demande plutôt « Qu’est-ce qui t’aiderait ? ».';

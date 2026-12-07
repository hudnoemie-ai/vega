// Les 7 météos de Noemi (choisies par elle, jamais déduites) + ce qu'elles disent à son partenaire.
// Chaque météo a 3 conseils : celui du jour change d'un jour à l'autre, le même toute la journée.
export const WEATHER = [
  { key: 'sun', label: 'Ça va', color: '#B8860B', tips: [
    'Profitez-en : une sortie, un moment à deux, un plan simple.',
    'Bon moment pour faire à deux un truc qu’elle aime, sans pression.',
    'Un compliment sincère, ça fait toujours du bien.'] },
  { key: 'fog', label: 'Dans le brouillard', color: '#6B7894', tips: [
    'Elle a du mal à se concentrer. Prends les petites décisions à sa place, sans en faire un sujet.',
    'Phrases courtes, questions simples. Évite de lui donner trois choix à la fois.',
    'Un rappel doux (rendez-vous, courses) vaut mieux qu’une remarque.'] },
  { key: 'cloud', label: 'Besoin de calme', color: '#4A5578', tips: [
    'Laisse-lui du calme, sans le prendre pour toi. Reste dispo si elle veut parler.',
    'Être là sans rien dire peut suffire : un plaid, une série, ta présence.',
    'Demande « tu veux de la compagnie ou du calme ? » et accepte la réponse.'] },
  { key: 'wind', label: 'À fleur de peau', color: '#1F7A74', tips: [
    'Écoute avant de proposer des solutions. Évite les blagues sur son humeur.',
    'Si elle réagit fort, ça ne vient pas forcément de toi. Ne réponds pas à la pique.',
    'Demande « qu’est-ce qui t’aiderait ? » au lieu de deviner. Un sujet de fond peut attendre quelques jours si elle le demande.'] },
  { key: 'rain', label: 'Journée dure', color: '#1D2B53', tips: [
    'Un thé, un plaid, des mots doux. Prends un truc du quotidien en charge (repas, courses).',
    'Ne t’éloigne pas : elle se sentirait rejetée. Reste près d’elle, simplement.',
    'Le concret passe avant les mots : une bouillotte, un repas prêt, une corvée en moins.'] },
  { key: 'storm', label: 'Migraine', color: '#B83A55', tips: [
    'Lumière douce, silence, un verre d’eau. Ne lui demande pas de décider, propose de gérer le repas.',
    'Une migraine, c’est une vraie douleur : ne la banalise pas, laisse-la dormir.',
    'Baisse le bruit et les écrans. Apporte-lui ce qu’elle prend d’habitude, si elle le demande.'] },
  { key: 'libido', label: 'Libido allumée', color: '#B83A55', tips: [
    'Elle est d’humeur câline. Ce n’est jamais une obligation : suis son rythme, elle te dira ce qu’elle veut.',
    'Un câlin, un compliment, du temps à deux : elle décide jusqu’où. Un « non » reste un « non », sans bouder.',
    'Prends le temps de la séduction, sans rien attendre en retour. Et demande, toujours.'] },
];
export const WEATHER_BY_KEY = Object.fromEntries(WEATHER.map((w) => [w.key, w]));

// Conseil du jour : change chaque jour, stable pendant la journée (indice = numéro du jour).
export const dayIndex = (dateStr) => Math.floor(Date.UTC(...dateStr.split('-').map((v, i) => (i === 1 ? v - 1 : +v))) / 864e5);
export const tipOf = (w, dateStr) => w.tips[dayIndex(dateStr) % w.tips.length];

export const KNOWS = [
  'Évite « T’as tes règles ? » : ça n’aide jamais. Demande plutôt « Qu’est-ce qui t’aiderait ? ».',
  'Ne dis pas « c’est les hormones » : ce qu’elle ressent est réel, même quand les hormones y contribuent.',
  'Une douleur forte n’est pas normale : écoute-la, ne la banalise pas.',
  'Son désir peut varier, ce n’est jamais lié à toi, et ce n’est jamais une disponibilité.',
  'Cinq minutes par semaine pour demander « comment tu te sens, qu’est-ce qui te fait du bien ? » change beaucoup de choses.',
];
export const knowOf = (dateStr) => KNOWS[dayIndex(dateStr) % KNOWS.length];

// Phase partagée (si elle l'active) : des repères doux, jamais « fenêtre fertile » ni « disponible ».
export const PHASE_TEXT = {
  menstrual: 'Ses règles : fatigue et douleurs possibles. Chaleur, repas, corvées en moins.',
  foll: 'Avant l’ovulation : souvent un peu plus d’énergie et de bonne humeur, selon les personnes.',
  fertile: 'Autour de l’ovulation : l’énergie et l’humeur peuvent monter, le désir varie. Ce n’est jamais une disponibilité.',
  lut: 'Avant les règles : fatigue et émotions plus à vif possibles. Ça ne vient pas de toi.',
};
export const PHASE_THEORY = 'Estimation théorique : sa contraception change la donne, son humeur varie surtout d’un jour à l’autre.';

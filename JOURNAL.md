# Véga : journal du projet

## Objectif
PWA de suivi de cycle pour un couple. Elle note ses règles ; son partenaire verra plus tard une « carte » choisie par elle (météo, compte à rebours en fourchette, ses mots). Tout reste sur le téléphone, sans compte.

## État actuel : étape 1 (squelette) terminée, testée en local
- Premier lancement : Bienvenue, Tes dates, Contraception.
- Aujourd'hui : anneau, « Règles dans ~N jours / entre a et b », phase, légende, bouton « Noter mes règles » (feuille avec date).
- Onglets Calendrier (étape 2) et Duo (étape 4) : pages d'attente honnêtes. Réglages : résumé + « Effacer toutes mes données ».
- Hors ligne (service worker), installable (manifest + icônes).

## Choix techniques
- HTML/CSS/JS pur en modules, sans build. URLs relatives (fonctionne sur GitHub Pages ou Netlify).
- Stockage `localStorage` clé `vega.v1`, derrière `js/store.js` (on pourra passer à IndexedDB sans toucher le reste).
- Calculs dans `js/cycle.js` (pur, testé : `node --test tests/cycle.test.mjs`).
- Police Outfit hébergée dans le dépôt (licence OFL), aucun appel externe.

## Règles de calcul (d'après les docs du projet)
- Jour 1 = premier jour des règles. Prochaines règles = dernier début + durée moyenne.
- Ovulation = règles suivantes − 14 jours, soit jour (durée − 13). Fenêtre fertile = ovulation −5 à +1 (jours 10 à 16 pour 28 jours).
- Durée = moyenne des 6 derniers écarts plausibles (18 à 60 j, au moins 2), bornée 20 à 45 ; sinon valeur déclarée.
- Fourchette : ± 2 jours minimum ; avec 3 écarts ou plus, écart-type borné 2 à 5.
- Contraception hormonale : phases naturelles et fenêtre fertile masquées.

## Décisions mineures
- « En retard » = au-delà du jour prévu ; le jour même : « règles attendues aujourd'hui ».
- La fourchette basse ne descend jamais sous 0 (« d'ici N jours »).
- Date de règles : pas dans le futur, pas plus de 180 jours en arrière.
- Légende : « Folliculaire » ajoutée (absente de la maquette).
- Jamais « phase lutéale = irritable ».

## Bugs connus / limites
- Pas de visuel testé sur un vrai iPhone/Android (test Chromium taille téléphone seulement).
- Le sélecteur de date utilise celui du navigateur (format selon la langue du téléphone).
- Pas encore de modification des réglages (étape 5).

## Prochaine étape
Étape 2 : saisie de la journée + Calendrier (mois, règles et estimation). Avant : tester l'étape 1 sur ton téléphone (hébergement à décider avec la propriétaire).

## Plus tard
Étape 3 prédictions affinées + contraception ; étape 4 météo + carte pour Samuel ; étape 5 réglages, export PDF, synchro chiffrée de la carte.

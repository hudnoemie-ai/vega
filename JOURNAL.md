# Véga : journal du projet

## Objectif
PWA de suivi de cycle pour un couple. Elle note ses règles et sa journée ; son partenaire voit seulement une « carte » qu'elle choisit (météo du jour, compte à rebours en fourchette, ses mots). Gratuit, sans pub.

## État actuel : étapes 1 à 5 codées et testées en local (Chromium taille téléphone, Supabase simulé)
- Premier lancement : Bienvenue, Tes dates, Contraception. Option « Retrouver mes données (Google) » et « Je suis partenaire ».
- Aujourd'hui : anneau, « Règles dans ~N jours / entre a et b », phase, météo du jour, « Noter mes règles », « Noter ma journée ».
- Journée : flux, 10 symptômes (migraine, mal de tête, sautes d'humeur…), humeur, note privée, « premier jour de mes règles ».
- Calendrier : mois (règles, prévues, fenêtre fertile estimée, journées notées) + bilan santé du mois.
- Duo : 6 météos choisies par elle, partage (compte à rebours, météo, ses mots, un geste), aperçu de la vue partenaire, code d'invitation (24 h, usage unique), couper le lien.
- Vue partenaire : météo + conseil, compte à rebours en fourchette, ses mots, « À savoir ». Jamais le journal ni la fenêtre fertile.
- Réglages : compte Google, modifier contraception / durées, export imprimable (PDF via impression), effacer toutes les données (téléphone + en ligne).

## Version 3 (7 déc.)
- Règles en cours : « fin dans ~N jours » (écran Aujourd'hui + vue partenaire, calculé depuis le début partagé).
- Contraception hormonale : les phases restent affichées, marquées « théoriques » (demande de Noemi). Jamais de fenêtre fertile côté partenaire.
- Bouton « ? » : légende (~ = environ, couleurs, phases).
- 7e météo « Libido allumée » (conseil centré sur le consentement). 3 conseils par météo + 5 « À savoir », qui tournent chaque jour.
- Interrupteur « Ma phase du cycle » (coupé par défaut) : texte doux pour le partenaire. Bandeau « règles commencées / finies / ovulation » à l'ouverture.
- Pas encore : vraies notifications push (serveur + clés VAPID + activation chez lui). Cache `vega-v3`.

## Version 4 (7 déc.)
- Cycles irréguliers : tous les écarts de 4 à 120 jours comptent (plus de filtre 18–60), moyenne bornée 15–60, fourchette jusqu'à ±12 avec message « très irréguliers ». Décision de Noemi : l'appli s'adapte, elle ne trie pas les vraies/fausses règles.
- Réglages > « Importer mon historique » : colle des dates JJ/MM ou JJ/MM/AAAA (année déduite), doublons ignorés. Aucune donnée perso dans le dépôt (public).
- Cache `vega-v4`.

## Version 5 (7 déc.)
- Connexion Google OK (testée par Noemi). Ses 12 dates d'historique ont été ajoutées dans son compte en ligne (base), pas dans le dépôt.
- Historique des météos (`weatherLog`, synchronisé) + « Tendance des 7 prochains jours » : jours équivalents (même nombre de jours après le début des règles, ±1) des cycles précédents ; affichée seulement si ≥3 jours notés sur ≥2 cycles et ≥60 % identiques. Sinon message « pas assez de données ».
- Pas fait (non demandé) : partage de la tendance avec le partenaire. Cache `vega-v5`.

## Version 0.6 (8 déc.)
- CHANGELOG.md à la racine (format imposé par le tableau de bord Isara). Numérotation 0.x (PWA, pas d'APK ni d'EXE). `js/version.js` = numéro affiché dans Réglages ; `tests/version.test.mjs` vérifie qu'il égale la version du haut du CHANGELOG. À chaque nouvelle version : section en haut du CHANGELOG, mise à jour de « À venir », `VERSION`, cache du service worker, dans le même commit.
- Les versions internes v2 à v5 du journal correspondent à 0.2 à 0.5.

## Icônes et logos (8 déc.)
- Toutes les icônes (29) et les 3 logos sont rangés en fichiers SVG dans `icons/ui/` et `icons/logo/`. Source unique : `js/icons.js` ; l'appli garde ses icônes dans le code (rapide, hors ligne). Régénérer : `node scripts/export-icons.mjs`.
- L'icône « google » est un simple rond tracé, pas le vrai logo Google (marque protégée).
- Pas de nouvelle version : aucun changement visible dans l'appli.

## Choix techniques
- HTML/CSS/JS pur en modules, sans build. Hébergement : GitHub Pages (https://hudnoemie-ai.github.io/vega/), dépôt public (code seulement, aucune donnée).
- Local d'abord : `localStorage` (`vega.v1`), l'appli marche hors ligne. Si connectée : copie en ligne, dernier-écrit-gagne (`updatedAt`).
- Supabase (projet `cycle-duo` réutilisé, ancien prototype vide) : tables `vega_data`, `vega_card`, `vega_invites`, `vega_links`, RLS partout. Le partenaire lit `vega_card` seulement via un lien. Fonctions `create_vega_invite` / `redeem_vega_invite` (security definer, réservées aux connectés).
- Auth : Google OAuth via Supabase (PKCE). `supabase-js` vendorisé dans `vendor/` (pas de CDN). Clé publique `sb_publishable_…` dans `js/config.js` (publique par conception).
- Google Cloud : projet « My First Project », écran de consentement externe en mode TEST (100 testeurs max, pas de validation Google) ; le partenaire doit être ajouté comme utilisateur test.

## Règles de calcul
- Jour 1 = premier jour des règles. Prochaines règles = dernier début + durée moyenne (6 derniers écarts plausibles 18–60 j, min 2, bornée 20–45, sinon valeur déclarée).
- Ovulation = règles suivantes − 14 j (jour durée−13). Fenêtre fertile = ovulation −5 à +1 (jours 10–16 pour 28 j).
- Fourchette : ± 2 j minimum ; dès 3 écarts, écart-type borné 2–5.
- Contraception hormonale : phases naturelles et fenêtre fertile masquées.
- Partenaire : calcule le compte à rebours lui-même depuis `nextStart` + `spread` de la carte (reste juste d'un jour à l'autre).

## Décisions mineures
- « Retard » au-delà du jour prévu ; le jour même : « règles attendues aujourd'hui ».
- Pas de saisie dans le futur ; date de règles max 180 jours en arrière.
- Météo jamais déduite : une migraine notée propose seulement « Migraine » en un tap.
- Un seul partenaire prévu par code ; plusieurs possibles techniquement.
- Export PDF = fenêtre d'impression du navigateur (« Enregistrer au format PDF »).

## Bugs connus / limites
- Connexion Google réelle non testée de bout en bout (Supabase simulé en test) : à vérifier sur téléphone.
- Pas de rappel/notification (nécessiterait un serveur de push).
- Mode test Google : seules les adresses ajoutées comme testeurs peuvent se connecter.
- Un code d'invitation peut être deviné en théorie (40 bits, 24 h, usage unique) : acceptable ici, à durcir si l'appli devient publique.
- Ancien site Netlify `duo-cycle-noemi`, site vide `vega-noemi-cycle` et ancien design : à supprimer par Noemi si elle veut.

## Prochaine étape
Finir la config Google/Supabase (secret collé par Noemi, URL de redirection, testeur partenaire), puis test sur téléphone et corrections.

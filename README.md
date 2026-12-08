# Véga

Ton cycle, compris à deux. PWA locale (aucune donnée envoyée).

## Lancer en local
```
python3 -m http.server 8123
```
puis ouvrir http://localhost:8123

## Tests
```
node --test tests/*.test.mjs
```

## Icônes
`python3 scripts/make-icons.py` (Playwright + Chromium)

Voir `JOURNAL.md` pour l'état du projet. Police Outfit : licence OFL (`fonts/LICENSE-Outfit-OFL.txt`).

## Icônes
Les icônes et logos sont dans `icons/ui/` et `icons/logo/` (générés par `node scripts/export-icons.mjs` depuis `js/icons.js`).

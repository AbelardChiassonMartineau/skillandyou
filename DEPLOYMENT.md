# Checklist post-déploiement GitHub Pages

Site : `https://abelardchiassonmartineau.github.io/skillandyou/`
Branche servie : `vibe/skill-and-you-d8505c` à la racine `/`.

## 1. Codes HTTP 200

```bash
BASE=https://abelardchiassonmartineau.github.io/skillandyou
for p in "" styles.css app.js coursesData.js atelier3d.js pc-model.js preview.js serve.cjs vendor/three.module.js vendor/addons/geometries/RoundedBoxGeometry.js; do
  curl -s -o /dev/null -w "$p → HTTP %{http_code}\n" "$BASE/$p"
done
# Après ajout des PDF :
curl -s -o /dev/null -w "PDF → HTTP %{http_code}\n" "$BASE/cours/02530GR001SY.PDF"
```

Attendu : **200** pour tous. `atelier3d.js`, `pc-model.js` et `vendor/` ne sont
pas demandés par le LMS initial ; ils sont chargés à l'ouverture de l'atelier.
`preview.js` reste un module optionnel non importé par la page d'accueil.

## 2. Console / réseau (DevTools)

- **Accueil** : l'onglet Réseau ne doit charger **ni `atelier3d.js`, ni `pc-model.js`, ni `preview.js`, ni `three.module.js`**.
- **Ouverture d'un atelier** (`#/atelier-3d?scenario=diagnostic`) : `atelier3d.js`,
  `vendor/three.module.js`, `pc-model.js` et les addons sont chargés en **200**.
- **Console** : aucune erreur. Si une erreur de module apparaît, vérifier les
  chemins `./` et la **casse Linux** des fichiers.
- **Rechargement** sur `#/cours/2` et `#/atelier-3d?scenario=diagnostic` :
  le routeur hash restaure la vue correctement.

## 3. Taille du dépôt

```bash
du -sh . && git count-objects -vH
```

Rester **sous 1 Go** (limite GitHub Pages). Si les PDF sont lourds, renseigner
`config.driveBase` dans `coursesData.js` pour héberger les PDF ailleurs.

## 4. Vérifications fonctionnelles

- **Ma Formation** : 4 cartes modules, anneaux de progression, moyenne **13,88/20**
  au premier lancement, avatar « A », onglets Phase 1-4.
- **Détails** → liste des cours du module, cases **Terminé** → recalcul du %,
  de la note et de la moyenne générale.
- **Recherche instantanée** et **filtres par type** (Tous / Cours / Exercices /
  Mémos / Ateliers 3D).
- **Atelier 3D** : Exit, presets caméra, actions **INSTALL/REMOVE/CABLE/POWER**
  au clavier, **Zoom Écran** (BIOS, Terminal Diag, Ticketing, Cours).
- **localStorage** : progression et validations conservées après rechargement.

## 5. Build GitHub Pages

```bash
gh api repos/AbelardChiassonMartineau/skillandyou/pages/builds/latest \
  --jq '{status, error: .error.message, commit: .commit}'
```

Attendu : `status = built`, `error = null`, et `commit` correspondant au dernier push.

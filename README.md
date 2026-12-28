# Skill & You

Portail de formation **« Ma Formation »** du **technicien informatique de proximité**, avec **atelier 3D interactif** de simulation PC (Three.js), **67 ressources de cours PDF** et progression sauvegardée. Compatible **GitHub Pages** (build 100 % statique, chemins relatifs `./`).

## Fonctionnalités

### Interface principale « Ma Formation »
- Thème clair (`#F5F7FB`), cartes blanches arrondies, accents indigo.
- Sidebar fixe (logo `&`, navigation active) et topbar : **Moyenne générale /20**, calendrier, badges, notifications, aide, avatar.
- En-tête TP Technicien informatique de proximité, dernière activité, **Reprendre là où j'en étais**, bascule **Vue par phase / Vue globale**, **recherche instantanée** et **filtre par type**.
- Onglets **Phase 1 → Phase 4** ; la Phase 2 regroupe les 4 cartes de compétences avec anneau de progression, note /20 et bouton **Atelier 3D** (mis en avant sur la carte Diagnostic).

### Intégration des 67 ressources de cours
- `js/coursesData.js` contient les **67 ressources** réparties en 4 modules (29 / 15 / 8 / 15).
- Clic sur **Détails** d'une carte → page du module avec la **liste complète des cours PDF**.
- Chaque ressource : **case « Terminé »**, statut (**Lu / À faire / Exercice / TP 3D**), type, nombre de pages, **lien PDF** (`./cours/<NOM_FICHIER>.PDF`).
- **Cases « Terminé »** : recalculent dynamiquement la **progression % de la carte**, sa **note /20** et la **moyenne générale** (sauvegardé dans `localStorage`).
- **Recherche instantanée** et **filtres par type** : Tous, Cours, Exercices / Études de cas, Mémos, Ateliers 3D.
- Les 4 ressources marquées **[Lien Atelier 3D]** ouvrent directement la scène Three.js avec le **scénario adapté** (montage GPU, upgrade RAM, diagnostic panne).

### Atelier 3D interactif (plein écran)
- **Exit** (ou Échap), **caméra orbitale fluide + presets** animés (Vue d'ensemble, Intérieur boîtier, GPU / RAM).
- HUD : **NIVEAU / BUDGET**, panneau **Objectifs** + **PC Status**, barre d'actions **INSTALL (1) / REMOVE (2) / CABLE (3) / POWER (P)** + **B** benchmark.
- Scénario guidé : retrait/installation de composant → câblage → boot OS (écran allumé, ventilos accélérés) → benchmark → validation qui met à jour la progression.
- **Modèles externes .glb/.gltf** avec **fallback procédural** (`assets/models/`).
- Post-traitements **SSAO + bloom** avec **fallback rendu direct**.

## Arborescence (GitHub Pages)

```
index.html            Coquille LMS + atelier, scripts vendorisés en relatif
css/styles.css        Thème clair LMS + pages de cours + HUD atelier
js/data.js            Phases, sections, cartes de compétences
js/coursesData.js     Les 67 ressources PDF (4 modules)
js/store.js           Progression, cases Terminé, TP 3D (localStorage)
js/scene3d.js         Environnement procédural (pièce, bureau, tour PC)
js/models.js          Chargeur GLTF + fallback procédural
js/atelier.js         Atelier 3D : caméra, HUD, scénarios, actions
js/app.js             Interface Ma Formation, pages de cours, routeur
vendor/               Three.js r128, OrbitControls, GLTFLoader, post-traitements
cours/                ← Déposez les 67 PDF ici (liste dans son README)
assets/models/        ← Déposez vos .glb/.gltf ici
```

## Lancement / GitHub Pages

Aucune compilation ni backend. Servez le dossier en statique :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Sur GitHub Pages : **Settings → Pages → Deploy from a branch**, branche servie à la racine (`/`). Three.js est vendorisé dans `vendor/`, aucune dépendance CDN n'est requise.

## Assets

- **PDF** : voir [`cours/README.md`](cours/README.md) pour la liste exacte des 67 noms de fichiers.
- **Modèles 3D** : voir [`assets/models/README.md`](assets/models/README.md).

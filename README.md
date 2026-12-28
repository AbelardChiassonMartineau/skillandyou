# Skill & You

Portail de formation **« Ma Formation »** du **technicien informatique de proximité**, avec **atelier 3D interactif** de simulation PC (Three.js), compatible **GitHub Pages** (build 100 % statique, chemins relatifs `./`).

## Fonctionnalités

### Interface principale « Ma Formation »
- Thème clair (`#F5F7FB`), cartes blanches arrondies, accents indigo.
- Barre latérale fixe (logo `&`, icônes de navigation avec état actif) et barre supérieure :
  badge **Moyenne générale /20**, calendrier, badges, notifications, aide, avatar.
- En-tête avec sous-titre **TP - Technicien informatique de proximité**, dernière activité,
  bouton **Reprendre là où j'en étais**, bascule **Vue par phase / Vue globale**, recherche.
- Onglets **Phase 1 → Phase 4** et cartes de compétences avec **anneau de progression vert**,
  notes /20, modales **Moyenne** et **Détails**, bouton **Atelier 3D** (mis en avant sur la carte Diagnostic).

### Atelier 3D interactif (plein écran)
- **Exit** pour revenir à Ma Formation (ou touche **Échap**).
- **Caméra orbitale fluide** + presets : Vue d'ensemble, Intérieur boîtier, GPU / RAM (transitions animées).
- **HUD style simulation PC** : NIVEAU / BUDGET en haut à droite, panneau **Objectifs**
  (4 Go de RAM, Boot OS, benchmark 3D) + **PC Status**, barre d'actions
  **INSTALL (1) / REMOVE (2) / CABLE (3) / POWER (P)** + **B** pour le benchmark.
- Scénario guidé : retirer la RAM défectueuse → installer la RAM 4 Go → câbler l'alim ATX →
  boot OS (écran allumé, ventilos accélérés) → benchmark → atelier validé.
- **Lien pédagogique** : la validation met à jour la **note de la carte** et la **moyenne générale**
  dans `localStorage`.
- **Modèles externes .glb/.gltf** avec **fallback procédural** : l'atelier fonctionne
  immédiatement sans asset, et utilise votre modèle si vous le déposez (voir `assets/models/README.md`).
- Post-traitements **SSAO + bloom** avec **fallback rendu direct**.

## Arborescence (GitHub Pages)

```
index.html            Coquille LMS + atelier, scripts vendorisés en relatif
css/styles.css        Thème clair LMS + HUD atelier
js/data.js            Phases, sections, cartes de compétences, notes
js/store.js           Progression, notes, ateliers (localStorage)
js/scene3d.js         Environnement procédural (pièce, bureau, tour PC)
js/models.js          Chargeur GLTF + fallback procédural
js/atelier.js         Atelier 3D : caméra, HUD, actions, scénario
js/app.js             Interface Ma Formation + routeur
vendor/               Three.js r128, OrbitControls, GLTFLoader, post-traitements
assets/models/        ← Déposez vos .glb/.gltf ici (voir son README)
```

## Lancement / GitHub Pages

Aucune compilation. Servez le dossier en statique, par exemple :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Sur GitHub Pages : **Settings → Pages → Build and deployment → Deploy from a branch**,
branche servie à la racine (`/`). Three.js est vendorisé dans `vendor/`,
aucune dépendance CDN n'est requise à l'exécution.

## Assets 3D

Voir [`assets/models/README.md`](assets/models/README.md) pour placer vos `.glb/.gltf`
et obtenir un rendu plus proche de la référence (échelle, orientation, nœuds nommés, textures PBR).

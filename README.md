# Skill & You

Portail de formation **« Ma Formation »** du **technicien informatique de proximité**, avec **Atelier 3D PC & OS** (Three.js ES modules), **67 ressources de cours PDF** et progression sauvegardée. Compatible **GitHub Pages** (build 100 % statique, chemins relatifs `./`, importmap).

## Fonctionnalités

### Interface principale « Ma Formation »
- Thème clair (`#F5F7FB`), cartes blanches arrondies, accents indigo.
- Sidebar fixe (logo `&`, navigation active) et topbar : **Moyenne générale /20**, calendrier, badges, notifications, aide, avatar.
- En-tête TP Technicien informatique de proximité, dernière activité, **Reprendre là où j'en étais**, bascule **Vue par phase / Vue globale**, **recherche instantanée** et **filtre par type**.
- Onglets **Phase 1 → Phase 4** ; la Phase 2 regroupe les 4 cartes de compétences avec anneau de progression, note /20 et bouton **Atelier 3D** (mis en avant sur la carte Diagnostic).

### Intégration des 67 ressources de cours
- `js/coursesData.js` : **67 ressources** réparties en 4 modules (29 / 15 / 8 / 15).
- Clic sur **Détails** → page du module avec la **liste complète des cours PDF**.
- Chaque ressource : **case « Terminé »**, statut (**Lu / À faire / Exercice / TP 3D**), type, pages, **lien PDF** (`./cours/<NOM_FICHIER>.PDF`).
- Les cases **recalculent dynamiquement** la progression %, la note /20 de la carte et la **moyenne générale** (`localStorage`).
- **Recherche instantanée** et **filtres par type** : Tous, Cours, Exercices / Études de cas, Mémos, Ateliers 3D.

### Atelier 3D PC & OS (ES modules)
- **Rendu PBR** : `ACESFilmicToneMapping`, `PCFSoftShadowMap`, environnement réflexif **PMREMGenerator + RoomEnvironment**, bureau bois, mur atelier, **moniteur à texture Canvas dynamique**.
- **Modèles** : chargement `.glb/.gltf` via `GLTFLoader` + **fallback procédural détaillé** (boîtier, carte mère, CPU + ventirad, RAM, GPU PCIe, alim, SSD/HDD, câbles ATX/PCIe/SATA).
- **Moteur matériel `pcEngine`** : compatibilité RAM, alimentation (watts), câbles, température/throttling, **codes POST/BIOS**, commandes de diagnostic, brouillon de ticket.
- **Écran OS interactif** (clic sur le moniteur ou **Zoom Écran**) avec 4 onglets :
  - **BIOS / UEFI** : détection RAM/stockage, ordre de boot, XMP ;
  - **Terminal Diag** : `help`, `sysinfo`, `memtest`, `diskcheck`, `ipconfig` / `ip a`, `benchmark` ;
  - **Ticketing / KB** : brouillon GLPI/Jira lié à la panne ;
  - **Cours dédié** : lien PDF + checklist des notions clés (persistée).
- **HUD** : Exit, **NIVEAU / BUDGET**, panneau **Objectifs** (vert/rouge) + **PC Status** (`Incomplete case`, `Missing GPU power`, `RAM < 4 GB`, `Boot OK`…), barre **INSTALL (1) / REMOVE (2) / CABLE (3) / POWER (P)** + **B** benchmark, presets **Vue d'ensemble / Intérieur boîtier / Écran OS**.
- **Scénarios liés aux cours** (`src/scenarios.js`) : montage composants, diagnostic panne matérielle, dépannage OS & Terminal.
- **Progression et objectifs persistés** en `localStorage` (reprise de scénario) et **validation qui met à jour la carte** correspondante de Ma Formation.
- Post-traitements **SSAO + bloom** avec **fallback rendu direct**.

## Arborescence (GitHub Pages)

```
index.html            Coquille LMS + importmap ES modules
src/main.js           Point d'entrée : LMS, pages de cours, routeur
src/atelier.js        Atelier 3D : rendu, HUD, raycasting, scénarios
src/scene3d.js        Environnement PBR + modèles procéduraux
src/pcEngine.js       Moteur matériel PC & OS (POST, commandes, ticket)
src/osScreen.js       Écran OS : texture 3D + Zoom Écran (4 onglets)
src/scenarios.js      Scénarios liés aux cours
src/styles.css        Thèmes LMS + cours + atelier + écran OS
js/data.js            Phases, sections, cartes de compétences
js/coursesData.js     Les 67 ressources PDF (4 modules)
js/store.js           Progression, cases Terminé, TP 3D (localStorage)
vendor/               Three.js ES modules + addons (OrbitControls,
                      GLTFLoader, RoomEnvironment, post-traitements)
cours/                ← Déposez les 67 PDF ici (liste dans son README)
assets/models/        ← Déposez vos .glb/.gltf ici
```

## Lancement / GitHub Pages

Aucune compilation ni backend. Servez le dossier en statique :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Sur GitHub Pages : **Settings → Pages → Deploy from a branch**, branche servie à la racine (`/`). Three.js est vendorisé en ES modules dans `vendor/`, aucune dépendance CDN n'est requise.

## Assets

- **PDF** : voir [`cours/README.md`](cours/README.md) pour la liste exacte des 67 noms de fichiers.
- **Modèles 3D** : voir [`assets/models/README.md`](assets/models/README.md).

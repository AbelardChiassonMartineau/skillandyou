# Skill & You

Portail de formation **« Ma Formation »** du **technicien informatique de proximité**, avec **Atelier 3D PC & OS** (Three.js), **67 ressources de cours PDF** et progression sauvegardée. Application 100 % statique, compatible **GitHub Pages**, avec chemins relatifs `./` et aucun backend.

## Fonctionnalités

### Interface principale « Ma Formation »
- Thème clair (`#F5F7FB`), cartes blanches arrondies, accents indigo.
- Sidebar fixe (logo `&`, navigation active) et topbar : **Moyenne générale /20**, calendrier, badges, notifications, aide, avatar.
- En-tête TP Technicien informatique de proximité, dernière activité, **Reprendre là où j'en étais**, bascule **Vue par phase / Vue globale**, **recherche instantanée** et **filtre par type**.
- Onglets **Phase 1 → Phase 4** ; la Phase 2 regroupe les 4 cartes de compétences avec anneau de progression, note /20, bouton **Détails** et bouton **Atelier 3D**.

### Intégration des 67 ressources de cours
- `coursesData.js` : **67 ressources** réparties en 4 modules (**29 / 15 / 8 / 15**).
- Clic sur **Détails** → page du module avec la liste complète des cours PDF.
- Chaque ressource : case **Terminé**, statut (**Lu / À faire / Exercice / TP 3D**), type, pages et lien PDF (`./cours/<NOM_FICHIER>.PDF`).
- Les cases recalculent dynamiquement la progression %, la note /20 de la carte et la **moyenne générale** (`localStorage`).
- Recherche instantanée et filtres : Tous, Cours, Exercices / Études de cas, Mémos, Ateliers 3D.
- Les doublons d'archive `02531GR022 (1).PDF` et `02534GR032SY (1).PDF` sont exclus ; les autres suffixes `(1)` conservés dans le catalogue sont intentionnels.
- Les PDF ne sont pas inclus dans le dépôt : voir [`cours/README.md`](cours/README.md) pour les noms exacts. Pour les héberger ailleurs, renseigner `config.driveBase` dans `coursesData.js` ou utiliser la propriété `drive` d'une ressource.

### Atelier 3D PC & OS
- **Chargement lazy** : `app.js` importe `atelier3d.js` uniquement à l'ouverture de l'atelier ; Three.js, `pc-model.js` et ses addons ne sont donc pas téléchargés sur l'accueil. Le hero PC Lab est statique et ne charge pas `preview.js`.
- **Rendu PBR** : `ACESFilmicToneMapping`, `PCFSoftShadowMap`, environnement réflexif **PMREMGenerator + RoomEnvironment**, bureau bois, mur atelier et moniteur à texture Canvas dynamique.
- **Modèles** : modèle procédural détaillé dans `pc-model.js`, chargement `.glb/.gltf` optionnel via `GLTFLoader` + **fallback procédural** (boîtier, carte mère, CPU + ventirad, RAM, GPU PCIe, alimentation, SSD/HDD, câbles ATX/PCIe/SATA).
- **Moteur matériel** : compatibilité RAM, alimentation (watts), câbles, température/throttling, codes POST/BIOS, commandes de diagnostic et brouillon de ticket.
- **Écran OS interactif** (clic sur le moniteur ou **Zoom Écran**) avec 4 onglets :
  - **BIOS / UEFI** : détection RAM/stockage, ordre de boot, XMP ;
  - **Terminal Diag** : `help`, `sysinfo`, `memtest`, `diskcheck`, `ipconfig` / `ip a`, `benchmark` ;
  - **Ticketing / KB** : brouillon GLPI/Jira lié à la panne ;
  - **Cours dédié** : lien PDF + checklist des notions clés persistée.
- **HUD** : Exit, **NIVEAU / BUDGET**, panneau **Objectifs** (vert/rouge) + **PC Status**, barre **INSTALL (1) / REMOVE (2) / CABLE (3) / POWER (P)** + **B** benchmark, presets **Vue d'ensemble / Intérieur boîtier / Écran OS**.
- **Scénarios liés aux cours** :
  - `montage` : composants et montage PC (`02530GR001SY`) ;
  - `upgrade` : configuration matérielle / upgrade (`02530AE001`) ;
  - `diagnostic` : panne matérielle sans affichage (`02534GR041`, `02534AE001`) ;
  - `os` : dépannage OS et Terminal (`02531GR008`, `02531GR010`).
- **Progression et objectifs persistés** en `localStorage` (reprise de scénario) et validation qui met à jour la carte correspondante de **Ma Formation**.
- Post-traitements **SSAO + bloom** avec fallback de rendu direct.

## Arborescence (GitHub Pages)

```
index.html            Coquille LMS, métadonnées OpenGraph et importmap
styles.css            Thèmes LMS + cours + atelier + écran OS
app.js                LMS classique, routeur hash et chargement lazy de l'atelier
coursesData.js        Cartes, phases et les 67 ressources PDF
atelier3d.js          Module ES lazy : scène 3D, moteur PC, OS, HUD et scénarios
pc-model.js           Modèle procédural détaillé chargé avec l'atelier
preview.js            Aperçu autonome optionnel, non importé par le LMS
serve.cjs             Serveur statique local optionnel (127.0.0.1)
DEMARRAGE.md          Guide de lancement local et de lazy loading
vendor/               Three.js ES modules + addons (OrbitControls, GLTFLoader,
                      RoomEnvironment, RoundedBoxGeometry, post-traitements)
cours/                ← Déposez les 67 PDF ici (liste dans son README)
assets/models/        ← Déposez vos .glb/.gltf ici
DEPLOYMENT.md         Checklist de vérification post-déploiement
```

## Lancement / GitHub Pages

Aucune compilation ni backend. Servez le dossier en statique :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Sur GitHub Pages : **Settings → Pages → Deploy from a branch**, branche servie à la racine (`/`). Three.js est vendorisé en ES modules dans `vendor/`, aucune dépendance CDN n'est requise. Le LMS utilise des scripts classiques pour son rendu initial ; les modules 3D (`atelier3d.js`, `pc-model.js` et les addons) sont importés à la demande, tandis que `preview.js` n'est pas importé par le LMS.

## Vérification

Voir [`DEPLOYMENT.md`](DEPLOYMENT.md) pour les codes HTTP, le contrôle du lazy-loading, la taille du dépôt, les parcours fonctionnels et le statut du build Pages.

## Assets

- **PDF** : voir [`cours/README.md`](cours/README.md) pour la liste exacte des 67 noms de fichiers.
- **Modèles 3D** : voir [`assets/models/README.md`](assets/models/README.md).

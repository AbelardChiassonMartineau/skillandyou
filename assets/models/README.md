# Models 3D (.glb / .gltf)

Placez vos modèles 3D dans ce dossier pour remplacer le modèle procédural de l'atelier.

## Comment ça marche

- `coursesData.js` → `SY_DATA.atelier.model` définit le chemin du modèle chargé par l'atelier.
- Le chemin est **`null` par défaut** : aucun fichier externe n'est demandé et le modèle procédural est utilisé immédiatement.
- Pour utiliser un modèle, déposez le fichier ici puis renseignez, par exemple, `model: './assets/models/pc-atelier.glb'`.
- **Si le fichier existe et se charge** : il remplace la tour PC procédurale.
- **Si le fichier est absent ou illisible** : le modèle procédural de secours
  (boîtier ouvert, carte mère, GPU, ventirad, RAM, alimentation, bureau, écran)
  est utilisé automatiquement — **l'atelier reste jouable, rien ne casse**.

## Formats acceptés

- `.glb` (recommandé, fichier unique) ou `.gltf` avec ses fichiers `.bin` et textures à côté.

## Recommandations pour se rapprocher du rendu de référence

- **Échelle** : la tour procédurale fait environ 0,9 × 1,3 × 1 m, posée sur le bureau
  (y = 0), centrée en (0, 0, -0,35).
- **Orientation** : face ouverte vers +Z (côté caméra).
- **Nœuds nommés (optionnel mais recommandé)** pour piloter le scénario dans le modèle externe :
  `ram-stick`, `gpu`, `atx-cable`, `gpu-cable`, `sata-cable`, `ssd`, `monitor-screen`.
  S'ils sont présents, l'atelier les utilise pour les animations et l'état des composants.
- **Textures PBR** (metalness / roughness) pour un rendu style jeu de simulation.

## Post-traitements

SSAO (ambient occlusion) et bloom sont actifs via `vendor/addons/postprocessing/` ;
sinon le rendu direct est utilisé automatiquement.

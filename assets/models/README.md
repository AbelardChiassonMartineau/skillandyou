# Models 3D (.glb / .gltf)

Placez vos modèles 3D dans ce dossier pour remplacer le modèle procédural de l'atelier.

## Comment ça marche

- `js/data.js` → `atelier.model` définit le chemin du modèle chargé par l'atelier
  (défaut : `./assets/models/pc-atelier.glb`).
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
  `ram-old`, `ram-new`, `atx-cable`, `gpu`, `monitor-screen`.
  S'ils sont présents, l'atelier les utilise pour les animations (RAM, câble, écran au boot).
- **Textures PBR** (metalness / roughness) pour un rendu style jeu de simulation.

## Post-traitements

SSAO (ambient occlusion) et bloom sont actifs si les modules `vendor/postprocessing/`
sont présents ; sinon le rendu direct est utilisé automatiquement.

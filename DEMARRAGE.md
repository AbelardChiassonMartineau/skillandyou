# Skill & You — PC Lab

## Lancement local

Le site est statique. Vous pouvez utiliser le serveur Python :

```bash
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000`.

Un serveur Node optionnel est également fourni pour un usage local uniquement :

```bash
node serve.cjs
```

Il écoute sur `127.0.0.1:8080`.

## Chargement 3D

Le LMS et son hero « Atelier de montage PC » sont statiques. Three.js,
`atelier3d.js`, `pc-model.js` et les addons ne sont chargés qu'à l'ouverture de
l'atelier. `preview.js` est un module d'aperçu autonome optionnel ; il n'est pas
importé par la page d'accueil pour préserver ce lazy loading.

## Utilisation

Ouvrez l'atelier depuis la page d'accueil. Faites glisser la souris pour tourner
autour du boîtier et utilisez la molette pour zoomer. Les boutons de vue donnent
accès à l'intérieur et à l'écran. Les actions suivent les étapes du scénario.
Cliquez sur un composant pour afficher son état. Les touches 1, 2, 3 et P
correspondent aux actions affichées.

## Hébergement

Le dossier peut être publié sur GitHub Pages ou tout hébergement statique qui
sert les modules JavaScript. Le fichier `index.html` est le point d'entrée.

Les PDF de cours ne sont pas inclus dans le dépôt. Pour activer leur consultation,
placez vos fichiers dans `cours/` avec les noms indiqués dans `cours/README.md`.

Three.js r128 est distribué sous licence MIT ; voir l'en-tête de
`vendor/three.module.js` et les addons vendorisés.

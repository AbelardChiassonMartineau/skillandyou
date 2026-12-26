# Skill & You

Plateforme d'apprentissage interactive **du technicien informatique de proximité** : cours théoriques visuels, **simulateurs 3D Three.js style jeu de simulation** et **répétition espacée** pour maîtriser les gestes professionnels.

## Fonctionnalités

- **Catalogue de 4 parcours du technicien informatique de proximité** (8 modules) :
  - 🛠️ **Support Utilisateur** : diagnostic de panne de poste, accompagnement et tickets
  - 💻 **Matériel & Câblage PC** : câblage de l'alimentation (ATX/CPU/SATA), installation d'une carte graphique PCIe
  - 🌐 **Réseau & Connectivité** : câblage du switch RJ45, diagnostic Wi-Fi
  - 💾 **Sauvegarde & Maintenance** : sauvegarde des données, mise à jour des postes du parc
- **Cycle de leçon en 3 étapes** :
  1. Cours théorique structuré (sections, points clés, schéma animé) ;
  2. Simulateur 3D interactif immédiat (caméra orbitale, objets manipulables, feedback visuel et sonore, chronomètre, score de précision) ;
  3. Validation par **10 répétitions** (compteur 0/10, aides visuelles retirées après 5 réussites).
- **Routine quotidienne** issue de la répétition espacée (courbe d'Ebbinghaus) : tableau de bord hebdomadaire Lundi → Dimanche, séries de jours consécutifs, badges de maîtrise et notifications des révisions dues.
- **Progression sauvegardée** dans le `localStorage` du navigateur.
- Interface responsive avec **thèmes clair / sombre**.

## Simulateurs 3D

Moteur générique (`js/simulator.js`, Three.js r128 via CDN) avec deux mécaniques data-driven (`js/data.js`) :

- **Rendu amélioré** : ombres douces PCFSoft, tone mapping ACES, encodage sRGB, lumière hémisphérique et sol recevant les ombres.
- **Vue première personne par défaut** (avec parallaxe de tête) ; bascule possible vers la **vue orbitale** via le bouton 🎥.
- **Environnement « atelier PC »** : pièce avec posters muraux, bureau en bois, moniteur avec papier peint galaxie, clavier et souris, et **tour PC ouverte** avec composants (carte mère, ventirad + ventilateur, barrettes RAM, carte graphique, alimentation, câbles).
- **Interface de jeu** dans le canevas : bouton **Exit**, badges **NIVEAU / score**, panneau **Objectifs** avec cases vertes (faites) / rouges (en cours), **barre d'actions numérotée** et **statut PC** (En cours → Terminé).
- **Style jeu de simulation** : ventilateurs animés (CPU, GPU, boîtier), câbles gainés le long de courbes (`TubeGeometry`), lumières d'ambiance RGB, ombres douces et tone mapping ACES.
- **Post-traitements** : ambient occlusion (SSAO) et bloom sur les écrans/LEDs émissifs, correction gamma, avec **fallback rendu direct** si les modules sont indisponibles.
- **Détails réalistes** : textures bois procédurales (bureau, sol), clavier à touches individuelles, souris avec molette, lampe de bureau avec spot, LEDs de carte mère.
- **Animations fluides** : pose des câbles et déplacement des composants en tween easeOutCubic.

- **`wires`** : glisser-déposer de câbles/fils sur les connecteurs correspondants, dans l'ordre (ex. câblage de l'alimentation d'un PC : ATX 24 pins, CPU 8 pins, SATA).
- **`sequence`** : clics séquentiels sur les composants 3D dans le bon ordre (ex. installation d'une carte graphique PCIe, démontage d'un filtre à huile, tempérage du chocolat avec jauge de température).

Validation d'une répétition : **précision ≥ 80 %**.

## Stack

- HTML5, CSS3 (variables CSS) et Tailwind CSS via CDN
- JavaScript ES6+ (SPA sans framework, routeur par hash)
- Three.js r128 + OrbitControls via CDN
- Effets sonores WebAudio (aucun asset externe)

## Lancement

Aucune compilation : servez le dossier avec un serveur statique puis ouvrez `index.html`, par exemple :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

Une connexion internet est requise pour charger les CDN (Three.js, Tailwind).

## Structure

```
index.html        Coquille de la SPA (sidebar, topbar, vues)
css/styles.css    Thèmes et composants
js/data.js        Catalogue, contenus théoriques, scénarios 3D
js/store.js       Progression (localStorage), routine, streaks, badges
js/simulator.js   Moteur de simulateurs 3D Three.js
js/app.js         Routeur et vues de l'application
```

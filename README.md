# Skill & You

Plateforme d'apprentissage interactive : cours théoriques visuels, **simulateurs 3D Three.js** et **répétition espacée** pour maîtriser les gestes professionnels.

## Fonctionnalités

- **Catalogue de 4 parcours métiers** (8 modules) : Électricité & Domotique, Mécanique Automobile, Pâtisserie / Cuisine, Soins Esthétiques / Coiffure.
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
- **Vue première personne par défaut** (avec parallaxe de tête) et **poste PC Skill & You** devant l'apprenant (bureau, écran de marque généré, clavier, souris) ; bascule possible vers la **vue orbitale** via le bouton 🎥.

- **`wires`** : glisser-déposer de fils colorés sur les bornes correspondantes, dans l'ordre (ex. câblage d'un disjoncteur différentiel, installation d'une prise connectée).
- **`sequence`** : clics séquentiels sur les composants 3D dans le bon ordre (ex. démontage d'un filtre à huile, tempérage du chocolat avec jauge de température).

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

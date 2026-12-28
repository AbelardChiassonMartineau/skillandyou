/* ============================================================
   Skill & You — Données de la formation
   TP - Technicien informatique de proximité
   Phases, sections et cartes de compétences avec notes /20.
   La moyenne générale des 10 cartes vaut 13,88/20 au départ.
   ============================================================ */
window.SY_DATA = (function () {
  'use strict';

  const phases = [
    {
      id: 1,
      label: 'Phase 1',
      sections: [
        {
          id: 'fondamentaux',
          title: 'Fondamentaux du métier',
          cards: [
            {
              id: 'outils',
              title: 'Les outils du technicien de proximité',
              note: 14.10,
              description: "Tournevis, pince, multimètre, câbleur RJ45 : découvrez l'outillage de base du technicien et apprenez à l'utiliser correctement."
            },
            {
              id: 'securite',
              title: 'Sécurité et bonnes pratiques',
              note: 13.66,
              description: "Consignation électrique, ESD (décharge electrostatique), sauvegarde avant intervention : les règles de sécurité essentielles."
            }
          ]
        }
      ]
    },
    {
      id: 2,
      label: 'Phase 2',
      sections: [
        {
          id: 'support',
          title: 'Assurer le support utilisateur',
          cards: [
            {
              id: 'intro-role',
              title: 'Introduction au rôle du Technicien informatique de proximité',
              note: 14.50,
              atelier: true,
              description: "Découvrez le métier : accueil de l'utilisateur, diagnostic de proximité, intervention sur poste et relation client."
            },
            {
              id: 'gerer-incident',
              title: 'Gérer une demande ou un incident et assurer le suivi du parc',
              note: 13.20,
              atelier: true,
              description: "Enregistrez une demande, qualifiez l'incident, tracez les actions dans le ticket et assurez le suivi du parc de postes."
            },
            {
              id: 'assister-utilisateur',
              title: "Assister et accompagner l'utilisateur",
              note: 14.00,
              atelier: true,
              description: "Écoute active, reformulation, pédagogie : accompagnez l'utilisateur jusqu'à la résolution de sa demande."
            },
            {
              id: 'diagnostiquer',
              title: 'Diagnostiquer un incident technique ou applicatif',
              note: 13.82,
              atelier: true,
              featured: true,
              description: "Méthode de diagnostic sur poste : vérifications matérielle et logicielle, tests et benchmark pour confirmer la résolution."
            }
          ]
        }
      ]
    },
    {
      id: 3,
      label: 'Phase 3',
      sections: [
        {
          id: 'parc',
          title: 'Gérer le parc informatique',
          cards: [
            {
              id: 'installer-poste',
              title: 'Installer et configurer un poste',
              note: 13.90,
              description: "Montage du matériel, installation du système et configuration initiale d'un poste de travail."
            },
            {
              id: 'sauvegarder',
              title: 'Sauvegarder et restaurer des données',
              note: 14.02,
              description: "Sauvegarde externalisée, vérification de l'intégrité et restauration des données utilisateur."
            }
          ]
        }
      ]
    },
    {
      id: 4,
      label: 'Phase 4',
      sections: [
        {
          id: 'perfectionnement',
          title: 'Perfectionnement',
          cards: [
            {
              id: 'reseau',
              title: 'Réseau et connectivité',
              note: 13.70,
              description: "Câblage RJ45, switch et diagnostic des incidents de connectivité filaire et Wi-Fi."
            },
            {
              id: 'maintenance',
              title: 'Maintenance et mises à jour',
              note: 13.90,
              description: "Mises à jour système, redémarrages planifiés et vérification du bon fonctionnement des postes."
            }
          ]
        }
      ]
    }
  ];

  // Modèle 3D externe optionnel : déposez votre .glb/.gltf dans assets/models/
  // et adaptez ce chemin. Si le fichier est absent ou illisible, le modèle
  // procédural de secours est utilisé automatiquement (aucune casse).
  const atelier = {
    model: './assets/models/pc-atelier.glb'
  };

  function allCards() {
    const out = [];
    phases.forEach(function (p) {
      p.sections.forEach(function (s) {
        s.cards.forEach(function (c) { out.push(c); });
      });
    });
    return out;
  }

  function getCard(id) {
    return allCards().find(function (c) { return c.id === id; }) || null;
  }

  return { phases: phases, atelier: atelier, allCards: allCards, getCard: getCard };
})();

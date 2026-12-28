/* ============================================================
   Skill & You — Données de la formation
   TP - Technicien informatique de proximité
   Les 4 cartes de la Phase 2 sont liées aux modules de cours
   (js/coursesData.js) : progression et notes calculées depuis
   l'état d'avancement des ressources.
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
              description: "Tournevis, pince, multimètre, câbleur RJ45 : l'outillage de base du technicien et son usage correct."
            },
            {
              id: 'securite',
              title: 'Sécurité et bonnes pratiques',
              description: "Consignation électrique, ESD, sauvegarde avant intervention : les règles de sécurité essentielles."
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
              moduleId: 1,
              title: 'Introduction au rôle du Technicien informatique de proximité',
              description: "Découvrez le métier et son socle technique : matériel, systèmes d'exploitation, bureautique et hygiène numérique (29 ressources)."
            },
            {
              id: 'gerer-incident',
              moduleId: 2,
              title: 'Gérer une demande ou un incident et assurer le suivi du parc',
              description: "Ticketing, ITIL, SLA et gestion de parc : 15 ressources pour tracer et suivre les incidents."
            },
            {
              id: 'assister-utilisateur',
              moduleId: 3,
              title: "Assister et accompagner l'utilisateur",
              description: "Helpdesk, communication et support à distance : 8 ressources pour accompagner l'utilisateur."
            },
            {
              id: 'diagnostiquer',
              moduleId: 4,
              title: 'Diagnostiquer un incident technique ou applicatif',
              description: "Méthodologie, dépannage OS et matériel : 15 ressources, avec scénarios 3D de diagnostic.",
              featured: true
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
              description: "Montage du matériel, installation du système et configuration initiale d'un poste de travail."
            },
            {
              id: 'sauvegarder',
              title: 'Sauvegarder et restaurer des données',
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
              description: "Câblage RJ45, switch et diagnostic des incidents de connectivité filaire et Wi-Fi."
            },
            {
              id: 'maintenance',
              title: 'Maintenance et mises à jour',
              description: "Mises à jour système, redémarrages planifiés et vérification du bon fonctionnement des postes."
            }
          ]
        }
      ]
    }
  ];

  // Modèle 3D externe optionnel : déposez votre .glb/.gltf dans assets/models/
  const atelier = { model: './assets/models/pc-atelier.glb' };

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

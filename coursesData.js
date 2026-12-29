/* ============================================================
   Skill & You — Données de la formation
   TP - Technicien informatique de proximité
   Les 4 cartes de la Phase 2 sont liées aux modules de cours
   (coursesData.js) : progression et notes calculées depuis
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

/* ============================================================
   Skill & You — Base des 67 ressources de cours (PDF)
   4 modules : 29 + 15 + 8 + 15 = 67 ressources.
   - type : 'cours' | 'exercices' (exercices & études de cas) | 'memo'
   - atelier : clé de scénario 3D ou null (lien Atelier 3D)
   - Les PDF sont servis depuis ./cours/<NOM_FICHIER>.PDF
   Notes : les doublons de l'archive « 02531GR022 (1).PDF » et
   « 02534GR032SY (1).PDF » sont exclus — les noms canoniques sans
   suffixe « (1) » sont utilisés (casse Linux respectée).
   ============================================================ */
window.SY_COURSES = (function () {
  'use strict';

  const modules = [
    {
      id: 1,
      cardId: 'intro-role',
      title: "Introduction au rôle du Technicien informatique de proximité",
      theme: 'Matériel, OS, Bureautique & Hygiène numérique',
      scenario: 'montage'
    },
    {
      id: 2,
      cardId: 'gerer-incident',
      title: 'Gérer une demande ou un incident et assurer le suivi du parc',
      theme: 'Ticketing, ITIL, SLA & Gestion de parc',
      scenario: 'os'
    },
    {
      id: 3,
      cardId: 'assister-utilisateur',
      title: "Assister et accompagner l'utilisateur",
      theme: 'Helpdesk, Communication & Support à distance',
      scenario: 'os'
    },
    {
      id: 4,
      cardId: 'diagnostiquer',
      title: 'Diagnostiquer un incident technique ou applicatif',
      theme: 'Méthodologie, Dépannage OS & Matériel',
      scenario: 'diagnostic'
    }
  ];

  const resources = [
    /* ---------- MODULE 1 : socle technique & bureautique (29) ---------- */
    { module: 1, file: '02530GR001SY.PDF', title: "Les composants d'un ordinateur fixe", type: 'cours', pages: 14, atelier: 'montage' },
    { module: 1, file: '02530AE001.PDF', title: 'Configuration matérielle', type: 'exercices', pages: 7, atelier: 'upgrade' },
    { module: 1, file: '02530GR018.PDF', title: "Les composants d'un téléphone portable", type: 'cours', pages: 11, atelier: null },
    { module: 1, file: '02530GR019.PDF', title: "Les composants d'une tablette", type: 'cours', pages: 9, atelier: null },
    { module: 1, file: '02530GR020.PDF', title: 'Les composants insolites', type: 'cours', pages: 14, atelier: null },
    { module: 1, file: '02530GR021.PDF', title: "Sensibiliser à l'achat de matériel américain et chinois", type: 'cours', pages: 15, atelier: null },
    { module: 1, file: '02531GR006.PDF', title: "Les systèmes d'exploitation - avantages et inconvénients", type: 'cours', pages: 9, atelier: null },
    { module: 1, file: '02531AE002.PDF', title: "Exercices : Les systèmes d'exploitation - avantages et inconvénients", type: 'exercices', pages: 2, atelier: null },
    { module: 1, file: '02531GR007.PDF', title: 'Utiliser Windows 11 au quotidien', type: 'cours', pages: 6, atelier: null },
    { module: 1, file: '02531AE003.PDF', title: 'Exercices : Utiliser Windows 11 au quotidien', type: 'exercices', pages: 1, atelier: null },
    { module: 1, file: '02531GR009.PDF', title: 'Utiliser Linux Ubuntu au quotidien', type: 'cours', pages: 8, atelier: null },
    { module: 1, file: '02531GR011.PDF', title: 'Utiliser Androïd au quotidien', type: 'cours', pages: 6, atelier: null },
    { module: 1, file: '02531AE006.PDF', title: 'Exercices : Utiliser Androïd au quotidien', type: 'exercices', pages: 7, atelier: null },
    { module: 1, file: '02531GR013.PDF', title: 'Utiliser Apple au quotidien', type: 'cours', pages: 7, atelier: null },
    { module: 1, file: '02531GR002SY (1).PDF', title: 'Compléments pour les opérations de gestion du courrier et du calendrier électroniques', type: 'cours', pages: 27, atelier: null },
    { module: 1, file: '02531GR003SY.PDF', title: "L'informatique bureautique", type: 'cours', pages: 27, atelier: null },
    { module: 1, file: '02531GR015.PDF', title: 'Les suites bureautiques libres', type: 'cours', pages: 4, atelier: null },
    { module: 1, file: '02531GR016.PDF', title: "Sortir de l'influence des GAFAMI", type: 'cours', pages: 4, atelier: null },
    { module: 1, file: '02531GR017.PDF', title: 'La suite LibreOffice', type: 'cours', pages: 4, atelier: null },
    { module: 1, file: '02531GR018.PDF', title: 'La Suite Numérique', type: 'cours', pages: 5, atelier: null },
    { module: 1, file: '02531GR019.PDF', title: 'Vers un cloud européen', type: 'cours', pages: 4, atelier: null },
    { module: 1, file: '02531GR020.PDF', title: 'Les différentes solutions européennes', type: 'cours', pages: 4, atelier: null },
    { module: 1, file: '02545GR002 (1).PDF', title: 'Les outils collaboratifs et le cloud computing', type: 'cours', pages: 15, atelier: null },
    { module: 1, file: '2018GR021.PDF', title: "L'hygiène informatique des tablettes et téléphones : les bons réflexes essentiels", type: 'cours', pages: 3, atelier: null },
    { module: 1, file: '2018ME009SY.PDF', title: "Mémo : L'hygiène informatique, c'est quoi ?", type: 'memo', pages: 2, atelier: null },
    { module: 1, file: '2018ME010SY.PDF', title: "Mémo : L'hygiène informatique : les mots de passe", type: 'memo', pages: 2, atelier: null },
    { module: 1, file: '2018ME011SY.PDF', title: 'Mémo : Veiller à la sécurité des appareils', type: 'memo', pages: 1, atelier: null },
    { module: 1, file: '2018ME012SY.PDF', title: 'Mémo : La sauvegarde des données', type: 'memo', pages: 2, atelier: null },
    { module: 1, file: '2018ME013SY.PDF', title: 'Mémo : Veiller à la sécurité des e-mails', type: 'memo', pages: 2, atelier: null },

    /* ---------- MODULE 2 : Ticketing, ITIL, SLA & parc (15) ---------- */
    { module: 2, file: '02534GR049.PDF', title: 'Gestion de Parc Informatique', type: 'cours', pages: 13, atelier: null },
    { module: 2, file: '05454ME001.PDF', title: 'Mémo : Objectif général - Gestion et maintenance de parc informatique', type: 'memo', pages: 2, atelier: null },
    { module: 2, file: '05455ME001.PDF', title: 'Mémo : Gestion de parc informatique : ressources, sécurité et cycle de vie', type: 'memo', pages: 2, atelier: null },
    { module: 2, file: '05247GR011SY.PDF', title: 'Le BYOD (Bring Your Own Device)', type: 'cours', pages: 13, atelier: null },
    { module: 2, file: '02534GR031SY.PDF', title: 'Introduction à ITIL', type: 'cours', pages: 9, atelier: null },
    { module: 2, file: '02534GR032SY.PDF', title: 'Service-level agreement (SLA)', type: 'cours', pages: 4, atelier: null },
    { module: 2, file: '02534GR033SY.PDF', title: 'Les phases du cycle de vie du service ITIL', type: 'cours', pages: 3, atelier: null },
    { module: 2, file: '02534GR034SY.PDF', title: 'ITIL : amélioration continue des services et application pratique', type: 'cours', pages: 7, atelier: null },
    { module: 2, file: '02534GR035SY.PDF', title: 'Gestion des performances, des incidents et des problèmes (SLA)', type: 'cours', pages: 7, atelier: null },
    { module: 2, file: '02534GR036SY.PDF', title: 'Révision et amélioration continue (SLA)', type: 'cours', pages: 6, atelier: null },
    { module: 2, file: '02534GR037.PDF', title: 'Gestion des tickets avec GLPI', type: 'cours', pages: 14, atelier: null },
    { module: 2, file: '02534DV021 (1).PDF', title: 'Exercices pratiques de Ticketing sur GLPI', type: 'exercices', pages: 14, atelier: null },
    { module: 2, file: '02534GR038 (1).PDF', title: 'Renseigner une base de connaissances avec GLPI', type: 'cours', pages: 13, atelier: null },
    { module: 2, file: '02534GR039.PDF', title: 'Utiliser Jira Service Management', type: 'cours', pages: 15, atelier: null },
    { module: 2, file: '02534GR048.PDF', title: 'Bien rédiger un ticket', type: 'cours', pages: 3, atelier: null },

    /* ---------- MODULE 3 : Helpdesk & support (8) ---------- */
    { module: 3, file: '02531GR021.PDF', title: "Assister et accompagner l'utilisateur dans un contexte informatique", type: 'cours', pages: 13, atelier: null },
    { module: 3, file: '02531GR022.PDF', title: "Adapter sa communication et son attitude dans un contexte informatique", type: 'cours', pages: 11, atelier: null },
    { module: 3, file: '02531GR023.PDF', title: "Les cas d'assistance les plus fréquents", type: 'cours', pages: 12, atelier: null },
    { module: 3, file: '02531AE001.PDF', title: 'Mise en situation de support à distance avec divers scénarios', type: 'exercices', pages: 13, atelier: null },
    { module: 3, file: '02554GR003.PDF', title: 'Les centres de service et le helpdesk', type: 'cours', pages: 7, atelier: null },
    { module: 3, file: '02554GR004.PDF', title: 'Exemples pratiques de prise en charge en centre de services', type: 'cours', pages: 12, atelier: null },
    { module: 3, file: '02554GR005.PDF', title: 'Traiter une demande : FAQ', type: 'cours', pages: 5, atelier: null },
    { module: 3, file: '02534GR008SY.PDF', title: 'Gestion des accès à distance', type: 'cours', pages: 8, atelier: null },

    /* ---------- MODULE 4 : Méthodologie & dépannage (15) ---------- */
    { module: 4, file: '02534GR009SY.PDF', title: 'Diagnostiquer et résoudre un dysfonctionnement numérique', type: 'cours', pages: 24, atelier: null },
    { module: 4, file: '02534GR040.PDF', title: 'Méthodologie de base au diagnostic', type: 'cours', pages: 3, atelier: null },
    { module: 4, file: '02534GR041.PDF', title: 'Méthodologie avancée pour les ordinateurs', type: 'cours', pages: 4, atelier: 'diagnostic' },
    { module: 4, file: '02534GR042.PDF', title: 'Méthodologie avancée pour les téléphones et tablettes', type: 'cours', pages: 3, atelier: null },
    { module: 4, file: '02534GR043.PDF', title: 'La boîte à outils du technicien', type: 'cours', pages: 3, atelier: null },
    { module: 4, file: '02534GR044.PDF', title: 'Veille technologique pour les outils de diagnostics', type: 'cours', pages: 5, atelier: null },
    { module: 4, file: '02534AE001.PDF', title: "Étude de cas : diagnostic d'une panne informatique en environnement professionnel", type: 'exercices', pages: 5, atelier: 'diagnostic' },
    { module: 4, file: '02534GR012SY.PDF', title: 'La maintenance logicielle à distance du matériel', type: 'cours', pages: 10, atelier: null },
    { module: 4, file: '02531GR008.PDF', title: 'Dépanner Windows 11 au quotidien', type: 'cours', pages: 3, atelier: 'os' },
    { module: 4, file: '02531AE004.PDF', title: 'Exercices : Dépanner Windows 11 au quotidien', type: 'exercices', pages: 5, atelier: null },
    { module: 4, file: '02531GR010.PDF', title: 'Dépanner Linux Ubuntu au quotidien', type: 'cours', pages: 8, atelier: 'os' },
    { module: 4, file: '02531AE005.PDF', title: 'Exercices : Dépanner Linux Ubuntu au quotidien', type: 'exercices', pages: 7, atelier: null },
    { module: 4, file: '02531GR012.PDF', title: 'Dépanner Androïd au quotidien', type: 'cours', pages: 10, atelier: null },
    { module: 4, file: '02531GR014.PDF', title: 'Dépanner Apple au quotidien', type: 'cours', pages: 7, atelier: null },
    { module: 4, file: '02531AE008.PDF', title: 'Exercices : Dépanner Apple au quotidien', type: 'exercices', pages: 6, atelier: null }
  ];

  function byModule(moduleId) {
    return resources.filter(function (r) { return r.module === moduleId; });
  }

  function get(file) {
    return resources.find(function (r) { return r.file === file; }) || null;
  }

  function getModule(id) {
    return modules.find(function (m) { return m.id === id; }) || null;
  }

  return {
    modules: modules,
    resources: resources,
    byModule: byModule,
    get: get,
    getModule: getModule,
    // Configuration des liens PDF : dossier local par défaut, Drive configurable.
    // Ex. config.driveBase = 'https://drive.google.com/...' pour héberger les PDF ailleurs.
    config: { pdfBase: './cours/', driveBase: '' },
    pdfUrl: function (file, drive) {
      if (drive) return drive;
      const cfg = this.config || {};
      const base = cfg.driveBase || cfg.pdfBase || './cours/';
      return base + encodeURI(file);
    }
  };
})();

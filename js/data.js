/* ============================================================
   Skill & You — Catalogue des formations
   Contient les parcours métiers, les modules, leurs contenus
   théoriques et la configuration data-driven des simulateurs 3D.
   Deux types de scénarios :
   - type 'wires'     : glisser-déposer de fils colorés sur des bornes
   - type 'sequence'  : cliquer sur les bons composants dans l'ordre
   ============================================================ */
window.SY_DATA = (function () {
  'use strict';

  const formations = [
    {
      id: 'support',
      title: 'Support Utilisateur',
      icon: '🛠️',
      color: '#0ea5e9',
      description: "Accueil, diagnostic et accompagnement des utilisateurs au quotidien.",
      modules: [
        {
          id: 'support-diagnostic',
          title: "Diagnostiquer une panne de poste",
          duration: "25 min",
          level: 'Débutant',
          theory: {
            intro: "Le technicien de proximité commence toujours par un diagnostic méthodique avant de démonter quoi que ce soit.",
            sections: [
              { title: "L'interrogatoire utilisateur", text: "Posez des questions précises : quand la panne est-elle apparue ? Qu'est-ce qui fonctionne encore ? Quel message d'erreur s'affiche ?" },
              { title: 'Les vérifications de base', text: "Alimentation, câble d'écran, barrettes de RAM et disque dur : ce sont les premiers points à contrôler sur un poste qui ne démarre pas." },
              { title: 'La traçabilité', text: "Notez chaque test réalisé et son résultat dans le ticket pour assurer le suivi de l'intervention." }
            ],
            keyPoints: [
              "Toujours écouter et questionner l'utilisateur avant de toucher au matériel.",
              "Vérifier alimentation, écran, RAM puis disque dur.",
              "Documenter chaque test dans le ticket."
            ],
            anim: ["Vérifier l'alimentation", "Contrôler l'écran", "Vérifier la RAM", "Tester le disque"]
          },
          scenario: {
            type: 'sequence',
            backdrop: 'pc',
            title: "Simulateur — Diagnostic d'un poste",
            camera: [2.2, 1.8, 2.6],
            actionLabels: ['ALIM', 'ÉCRAN', 'RAM', 'DISQUE'],
            steps: [
              "Vérifier l'alimentation du poste (câble et bouton d'alimentation).",
              "Contrôler le câble de l'écran et ses connexions.",
              "Vérifier que les barrettes de RAM sont bien en place.",
              "Tester le disque dur et l'accès aux données."
            ],
            parts: [
              { id: 'alim', label: "Alimentation du poste", shape: 'cylinder', hex: 0x111827, radius: 0.04, height: 0.5, position: [-0.9, 0.06, 1.0], step: 1, movesOnDone: [0.9, 0.1, -1.2] },
              { id: 'ecran-cable', label: "Câble de l'écran", shape: 'cylinder', hex: 0x1f2937, radius: 0.04, height: 0.5, position: [0, 0.06, 1.1], step: 2, movesOnDone: [0, 0.5, -1.5] },
              { id: 'ram', label: 'Barrettes de RAM', shape: 'box', hex: 0x7c3aed, size: [0.04, 0.35, 0.08], position: [-1.2, 0.2, 0.6], step: 3, movesOnDone: [1.0, 0.55, -1.2] },
              { id: 'hdd', label: 'Disque dur', shape: 'box', hex: 0x334155, size: [0.35, 0.08, 0.25], position: [1.2, 0.06, 0.9], step: 4, movesOnDone: [-1.0, 0.14, -1.0] }
            ]
          }
        },
        {
          id: 'support-accompagnement',
          title: "Assister et accompagner un utilisateur",
          duration: "20 min",
          level: 'Débutant',
          theory: {
            intro: "La technicité ne suffit pas : le technicien de proximité doit aussi savoir écoute et pédagogie pour accompagner l'utilisateur.",
            sections: [
              { title: "L'écoute active", text: "Laissez l'utilisateur exposer sa demande sans l'interrompre, puis reformulez pour valider votre compréhension." },
              { title: "Le ticket d'intervention", text: "Chaque demande est tracée : description précise, tests réalisés, actions menées et suite à donner." },
              { title: 'Le suivi', text: "Clôturez le ticket avec l'utilisateur et planifiez un point de suivi si l'incident n'est pas résolu." }
            ],
            keyPoints: [
              "Ne jamais interrompre l'utilisateur pendant l'exposition de sa demande.",
              "Reformuler pour valider la compréhension mutuelle.",
              "Tracer chaque intervention dans le ticket."
            ],
            anim: ["Prendre contact", "Noter le ticket", "Reformuler", "Planifier le suivi"]
          },
          scenario: {
            type: 'sequence',
            backdrop: 'table',
            title: 'Simulateur — Poste de support',
            camera: [2.6, 1.9, 3.0],
            actionLabels: ['CONTACT', 'TICKET', 'REFORMULATION', 'SUIVI'],
            steps: [
              "Prendre contact avec l'utilisateur et écouter sa demande.",
              "Noter précisément la demande dans le ticket d'intervention.",
              "Reformuler la demande pour valider la compréhension.",
              "Clore le ticket et planifier le suivi avec l'utilisateur."
            ],
            parts: [
              { id: 'telephone', label: 'Téléphone / prise de contact', shape: 'box', hex: 0x1e293b, size: [0.25, 0.08, 0.18], position: [-1.2, 0.06, 0.6], step: 1 },
              { id: 'carnet', label: "Ticket / carnet de suivi", shape: 'box', hex: 0xf8fafc, size: [0.3, 0.03, 0.22], position: [-0.4, 0.03, 0.7], step: 2 },
              { id: 'casque', label: 'Casque / écoute active', shape: 'torus', hex: 0x6366f1, radius: 0.14, tube: 0.04, position: [0.4, 0.18, 0.6], step: 3 },
              { id: 'ecran', label: 'Validation et clôture du ticket', shape: 'box', hex: 0x0f172a, size: [0.4, 0.28, 0.04], position: [1.2, 0.2, 0.4], step: 4 }
            ]
          }
        }
      ]
    },
    {
      id: 'electricite',
      title: 'Matériel & Câblage PC',
      icon: '💻',
      color: '#f59e0b',
      description: "Alimentation, cartes graphiques et câblage du matériel informatique.",
      modules: [
        {
          id: 'elec-tableau',
          title: "Câbler l'alimentation d'un PC",
          duration: '25 min',
          level: 'Débutant',
          theory: {
            intro: "L'alimentation d'un PC distribue le courant à tous les composants. Un câblage correct est indispensable pour démarrer la machine sans risque.",
            sections: [
              { title: 'Les câbles essentiels', text: "Le câble ATX 24 pins alimente la carte mère, le câble CPU 8 pins alimente le processeur en haut à gauche de la carte mère, et le câble SATA alimente les disques durs et SSD." },
              { title: 'La clé de polarisation', text: "Chaque connecteur possède une clavette qui ne permet de l'insérer que dans un seul sens. Ne forcez jamais : si le connecteur ne rentre pas, retournez-le." },
              { title: 'Le clic de validation', text: "Un connecteur bien enfoncé produit un clic net. Tirez légèrement dessus pour vérifier qu'il est bien verrouillé." }
            ],
            keyPoints: [
              'ATX 24 pins → carte mère, CPU 8 pins → socket processeur, SATA → disque dur.',
              'Ne jamais forcer un connecteur : respecter la clavette de polarisation.',
              'Vérifier chaque connexion par un léger tiraillement.'
            ],
            anim: ['Câble ATX 24 pins', 'Câble CPU 8 pins', 'Câble SATA']
          },
          scenario: {
            type: 'wires',
            backdrop: 'pc',
            title: "Simulateur — Câblage d'alimentation PC",
            camera: [2.2, 1.8, 2.6],
            actionLabels: ['CÂBLER ATX', 'CÂBLER CPU', 'CÂBLER SATA'],
            steps: [
              "Brancher le câble d'alimentation 24 pins ATX sur la carte mère.",
              'Brancher le câble CPU 8 pins en haut à gauche de la carte mère.',
              'Brancher le câble SATA sur le disque dur.'
            ],
            wires: [
              { id: 'atx', label: 'Câble ATX 24 pins', colorName: 'nappe grise', hex: 0x374151, flat: true, home: [-0.9, 0.06, 1.0] },
              { id: 'cpu', label: 'Câble CPU 8 pins', colorName: 'noir', hex: 0x111827, home: [0, 0.06, 1.1] },
              { id: 'sata', label: 'Câble SATA', colorName: 'rouge', hex: 0xdc2626, home: [0.9, 0.06, 1.0] }
            ],
            terminals: [
              { id: 'atx', label: 'Connecteur ATX carte mère', accept: 'atx', position: [0.28, 0.75, -0.58], size: [0.14, 0.2, 0.08] },
              { id: 'cpu', label: 'Connecteur CPU 8 pins', accept: 'cpu', position: [-0.2, 1.05, -0.58], size: [0.12, 0.12, 0.08] },
              { id: 'sata', label: 'Connecteur SATA du disque', accept: 'sata', position: [0.2, 0.28, -0.02], size: [0.1, 0.08, 0.08] }
            ],
            sequence: [
              { wire: 'atx', terminal: 'atx' },
              { wire: 'cpu', terminal: 'cpu' },
              { wire: 'sata', terminal: 'sata' }
            ]
          }
        },
        {
          id: 'elec-prise',
          title: 'Installer une carte graphique',
          duration: '20 min',
          level: 'Intermédiaire',
          theory: {
            intro: "La carte graphique (GPU) se clique dans le slot PCIe x16 de la carte mère, se visse à la bride du boîtier, puis se branche à l'alimentation.",
            sections: [
              { title: 'Le slot PCIe x16', text: "Le slot PCIe x16 est le long connecteur de la carte mère. La carte graphique s'insère avec une pression ferme jusqu'au déclic de la clavette." },
              { title: 'La fixation à la bride', text: "La bride métallique de la carte graphique se visse à l'arrière du boîtier avec une vis : c'est elle qui maintient la carte et évite les faux contacts." },
              { title: 'L\'alimentation PCIe', text: "La plupart des cartes graphiques exigeantes ont un connecteur d'alimentation PCIe 8 pins (parfois 6+2). Sans lui, la carte ne fonctionnera pas ou redémarrera." }
            ],
            keyPoints: [
              "Insérer la carte dans le slot PCIe jusqu'au déclic.",
              "Visser la bride à l'arrière du boîtier.",
              "Brancher l'alimentation PCIe 8 pins si présente."
            ],
            anim: ['Localiser le slot PCIe', 'Insérer la carte GPU', 'Visser la bride', "Brancher l'alim PCIe"]
          },
          scenario: {
            type: 'sequence',
            backdrop: 'pc-gpu',
            title: 'Simulateur — Installation carte graphique',
            camera: [2.2, 1.8, 2.6],
            actionLabels: ['SLOT PCIe', 'INSÉRER GPU', 'VISSER', 'ALIM PCIe'],
            steps: [
              'Localiser le slot PCIe x16 sur la carte mère.',
              'Insérer la carte graphique dans le slot PCIe.',
              'Visser la bride de fixation de la carte graphique.',
              "Brancher l'alimentation PCIe 8 pins sur la carte graphique."
            ],
            parts: [
              { id: 'slot', label: 'Slot PCIe x16', shape: 'box', hex: 0x111827, size: [0.42, 0.07, 0.06], position: [0.05, 0.55, -0.58], step: 1 },
              { id: 'gpu', label: 'Carte graphique', shape: 'box', hex: 0x1f2937, size: [0.5, 0.12, 0.25], position: [0.9, 0.08, 0.8], step: 2, movesOnDone: [-0.85, 0.37, -1.25] },
              { id: 'vis', label: 'Bride de fixation', shape: 'cylinder', hex: 0xcbd5e1, radius: 0.05, height: 0.04, position: [0.42, 0.5, -0.7], step: 3 },
              { id: 'alim', label: 'Alimentation PCIe 8 pins', shape: 'cylinder', hex: 0x111827, radius: 0.05, height: 0.5, position: [-0.9, 0.06, 1.0], step: 4, movesOnDone: [1.2, 0.39, -1.35] }
            ]
          }
        }
      ]
    },
    {
      id: 'reseau',
      title: 'Réseau & Connectivité',
      icon: '🌐',
      color: '#10b981',
      description: "Câblage RJ45, switch et résolution des incidents Wi-Fi.",
      modules: [
        {
          id: 'reseau-cablage',
          title: 'Câbler le switch réseau',
          duration: "25 min",
          level: 'Débutant',
          theory: {
            intro: "Le switch réseau relie les équipements du poste (ordinateur, imprimante, NAS) pour partager la connexion et les ressources.",
            sections: [
              { title: 'Le câble RJ45', text: "Le connecteur RJ45 s'insère dans le port jusqu'au déclic. Les LEDs du switch indiquent la présence d'une liaison active." },
              { title: "L'organisation des ports", text: "On documente quel équipement est branché sur quel port pour faciliter les futurs dépannages." },
              { title: 'Le contrôle des LEDs', text: "Une LED verte fixe ou clignotante confirme la liaison ; une LED éteinte signale un port ou un câble défectueux." }
            ],
            keyPoints: [
              "Enfoncer le RJ45 jusqu'au déclic dans le bon port.",
              "Vérifier les LEDs de liaison après chaque branchement.",
              "Documenter la correspondence port / équipement."
            ],
            anim: ['Poste → port 1', 'Imprimante → port 2', 'NAS → port 3']
          },
          scenario: {
            type: 'wires',
            backdrop: 'reseau',
            title: 'Simulateur — Switch réseau',
            camera: [2.4, 1.9, 2.8],
            actionLabels: ['PORT 1', 'PORT 2', 'PORT 3'],
            steps: [
              "Brancher le câble RJ45 du poste sur le port 1 du switch.",
              "Brancher le câble RJ45 de l'imprimante sur le port 2.",
              "Brancher le câble RJ45 du NAS de sauvegarde sur le port 3."
            ],
            wires: [
              { id: 'pc', label: 'Câble RJ45 du poste', colorName: 'bleu', hex: 0x2563eb, home: [-0.9, 0.06, 1.0] },
              { id: 'imprimante', label: "Câble RJ45 imprimante", colorName: 'gris', hex: 0x64748b, home: [0, 0.06, 1.1] },
              { id: 'nas', label: 'Câble RJ45 du NAS', colorName: 'vert', hex: 0x16a34a, home: [0.9, 0.06, 1.0] }
            ],
            terminals: [
              { id: 'port1', label: 'Port 1 du switch', accept: 'pc', position: [-0.3, 0.08, -0.22], size: [0.12, 0.06, 0.06] },
              { id: 'port2', label: 'Port 2 du switch', accept: 'imprimante', position: [0, 0.08, -0.22], size: [0.12, 0.06, 0.06] },
              { id: 'port3', label: 'Port 3 du switch', accept: 'nas', position: [0.3, 0.08, -0.22], size: [0.12, 0.06, 0.06] }
            ],
            sequence: [
              { wire: 'pc', terminal: 'port1' },
              { wire: 'imprimante', terminal: 'port2' },
              { wire: 'nas', terminal: 'port3' }
            ]
          }
        },
        {
          id: 'reseau-wifi',
          title: "Dépanner le Wi-Fi d'un poste",
          duration: "20 min",
          level: 'Intermédiaire',
          theory: {
            intro: "Un incident Wi-Fi se résout par une méthode : redémarrage de la box, vérification des paramètres du poste, puis test de connexion.",
            sections: [
              { title: 'Redémarrer la box', text: "Un simple redémarrage de la box Internet résout une grande partie des incidents de connectivité." },
              { title: 'Vérifier le poste', text: "Contrôlez que le Wi-Fi est activé sur le poste et qu'il est bien associé au bon réseau." },
              { title: 'Tester et tracer', text: "Testez l'accès à un site web puis documentez l'incident et la résolution dans le ticket." }
            ],
            keyPoints: [
              "Redémarrer la box avant de chercher plus loin.",
              "Vérifier l'activation du Wi-Fi sur le poste.",
              "Tester la connexion puis tracer l'incident."
            ],
            anim: ['Redémarrer la box', 'Vérifier le Wi-Fi', 'Tester le web', 'Tracer le ticket']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'table',
            title: 'Simulateur — Diagnostic Wi-Fi',
            camera: [2.6, 1.9, 3.0],
            actionLabels: ['BOX', 'WIFI', 'TEST WEB', 'TICKET'],
            steps: [
              'Redémarrer la box Internet.',
              "Vérifier que le Wi-Fi est activé sur le poste.",
              "Tester l'accès à un site web.",
              "Documenter l'incident dans le ticket."
            ],
            parts: [
              { id: 'box', label: 'Box Internet', shape: 'box', hex: 0xe2e8f0, size: [0.35, 0.08, 0.25], position: [-1.0, 0.06, 0.5], step: 1 },
              { id: 'portable', label: 'Portable du poste', shape: 'box', hex: 0x1e293b, size: [0.4, 0.03, 0.28], position: [0, 0.03, 0.6], step: 2 },
              { id: 'navigateur', label: 'Test de connexion web', shape: 'box', hex: 0x0f172a, size: [0.35, 0.25, 0.04], position: [1.0, 0.18, 0.4], step: 3 },
              { id: 'carnet', label: "Ticket d'incident réseau", shape: 'box', hex: 0xf8fafc, size: [0.3, 0.03, 0.22], position: [1.0, 0.03, 0.9], step: 4 }
            ]
          }
        }
      ]
    },
    {
      id: 'maintenance',
      title: 'Sauvegarde & Maintenance',
      icon: '💾',
      color: '#8b5cf6',
      description: "Sauvegarde des données et mise à jour des postes du parc.",
      modules: [
        {
          id: 'maintenance-sauvegarde',
          title: "Sauvegarder les données d'un poste",
          duration: "25 min",
          level: 'Débutant',
          theory: {
            intro: "Avant toute intervention risquée sur un poste, la sauvegarde des données est une étape obligatoire du technicien de proximité.",
            sections: [
              { title: 'Le disque dur externe', text: "Branchez un disque dur externe fiable sur le poste pour réceptionner la sauvegarde." },
              { title: "L'outil de sauvegarde", text: "Lancez l'outil de sauvegarde et suivez la progression jusqu'à la fin du processus." },
              { title: 'La vérification', text: "Vérifiez que la sauvegarde est terminée et lisible avant de ranger le matériel et de clôturer le ticket." }
            ],
            keyPoints: [
              "Ne jamais intervenir sans sauvegarde préalable des données.",
              "Vérifier que la sauvegarde est complète et lisible.",
              "Clôturer le ticket une fois le matériel rangé."
            ],
            anim: ['Brancher le disque', 'Lancer la sauvegarde', 'Vérifier', 'Clôturer le ticket']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'table',
            title: 'Simulateur — Sauvegarde de données',
            camera: [2.6, 1.9, 3.0],
            actionLabels: ['DISQUE', 'SAUVEGARDE', 'VÉRIF', 'TICKET'],
            steps: [
              "Brancher le disque dur externe sur le poste.",
              "Lancer l'outil de sauvegarde des données.",
              "Vérifier que la sauvegarde est terminée et lisible.",
              "Ranger le matériel et clôturer le ticket."
            ],
            parts: [
              { id: 'disque', label: 'Disque dur externe', shape: 'box', hex: 0x334155, size: [0.35, 0.08, 0.25], position: [-1.0, 0.06, 0.6], step: 1 },
              { id: 'logiciel', label: 'Outil de sauvegarde (portable)', shape: 'box', hex: 0x1e293b, size: [0.4, 0.03, 0.28], position: [0, 0.03, 0.6], step: 2 },
              { id: 'ecran', label: 'Vérification de la sauvegarde', shape: 'box', hex: 0x0f172a, size: [0.4, 0.28, 0.04], position: [1.0, 0.2, 0.4], step: 3 },
              { id: 'carnet', label: 'Clôture du ticket', shape: 'box', hex: 0xf8fafc, size: [0.3, 0.03, 0.22], position: [-0.5, 0.03, 1.0], step: 4 }
            ]
          }
        },
        {
          id: 'maintenance-miseajour',
          title: 'Mettre à jour les postes du parc',
          duration: "20 min",
          level: 'Intermédiaire',
          theory: {
            intro: "La mise à jour des postes du parc améliore la sécurité et les performances, à condition de suivre une procédure stricte.",
            sections: [
              { title: 'Sauvegarder avant tout', text: "Une mise à jour peut échouer : sauvegardez toujours les données avant de lancer les mises à jour système." },
              { title: 'Installer puis redémarrer', text: "Installez les mises à jour puis redémarrez le poste via le bouton d'alimentation pour finaliser." },
              { title: 'Vérifier le poste', text: "Après redémarrage, vérifiez que le poste fonctionne correctement avant de le rendre à l'utilisateur." }
            ],
            keyPoints: [
              "Sauvegarder les données avant chaque mise à jour.",
              "Redémarrer pour finaliser l'installation.",
              "Vérifier le poste avant de le restituer."
            ],
            anim: ['Sauvegarder', 'Installer les mises à jour', 'Redémarrer', 'Vérifier le poste']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'pc',
            title: "Simulateur — Maintenance d'un poste",
            camera: [2.2, 1.8, 2.6],
            actionLabels: ['SAUVEGARDE', 'MISES À JOUR', 'REDÉMARRAGE', 'VÉRIF'],
            steps: [
              'Sauvegarder les données avant la mise à jour.',
              'Installer les mises à jour système.',
              "Redémarrer le poste.",
              'Vérifier le bon fonctionnement du poste.'
            ],
            parts: [
              { id: 'disque', label: 'Sauvegarde préalable', shape: 'box', hex: 0x334155, size: [0.35, 0.08, 0.25], position: [-1.1, 0.06, 0.9], step: 1 },
              { id: 'maj', label: 'Mises à jour système', shape: 'box', hex: 0x6366f1, size: [0.35, 0.25, 0.04], position: [0, 0.2, 1.0], step: 2 },
              { id: 'bouton', label: "Bouton d'alimentation (redémarrage)", shape: 'cylinder', hex: 0xdc2626, radius: 0.05, height: 0.04, position: [0.3, 1.3, 0.1], step: 3 },
              { id: 'ecran', label: 'Vérification du poste', shape: 'box', hex: 0x0f172a, size: [0.4, 0.28, 0.04], position: [1.1, 0.2, 0.6], step: 4 }
            ]
          }
        }
      ]
    },
  ];

  /** Retourne une formation par son identifiant. */
  function getFormation(id) {
    return formations.find(function (f) { return f.id === id; }) || null;
  }

  /** Retourne { module, formation } pour un identifiant de module. */
  function getModule(id) {
    for (const f of formations) {
      const m = f.modules.find(function (mod) { return mod.id === id; });
      if (m) return { module: m, formation: f };
    }
    return null;
  }

  /** Liste plate de tous les modules du catalogue. */
  function allModules() {
    const out = [];
    formations.forEach(function (f) {
      f.modules.forEach(function (m) { out.push({ module: m, formation: f }); });
    });
    return out;
  }

  return { formations: formations, getFormation: getFormation, getModule: getModule, allModules: allModules };
})();

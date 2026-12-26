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
      id: 'electricite',
      title: 'Informatique & Électricité',
      icon: '💻',
      color: '#f59e0b',
      description: "Montage et câblage de PC : alimentation, carte graphique, prises et équipements connectés.",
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
      id: 'mecanique',
      title: 'Mécanique Automobile',
      icon: '🔧',
      color: '#0ea5e9',
      description: "Entretien courant : vidange, filtres, freins. Apprenez les gestes d'atelier dans le bon ordre.",
      modules: [
        {
          id: 'meca-filtre',
          title: 'Démonter un filtre à huile',
          duration: '30 min',
          level: 'Débutant',
          theory: {
            intro: "Le filtre à huile retient les impuretés du circuit de lubrification. Son remplacement fait partie de la vidange régulière du moteur.",
            sections: [
              { title: 'Pourquoi remplacer le filtre ?', text: "Un filtre saturé laisse passer les particules abrasives qui usent prématurément le moteur. On le change à chaque vidange, idéalement moteur tiède." },
              { title: 'Vérifier le joint', text: "Le joint en caoutchouc du nouveau filtre doit être propre et légèrement huilé. Sur l'ancien filtre, un joint resté collé au bloc est une erreur classique qui provoque une fuite." },
              { title: 'Contrôle final', text: "Après remontage, vérifiez le bouchon de vidange et faites le niveau d'huile avant de démarrer le moteur." }
            ],
            keyPoints: [
              'Moteur tiède pour une vidange plus facile.',
              'Retirer le vieux joint s\'il reste collé au bloc.',
              'Huiler le joint du nouveau filtre avant vissage.'
            ],
            anim: ['Ouvrir le capot', 'Retirer le filtre', 'Vérifier le joint', 'Contrôler le bouchon']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'engine',
            title: 'Simulateur — Bloc moteur',
            camera: [3.4, 2.8, 4.4],
            steps: [
              'Ouvrir le capot pour accéder au bloc moteur.',
              'Localiser et retirer le filtre à huile.',
              'Vérifier l\'état du joint d\'étanchéité.',
              'Contrôler le bouchon de vidange et le niveau d\'huile.'
            ],
            parts: [
              { id: 'capot', label: 'Capot', shape: 'box', hex: 0x94a3b8, size: [1.8, 0.25, 1.3], position: [0, 1.5, 0], step: 1, movesOnDone: [0, 0.8, -0.8] },
              { id: 'filtre', label: 'Filtre à huile', shape: 'cylinder', hex: 0x334155, radius: 0.28, height: 0.6, position: [1.0, 0.85, 0.85], step: 2, movesOnDone: [0.9, -0.3, 1.0] },
              { id: 'joint', label: 'Joint du filtre', shape: 'torus', hex: 0xf59e0b, radius: 0.18, tube: 0.05, position: [0.9, 1.2, 0.5], step: 3, visibleFromStep: 3 },
              { id: 'bouchon', label: 'Bouchon de vidange', shape: 'cylinder', hex: 0x64748b, radius: 0.12, height: 0.1, position: [-1.0, 0.35, 0.85], step: 4 }
            ]
          }
        },
        {
          id: 'meca-freins',
          title: 'Remplacer des plaquettes de frein',
          duration: '35 min',
          level: 'Intermédiaire',
          theory: {
            intro: "Les plaquettes de frein s'usent avec le temps. Les remplacer à temps garantit des distances de freinage courtes et sûres.",
            sections: [
              { title: 'Accéder au système de freinage', text: "La roue doit être démontée pour accéder à l'étrier. Travaillez véhicule stabilisé, cale et frein de parking serré." },
              { title: 'Sens de montage', text: "Les plaquettes neuves ont un sens de montage : la face avec le témoin d'usure doit être positionnée du bon côté. Une plaquette à l'envers ne frottuera pas correctement sur le disque." }
            ],
            keyPoints: [
              'Véhicule stabilisé et roue calée avant démontage.',
              'Ne jamais appuyer sur la pédale de frein étrier retiré.',
              'Respecter le sens de montage des plaquettes neuves.'
            ],
            anim: ['Démonter la roue', 'Retirer l\'étrier', 'Extraire les plaquettes', 'Installer le neuf']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'wheel',
            title: 'Simulateur — Frein à disque',
            camera: [3.2, 2.6, 4.6],
            steps: [
              'Démonter la roue pour accéder au système de freinage.',
              'Retirer l\'étrier en le désolidarisant de son support.',
              'Extraire les plaquettes usées de l\'étrier.',
              'Installer les nouvelles plaquettes en respectant le sens de montage.'
            ],
            parts: [
              { id: 'roue', label: 'Roue', shape: 'torus', hex: 0x1f2937, radius: 0.9, tube: 0.22, position: [0, 1.2, 0], step: 1, movesOnDone: [-2.2, 0, 0.6] },
              { id: 'etrier', label: 'Étrier de frein', shape: 'box', hex: 0xb91c1c, size: [0.5, 0.7, 0.35], position: [0.85, 1.2, 0.25], step: 2 },
              { id: 'plaq-usees', label: 'Plaquettes usées', shape: 'box', hex: 0x57534e, size: [0.4, 0.5, 0.08], position: [0.85, 1.2, 0.5], step: 3 },
              { id: 'plaq-neuves', label: 'Nouvelles plaquettes', shape: 'box', hex: 0x16a34a, size: [0.4, 0.5, 0.08], position: [-1.5, 0.25, 1.0], step: 4 }
            ]
          }
        }
      ]
    },
    {
      id: 'patisserie',
      title: 'Pâtisserie / Cuisine',
      icon: '👩‍🍳',
      color: '#ec4899',
      description: "Techniques de base en pâtisserie : tempérage du chocolat, pâtes et émulsions réussies à chaque fois.",
      modules: [
        {
          id: 'pat-chocolat',
          title: 'Tempérer du chocolat',
          duration: '30 min',
          level: 'Intermédiaire',
          theory: {
            intro: "Le tempérage cristallise les beurres de cacao du chocolat pour obtenir un fini brillant et une cassure nette. C'est une technique de précision, guidée par la température.",
            sections: [
              { title: 'La courbe de température', text: "On fait fondre le chocolat à 58 °C (chocolat noir), on le refroidit à 27 °C en le versant sur marbre, puis on l'homogénéise à 31–32 °C en y remettant le tiers réservé." },
              { title: 'Pourquoi le marbre ?', text: "La table en marbre absorbe la chaleur et refroidit rapidement la masse de chocolat, ce qui favorise la formation de cristaux stables." },
              { title: 'Contrôle au thermomètre', text: "La température finale de 31–32 °C garantit une cristallisation stable : le chocolat durcit en quelques minutes et se détache facilement du moule." }
            ],
            keyPoints: [
              'Fondre à 58 °C, refroidir à 27 °C, homogénéiser à 31–32 °C.',
              'Réserver un tiers du chocolat avant de le verser sur le marbre.',
              'Trop chaud = fini terne ; trop froid = chocolat gras.'
            ],
            anim: ['Fondre à 58 °C', 'Refroidir sur marbre', 'Homogénéiser', 'Viser 31–32 °C'],
            gaugeNote: true
          },
          scenario: {
            type: 'sequence',
            backdrop: 'table',
            title: 'Simulateur — Plan de travail pâtisserie',
            camera: [3, 2.6, 4],
            gauge: { label: 'Température du chocolat', unit: '°C', values: [58, 27, 31.5, 31.5], target: '31–32 °C' },
            steps: [
              'Faire fondre le chocolat au bain-marie jusqu\'à 58 °C.',
              'Verser les 2/3 sur la table en marbre pour refroidir à 27 °C.',
              'Remettre le 1/3 restant et homogénéiser avec la spatule.',
              'Contrôler la température avec le thermomètre : vise 31–32 °C.'
            ],
            parts: [
              { id: 'casserole', label: 'Casserole (bain-marie)', shape: 'cylinder', hex: 0x94a3b8, radius: 0.45, height: 0.4, position: [-1.0, 0.3, 0], step: 1 },
              { id: 'marbre', label: 'Table en marbre', shape: 'box', hex: 0xe2e8f0, size: [0.9, 0.06, 0.7], position: [0.1, 0.05, 0.3], step: 2 },
              { id: 'spatule', label: 'Spatule', shape: 'box', hex: 0xf59e0b, size: [0.08, 0.05, 0.6], position: [1.1, 0.08, 0.4], step: 3 },
              { id: 'thermometre', label: 'Thermomètre', shape: 'cylinder', hex: 0xdc2626, radius: 0.05, height: 0.5, position: [1.1, 0.35, -0.5], step: 4 }
            ]
          }
        },
        {
          id: 'pat-pate',
          title: 'Réussir une pâte à crêpes',
          duration: '20 min',
          level: 'Débutant',
          theory: {
            intro: "Une bonne pâte à crêpes repose sur l'ordre d'incorporation des ingrédients et un pétrissage doux qui préserve le moelleux.",
            sections: [
              { title: 'Ordre d\'incorporation', text: "La farine d'abord dans le saladier, puis les œufs un à un en mélangeant au fouet, enfin le lait progressivement pour éviter les grumeaux." },
              { title: 'Le repos de la pâte', text: "Laissez reposer la pâte 30 minutes au frais : la farine s'hydrate complètement et les crêpes seront plus souples." }
            ],
            keyPoints: [
              'Mélanger au fouet, jamais au robot à pleine vitesse.',
              'Laisser reposer la pâte 30 min au réfrigérateur.',
              'Une pâte lisse et fluide = crêpes réussies.'
            ],
            anim: ['Verser la farine', 'Ajouter les œufs', 'Incorporer le lait', 'Pétrir doucement']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'table',
            title: 'Simulateur — Plan de travail pâtisserie',
            camera: [3, 2.6, 4],
            steps: [
              'Verser la farine dans le saladier.',
              'Ajouter les œufs un à un en mélangeant.',
              'Incorporer le lait progressivement.',
              'Pétrir à vitesse lente jusqu\'à obtenir une pâte lisse.'
            ],
            parts: [
              { id: 'farine', label: 'Farine', shape: 'box', hex: 0xf8fafc, size: [0.5, 0.7, 0.35], position: [-1.1, 0.4, 0], step: 1 },
              { id: 'oeufs', label: 'Œufs', shape: 'sphere', hex: 0xfde68a, radius: 0.16, position: [-0.3, 0.18, 0.4], step: 2 },
              { id: 'lait', label: 'Lait', shape: 'cylinder', hex: 0xbfdbfe, radius: 0.14, height: 0.5, position: [0.5, 0.3, 0], step: 3 },
              { id: 'spatule', label: 'Spatule / pétrissage', shape: 'box', hex: 0xf59e0b, size: [0.08, 0.05, 0.6], position: [1.2, 0.08, 0.3], step: 4 }
            ]
          }
        }
      ]
    },
    {
      id: 'soins',
      title: 'Soins Esthétiques / Coiffure',
      icon: '💇',
      color: '#8b5cf6',
      description: "Diagnostic capillaire, soins ciblés et pose de vernis : des gestes précis pour un résultat professionnel.",
      modules: [
        {
          id: 'soins-diagnostic',
          title: 'Diagnostic capillaire et soin',
          duration: '25 min',
          level: 'Débutant',
          theory: {
            intro: "Un soin capillaire efficace commence par un diagnostic précis du cuir chevelu et de la fibre. Le produit se choisit ensuite selon la zone à traiter.",
            sections: [
              { title: 'Observer avant d\'appliquer', text: "Avec la loupe, examinez la racine (sécheresse, pellicules) et la fibre (longueurs et pointes). Le diagnostic détermine le protocole de soin." },
              { title: 'Traiter zone par zone', text: "Racines, longueurs puis pointes : chaque zone a ses besoins. Les pointes, souvent les plus abîmées, méritent une attention particulière." }
            ],
            keyPoints: [
              'Toujours diagnostiquer avant d\'appliquer un produit.',
              'Adapter le soin à chaque zone : racines, longueurs, pointes.',
              'Rincer abondamment et sécher avec une serviette propre.'
            ],
            anim: ['Diagnostiquer à la loupe', 'Soin racines', 'Soin longueurs', 'Soin pointes', 'Rincer']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'vanity',
            title: 'Simulateur — Poste de soin capillaire',
            camera: [2.8, 2.4, 3.8],
            steps: [
              'Observer le cuir chevelu et la fibre avec la loupe.',
              'Appliquer le soin sur les racines.',
              'Répartir le soin sur les longueurs.',
              'Traiter les pointes en priorité.',
              'Rincer et sécher avec la serviette.'
            ],
            parts: [
              { id: 'loupe', label: 'Loupe de diagnostic', shape: 'torus', hex: 0x6366f1, radius: 0.16, tube: 0.04, position: [-1.1, 0.35, 0.4], step: 1 },
              { id: 'racines', label: 'Soin racines', shape: 'cylinder', hex: 0xdc2626, radius: 0.1, height: 0.35, position: [-0.45, 0.25, 0.6], step: 2 },
              { id: 'longueurs', label: 'Soin longueurs', shape: 'cylinder', hex: 0x2563eb, radius: 0.1, height: 0.35, position: [0.15, 0.25, 0.6], step: 3 },
              { id: 'pointes', label: 'Soin pointes', shape: 'cylinder', hex: 0x16a34a, radius: 0.1, height: 0.35, position: [0.75, 0.25, 0.6], step: 4 },
              { id: 'serviette', label: 'Serviette (rinçage)', shape: 'box', hex: 0xf8fafc, size: [0.5, 0.08, 0.35], position: [1.35, 0.08, 0.2], step: 5 }
            ]
          }
        },
        {
          id: 'soins-manucure',
          title: 'Réaliser une pose de vernis',
          duration: '20 min',
          level: 'Débutant',
          theory: {
            intro: "Une pose de vernis durable tient à la préparation de l'ongle et au respect de l'ordre des couches : dissolvant, lime, base, couleur, top coat.",
            sections: [
              { title: 'Préparer l\'ongle', text: "Retirez l'ancien vernis au dissolvant puis limez dans une seule direction pour éviter de fragiliser l'ongle." },
              { title: 'Les trois couches', text: "La base coat protège l'ongle et fait adhérer la couleur. Le vernis couleur s'applique en fine couche. Le top coat scelle le tout pour brillance et tenue." }
            ],
            keyPoints: [
              'Limer toujours dans la même direction.',
              'Appliquer des couches fines pour un séchage rapide.',
              'Terminer obligatoirement par un top coat.'
            ],
            anim: ['Dissolvant', 'Limer', 'Base coat', 'Vernis couleur', 'Top coat']
          },
          scenario: {
            type: 'sequence',
            backdrop: 'vanity',
            title: 'Simulateur — Poste de manucure',
            camera: [2.8, 2.4, 3.8],
            steps: [
              'Retirer l\'ancien vernis avec le dissolvant.',
              'Limer les ongles en une seule direction.',
              'Appliquer une couche de base protectrice.',
              'Poser une fine couche de vernis couleur.',
              'Finir avec le top coat pour la brillance et la tenue.'
            ],
            parts: [
              { id: 'dissolvant', label: 'Dissolvant', shape: 'cylinder', hex: 0xa855f7, radius: 0.1, height: 0.35, position: [-1.1, 0.25, 0.4], step: 1 },
              { id: 'lime', label: 'Lime à ongles', shape: 'box', hex: 0xf59e0b, size: [0.06, 0.04, 0.5], position: [-0.5, 0.06, 0.5], step: 2 },
              { id: 'base', label: 'Base coat', shape: 'cylinder', hex: 0xf8fafc, radius: 0.1, height: 0.35, position: [0.1, 0.25, 0.5], step: 3 },
              { id: 'vernis', label: 'Vernis couleur', shape: 'cylinder', hex: 0xdc2626, radius: 0.1, height: 0.35, position: [0.7, 0.25, 0.5], step: 4 },
              { id: 'topcoat', label: 'Top coat', shape: 'cylinder', hex: 0x6366f1, radius: 0.1, height: 0.35, position: [1.3, 0.25, 0.5], step: 5 }
            ]
          }
        }
      ]
    }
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

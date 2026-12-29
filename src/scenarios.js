/* ============================================================
   Skill & You — Scénarios 3D liés aux cours
   Chaque scénario définit : état matériel initial, étapes guidées
   (actions INSTALL / REMOVE / CABLE / POWER / CMD / BENCH),
   objectifs vérifiables sur le moteur pcEngine, et checklist.
   ============================================================ */

function resetEngineCommon(e) {
  e.state.booted = false;
  e.state.postCode = null;
  e.state.postLog = [];
  e.state.benchmarkScore = null;
  e.state.benchmarkRunning = false;
  e.state.memtestOk = false;
  e.state.diskOk = false;
  e.state.commandsRun = [];
  e.state.networkIp = null;
  e.state.cpu.tempC = 32;
  e.state.cpu.throttling = false;
}

export const SCENARIOS = {
  /* ---------- 02530GR001SY / 02530AE001 : Montage & identification ---------- */
  montage: {
    id: 'montage',
    label: 'Montage & identification composants PC',
    courseCodes: ['02530GR001SY', '02530AE001'],
    pdf: '02530GR001SY.PDF',
    brief: "Installez la RAM et la carte graphique, branchez les câbles puis vérifiez le POST.",
    setup: function (e) {
      resetEngineCommon(e);
      e.state.ram = [];
      e.state.gpu.installed = false;
      e.state.gpu.powerCable = false;
      e.state.psu.atxConnected = false;
      e.state.sataConnected = false;
    },
    steps: [
      { id: 'install-ram', action: 'INSTALL', label: 'Installer la barrette RAM 4 Go', apply: function (e) { return e.installRam(4); } },
      { id: 'install-gpu', action: 'INSTALL', label: 'Installer la carte graphique PCIe', apply: function (e) { return e.installGpu(); } },
      { id: 'cable-atx', action: 'CABLE', label: "Brancher l'alimentation ATX 24 pins", apply: function (e) { return e.connectAtx(); } },
      { id: 'cable-gpu', action: 'CABLE', label: "Brancher l'alimentation PCIe du GPU", apply: function (e) { return e.connectGpuPower(); } },
      { id: 'cable-sata', action: 'CABLE', label: 'Brancher le SSD (SATA)', apply: function (e) { return e.connectSata(); } },
      { id: 'boot', action: 'POWER', label: 'Démarrer et vérifier le POST', apply: function (e) { return e.powerOn(); } },
      { id: 'benchmark', action: 'BENCH', command: 'benchmark', label: 'Lancer le benchmark 3D' }
    ],
    objectives: [
      { key: 'ram', label: 'RAM ≥ 4 Go installée', test: function (e) { return e.totalRamGB() >= 4; } },
      { key: 'gpu', label: 'GPU installé & alimenté', test: function (e) { return e.state.gpu.installed && e.state.gpu.powerCable; } },
      { key: 'boot', label: 'POST / Boot OS OK', test: function (e) { return e.state.booted; } },
      { key: 'bench', label: 'Benchmark réalisé', test: function (e) { return e.state.benchmarkScore !== null; } }
    ],
    checklist: [
      "Identifier les composants d'un PC fixe",
      'Respecter les slots RAM / PCIe',
      'Brancher ATX, PCIe et SATA',
      'Vérifier les codes POST'
    ]
  },

  /* ---------- 02534GR041 / 02534AE001 : Diagnostic panne matérielle ---------- */
  diagnostic: {
    id: 'diagnostic',
    label: 'Diagnostic panne matérielle (pas d\'affichage)',
    courseCodes: ['02534GR041', '02534AE001'],
    pdf: '02534GR041.PDF',
    brief: "Le PC s'allume sans affichage : barrette RAM mal insérée et alimentation GPU manquante. Diagnostiquer puis réparer.",
    setup: function (e) {
      resetEngineCommon(e);
      e.state.ram = [{ sizeGB: 8, seated: false }]; // barrette mal insérée
      e.state.gpu.installed = true;
      e.state.gpu.powerCable = false;               // Missing GPU power
      e.state.psu.atxConnected = true;
      e.state.sataConnected = true;
    },
    steps: [
      { id: 'remove-ram', action: 'REMOVE', label: 'Retirer la barrette mal insérée', apply: function (e) { return e.removeRam(); } },
      { id: 'install-ram', action: 'INSTALL', label: 'Installer une barrette 4 Go bien enfoncée', apply: function (e) { return e.installRam(4); } },
      { id: 'cable-gpu', action: 'CABLE', label: "Brancher l'alimentation PCIe du GPU", apply: function (e) { return e.connectGpuPower(); } },
      { id: 'boot', action: 'POWER', label: 'Démarrer et vérifier le POST', apply: function (e) { return e.powerOn(); } },
      { id: 'memtest', action: 'CMD', command: 'memtest', label: 'Vérifier la mémoire au Terminal (memtest)' },
      { id: 'benchmark', action: 'BENCH', command: 'benchmark', label: 'Lancer le diagnostic / benchmark' }
    ],
    objectives: [
      { key: 'ram', label: 'RAM ≥ 4 Go bien insérée', test: function (e) { return e.totalRamGB() >= 4 && e.ramSeatedOk(); } },
      { key: 'gpu', label: 'Alimentation GPU branchée', test: function (e) { return e.state.gpu.installed && e.gpuPowerOk(); } },
      { key: 'boot', label: 'POST / Boot OS OK', test: function (e) { return e.state.booted; } },
      { key: 'memtest', label: 'Mémoire validée (memtest)', test: function (e) { return e.state.memtestOk; } },
      { key: 'bench', label: 'Benchmark réalisé', test: function (e) { return e.state.benchmarkScore !== null; } }
    ],
    checklist: [
      'Méthodologie de base du diagnostic',
      'Lire les codes POST',
      'Câblage PCIe du GPU',
      'Test memtest au Terminal'
    ]
  },

  /* ---------- 02531GR008 / 02531GR010 : Dépannage OS & diagnostic ---------- */
  os: {
    id: 'os',
    label: 'Dépannage OS & diagnostic Terminal',
    courseCodes: ['02531GR008', '02531GR010'],
    pdf: '02531GR008.PDF',
    brief: "Le PC ne boote pas : le SSD n'est pas détecté. Utilisez le Terminal Diag (sysinfo, diskcheck, memtest) puis le benchmark.",
    setup: function (e) {
      resetEngineCommon(e);
      e.state.ram = [{ sizeGB: 8, seated: true }];
      e.state.gpu.installed = true;
      e.state.gpu.powerCable = true;
      e.state.psu.atxConnected = true;
      e.state.sataConnected = false; // SSD non détecté
    },
    steps: [
      { id: 'sysinfo', action: 'CMD', command: 'sysinfo', label: 'Observer le système au Terminal (sysinfo)' },
      { id: 'cable-sata', action: 'CABLE', label: 'Rebrancher le câble SATA du SSD', apply: function (e) { return e.connectSata(); } },
      { id: 'boot', action: 'POWER', label: 'Redémarrer le PC', apply: function (e) { return e.powerOn(); } },
      { id: 'memtest', action: 'CMD', command: 'memtest', label: 'Vérifier la mémoire (memtest)' },
      { id: 'diskcheck', action: 'CMD', command: 'diskcheck', label: 'Vérifier le disque (diskcheck)' },
      { id: 'benchmark', action: 'BENCH', command: 'benchmark', label: 'Lancer le benchmark' }
    ],
    objectives: [
      { key: 'sysinfo', label: 'Diagnostic consulté (sysinfo)', test: function (e) { return e.state.commandsRun.indexOf('sysinfo') !== -1; } },
      { key: 'disk', label: 'Disque détecté (diskcheck)', test: function (e) { return e.state.diskOk; } },
      { key: 'mem', label: 'Mémoire validée (memtest)', test: function (e) { return e.state.memtestOk; } },
      { key: 'bench', label: 'Benchmark réalisé', test: function (e) { return e.state.benchmarkScore !== null; } }
    ],
    checklist: [
      'Dépanner Windows 11 / Linux Ubuntu',
      'Commandes de diagnostic du Terminal',
      'Câble SATA et détection du disque',
      'Benchmark de validation'
    ]
  }
};

export function getScenario(id) {
  return SCENARIOS[id] || SCENARIOS.montage;
}

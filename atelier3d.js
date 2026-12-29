/* ============================================================
   Skill & You — Atelier 3D PC & OS (ES module lazy-loadé)
   Chargé uniquement à l'ouverture de l'atelier via import() dynamique :
   Three.js n'est donc pas téléchargé sur l'accueil du portail.
   Contient : scène PBR/PMREM, modèles procéduraux, moteur matériel
   pcEngine, écran OS (4 onglets), scénarios liés aux cours, HUD.
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from './vendor/addons/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';
import { EffectComposer } from './vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from './vendor/addons/postprocessing/ShaderPass.js';
import { SSAOPass } from './vendor/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from './vendor/addons/postprocessing/UnrealBloomPass.js';
import { GammaCorrectionShader } from './vendor/addons/shaders/GammaCorrectionShader.js';
import { buildDetailedCase } from './pc-model.js';

/* ============================================================
   Skill & You — Moteur matériel PC & OS (logique pure, ES module)
   Simule : compatibilité RAM, alimentation (watts), câbles,
   température / throttling, codes POST/BIOS, commandes de
   diagnostic et brouillon de ticket. Aucune dépendance Three.js.
   ============================================================ */
function createPCEngine(scenario) {
  const state = {
    ram: [],                                  // [{ sizeGB, seated }]
    gpu: { installed: false, powerCable: false },
    cpu: { tempC: 32, throttling: false },
    psu: { watts: 450, atxConnected: false },
    sataConnected: false,
    booted: false,
    postCode: null,
    postLog: [],
    bootOrder: 'SSD 480Go',
    xmpEnabled: false,
    networkIp: null,
    memtestOk: false,
    diskOk: false,
    benchmarkScore: null,
    benchmarkRunning: false,
    commandsRun: [],
    ticketCreated: false,
    errors: []
  };

  function totalRamGB() {
    return state.ram.filter(function (r) { return r.seated; })
      .reduce(function (sum, r) { return sum + r.sizeGB; }, 0);
  }

  function ramSeatedOk() {
    return state.ram.length > 0 && state.ram.every(function (r) { return r.seated; });
  }

  function gpuPowerOk() {
    return !state.gpu.installed || state.gpu.powerCable;
  }

  /** Statut PC affiché dans le HUD (codes de la référence). */
  function getStatus() {
    if (!state.psu.atxConnected) return { code: 'incomplete', label: 'Incomplete case', ok: false };
    if (state.gpu.installed && !state.gpu.powerCable) return { code: 'gpu-power', label: 'Missing GPU power', ok: false };
    if (totalRamGB() < 4) return { code: 'ram-low', label: 'RAM < 4 GB', ok: false };
    if (!state.sataConnected) return { code: 'disk', label: 'Disque non détecté', ok: false };
    if (!state.booted) return { code: 'ready', label: 'Prêt au démarrage (POWER)', ok: false };
    if (state.benchmarkScore === null) return { code: 'boot-ok', label: 'Boot OK', ok: true };
    return { code: 'validated', label: 'Validé ✓', ok: true };
  }

  function installRam(sizeGB) {
    if (state.ram.length >= 2) return { ok: false, message: 'Deux slots RAM sont déjà occupés' };
    state.ram.push({ sizeGB: sizeGB, seated: true });
    state.memtestOk = false;
    return { ok: true, message: 'Barrette RAM ' + sizeGB + ' Go installée' };
  }

  function removeRam() {
    if (!state.ram.length) return { ok: false, message: 'Aucune barrette RAM à retirer' };
    state.ram = [];
    state.memtestOk = false;
    return { ok: true, message: 'Barrette RAM retirée' };
  }

  function installGpu() {
    if (state.gpu.installed) return { ok: false, message: 'Carte graphique déjà installée' };
    state.gpu.installed = true;
    return { ok: true, message: 'Carte graphique PCIe installée' };
  }

  function connectGpuPower() {
    if (!state.gpu.installed) return { ok: false, message: "Installez d'abord la carte graphique" };
    state.gpu.powerCable = true;
    return { ok: true, message: 'Alimentation PCIe du GPU branchée' };
  }

  function connectAtx() {
    state.psu.atxConnected = true;
    return { ok: true, message: 'Alimentation ATX 24 pins branchée (' + state.psu.watts + ' W)' };
  }

  function connectSata() {
    state.sataConnected = true;
    state.diskOk = false;
    return { ok: true, message: 'Câble SATA du SSD branché' };
  }

  /** Démarrage + auto-test POST : retourne le résultat détaillé. */
  function powerOn() {
    const failures = [];
    if (!state.psu.atxConnected) failures.push('Alimentation ATX non branchée');
    if (!state.ram.length || !ramSeatedOk()) failures.push('Barrette RAM mal insérée');
    else if (totalRamGB() < 4) failures.push('RAM < 4 Go');
    if (state.gpu.installed && !state.gpu.powerCable) failures.push('Alimentation PCIe du GPU manquante');
    if (!state.sataConnected) failures.push('Disque SSD non détecté (SATA)');

    if (failures.length) {
      state.booted = false;
      state.postCode = 'ERR';
      state.postLog = failures.map(function (f) { return '[POST] ' + f; });
      state.errors = state.errors.concat(failures);
      return { ok: false, code: 'POST_ERR', message: failures.join(' · ') };
    }

    state.booted = true;
    state.postCode = '00';
    state.postLog = ['[POST] Mémoire OK (' + totalRamGB() + ' Go)', '[POST] Stockage OK', '[POST] Boot OS … OK'];
    state.networkIp = '192.168.1.50';
    state.cpu.tempC = 45;
    return { ok: true, code: '00', message: 'POST OK — Boot OS réussi' };
  }

  function setBootOrder(order) {
    state.bootOrder = order;
    return { ok: true, message: 'Ordre de boot : ' + order };
  }

  function setXMP(on) {
    if (!on) { state.xmpEnabled = false; return { ok: true, message: 'XMP désactivé' }; }
    if (totalRamGB() < 4) return { ok: false, message: 'XMP nécessite au moins 4 Go de RAM' };
    state.xmpEnabled = true;
    state.cpu.tempC += 5;
    return { ok: true, message: 'Profil XMP activé' };
  }

  /** Commandes du Terminal Diag. Retourne { ok, lines, action? }. */
  function runCommand(raw) {
    const cmd = String(raw || '').trim().toLowerCase();
    if (!cmd) return { ok: true, lines: [] };
    state.commandsRun.push(cmd);

    if (cmd === 'help') {
      return { ok: true, lines: [
        'Commandes disponibles :',
        '  help       — cette aide',
        '  sysinfo    — informations UEFI / matériel',
        '  memtest    — test de la mémoire RAM',
        '  diskcheck  — détection du disque (SATA)',
        '  ipconfig   — configuration réseau (aussi : ip a)',
        '  benchmark  — lancer le benchmark 3D',
        '  clear      — effacer le terminal'
      ] };
    }
    if (cmd === 'sysinfo') {
      const bios = getBiosInfo();
      return { ok: true, lines: [
        '=== SYSINFO (UEFI) ===',
        'RAM détectée : ' + bios.ramGB + ' Go' + (bios.ramSeated ? '' : ' (contact incomplet)'),
        'GPU : ' + bios.gpu,
        'Alimentation : ' + state.psu.watts + ' W — ATX ' + (state.psu.atxConnected ? 'branchée' : 'NON branchée'),
        'Stockage : ' + bios.storage,
        'Ordre de boot : ' + state.bootOrder,
        'XMP : ' + (state.xmpEnabled ? 'activé' : 'désactivé'),
        'Température CPU : ' + Math.round(state.cpu.tempC) + ' °C'
      ] };
    }
    if (cmd === 'memtest') {
      if (!state.ram.length || !ramSeatedOk()) {
        return { ok: false, lines: ['ERREUR : barrette RAM mal insérée ou absente'] };
      }
      if (totalRamGB() < 4) {
        return { ok: false, lines: ['ERREUR : RAM < 4 Go (' + totalRamGB() + ' Go détectés)'] };
      }
      state.memtestOk = true;
      return { ok: true, lines: ['Memtest OK : ' + totalRamGB() + ' Go détectés, aucune erreur'] };
    }
    if (cmd === 'diskcheck') {
      if (!state.sataConnected) {
        return { ok: false, lines: ['ERREUR : aucun disque détecté — vérifier le câble SATA'] };
      }
      state.diskOk = true;
      return { ok: true, lines: ['SSD 480Go détecté — SMART OK'] };
    }
    if (cmd === 'ipconfig' || cmd === 'ip a') {
      if (!state.booted) return { ok: false, lines: ["Aucun OS démarré — lancez d'abord POWER"] };
      return { ok: true, lines: [
        'Configuration réseau :',
        '  Adresse IPv4 : ' + state.networkIp,
        '  Passerelle   : 192.168.1.1',
        '  DNS          : 192.168.1.1'
      ] };
    }
    if (cmd === 'benchmark') {
      if (!state.booted) return { ok: false, lines: ["ERREUR : démarrez d'abord le PC (POWER)"] };
      if (!gpuPowerOk()) return { ok: false, lines: ['ERREUR : alimentation GPU manquante'] };
      state.benchmarkRunning = true;
      return { ok: true, lines: ['Benchmark 3D démarré…'], action: 'benchmark' };
    }
    if (cmd === 'clear') return { ok: true, lines: [], clear: true };

    return { ok: false, lines: ['Commande inconnue : ' + cmd + ' — tapez help'] };
  }

  function completeBenchmark() {
    if (!state.benchmarkRunning) return null;
    state.benchmarkRunning = false;
    const score = 1000 + totalRamGB() * 120 + (state.gpu.installed ? 300 : 0) - (state.cpu.throttling ? 250 : 0);
    state.benchmarkScore = score;
    return score;
  }

  /** Simulation thermique : à appeler à chaque frame (dt en secondes). */
  function tick(dt) {
    if (!state.booted) return;
    state.cpu.tempC += dt * (state.benchmarkRunning ? 1.2 : 0.15);
    if (state.cpu.tempC > 95) state.cpu.tempC = 95;
    state.cpu.throttling = state.cpu.tempC > 85;
  }

  function getBiosInfo() {
    return {
      ramGB: totalRamGB(),
      ramSeated: ramSeatedOk(),
      storage: state.sataConnected ? 'SSD 480Go' : 'Aucun',
      bootOrder: state.bootOrder,
      xmp: state.xmpEnabled,
      gpu: state.gpu.installed ? (gpuPowerOk() ? 'Présent & alimenté' : 'Présent — alim manquante') : 'Absent',
      psuWatts: state.psu.watts,
      version: 'UEFI 2.15 — Skill&You BIOS'
    };
  }

  /** Brouillon de ticket GLPI/Jira lié aux pannes observées. */
  function getTicketDraft() {
    const faults = [];
    if (!state.psu.atxConnected) faults.push('Alimentation ATX 24 pins non branchée');
    if (state.gpu.installed && !state.gpu.powerCable) faults.push("PC s'allume sans affichage : alimentation PCIe du GPU manquante");
    if (state.ram.some(function (r) { return !r.seated; })) faults.push('Barrette RAM mal insérée (contact incomplet)');
    if (!state.ram.length) faults.push('Aucune barrette RAM détectée');
    else if (totalRamGB() < 4) faults.push('RAM < 4 Go — upgrade nécessaire');
    if (!state.sataConnected) faults.push('Disque SSD non détecté : vérifier le câble SATA');
    if (!faults.length) faults.push('Incident résolu — validation benchmark à confirmer');
    return {
      titre: faults[0],
      description: faults.join('\n'),
      priorite: 'Haute',
      categorie: 'Matériel / Diagnostic',
      codesPost: state.postLog.slice(),
      commandes: state.commandsRun.slice()
    };
  }

  return {
    state: state,
    totalRamGB: totalRamGB,
    ramSeatedOk: ramSeatedOk,
    gpuPowerOk: gpuPowerOk,
    getStatus: getStatus,
    installRam: installRam,
    removeRam: removeRam,
    installGpu: installGpu,
    connectGpuPower: connectGpuPower,
    connectAtx: connectAtx,
    connectSata: connectSata,
    powerOn: powerOn,
    setBootOrder: setBootOrder,
    setXMP: setXMP,
    runCommand: runCommand,
    completeBenchmark: completeBenchmark,
    tick: tick,
    getBiosInfo: getBiosInfo,
    getTicketDraft: getTicketDraft
  };
}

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

const SCENARIOS = {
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

SCENARIOS.upgrade = Object.assign({}, SCENARIOS.montage, {
  id: 'upgrade',
  label: 'Configuration matérielle & upgrade PC',
  courseCodes: ['02530GR001SY', '02530AE001'],
  pdf: '02530AE001.PDF'
});

function getScenario(id) {
  return SCENARIOS[id] || SCENARIOS.montage;
}

/* ============================================================
   Skill & You — Constructeurs de scène 3D (ES module)
   - Environnement réflexif PBR via PMREMGenerator + RoomEnvironment
   - Pièce atelier, bureau bois, moniteur (texture OS dynamique)
   - Tour PC ouverte avec composants nommés pour le raycasting :
     ram-stick, gpu, atx-cable, gpu-cable, sata-cable, monitor-screen
   ============================================================ */

/** Environnement réflexif léger (pas de fichier HDRI requis). */
function setupEnvironment(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();
}

function material(hex, opts) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.6, metalness: 0.25 }, opts || {}));
}

function addBox(parent, w, h, d, x, y, z, hex, opts) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(hex, opts));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addGrid(scene) {
  const grid = new THREE.GridHelper(14, 14, 0x334155, 0x1e293b);
  grid.position.y = -0.74;
  scene.add(grid);
}

/* ---------- Textures procédurales ---------- */
function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function makeWallpaperTexture() {
  const canvas = makeCanvas(512, 288);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 288);
  grad.addColorStop(0, '#0b1026');
  grad.addColorStop(0.55, '#312e81');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')';
    ctx.fillRect(Math.random() * 512, Math.random() * 190, 1.6, 1.6);
  }
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.moveTo(0, 288);
  ctx.lineTo(0, 230);
  ctx.lineTo(120, 160);
  ctx.lineTo(230, 235);
  ctx.lineTo(330, 150);
  ctx.lineTo(512, 240);
  ctx.lineTo(512, 288);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function makePosterTexture() {
  const canvas = makeCanvas(256, 340);
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 340);
  grad.addColorStop(0, '#4f46e5');
  grad.addColorStop(1, '#a855f7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 340);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px Arial';
  ctx.fillText('Skill & You', 128, 150);
  ctx.font = '22px Arial';
  ctx.fillText('Apprends. Pratique.', 128, 195);
  ctx.fillText('Maîtrise le geste.', 128, 225);
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function makeWoodTexture(baseColor, repeatX, repeatY) {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const y = Math.random() * 256;
    ctx.strokeStyle = 'rgba(0,0,0,' + (0.04 + Math.random() * 0.08) + ')';
    ctx.lineWidth = 0.5 + Math.random() * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(64, y + (Math.random() - 0.5) * 8, 192, y + (Math.random() - 0.5) * 8, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX || 1, repeatY || 1);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function makeScreenOffTexture() {
  const canvas = makeCanvas(256, 144);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#05070d';
  ctx.fillRect(0, 0, 256, 144);
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

/* ---------- Pièce et bureau ---------- */
function buildRoom(scene) {
  const floorTex = makeWoodTexture('#6d4c41', 4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.75;
  floor.receiveShadow = true;
  scene.add(floor);
  addBox(scene, 9, 3.2, 0.1, 0, 0.85, -2.4, 0x64748b);
  addBox(scene, 0.1, 3.2, 7, -3.6, 0.85, 0.5, 0x64748b);
  addBox(scene, 9, 0.12, 0.06, 0, -0.69, -2.33, 0x475569);
  const poster1 = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.05), new THREE.MeshBasicMaterial({ map: makeWallpaperTexture() }));
  poster1.position.set(-1.3, 1.35, -2.34);
  scene.add(poster1);
  const poster2 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.0), new THREE.MeshBasicMaterial({ map: makePosterTexture() }));
  poster2.position.set(0.1, 1.4, -2.34);
  scene.add(poster2);
}

function buildDeskSetup(scene) {
  const deskTex = makeWoodTexture('#8d6e63', 2, 1);
  const desktop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 2.4), new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.75 }));
  desktop.position.set(0, -0.04, 0.4);
  scene.add(desktop);
  [[-2.25, -0.65], [2.25, -0.65], [-2.25, 1.45], [2.25, 1.45]].forEach(function (p) {
    addBox(scene, 0.1, 0.75, 0.1, p[0], -0.375, p[1], 0x5d4037);
  });
  // Moniteur : la texture OS dynamique est branchée par l'atelier
  addBox(scene, 0.28, 0.03, 0.2, -1.75, 0.015, -0.55, 0x1e293b);
  addBox(scene, 0.06, 0.35, 0.05, -1.75, 0.2, -0.55, 0x1e293b);
  addBox(scene, 1.1, 0.65, 0.05, -1.75, 0.65, -0.55, 0x0f172a);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.57),
    new THREE.MeshBasicMaterial({ map: makeScreenOffTexture() })
  );
  screen.name = 'monitor-screen';
  screen.position.set(-1.75, 0.65, -0.522);
  screen.userData.off = makeScreenOffTexture();
  scene.add(screen);
  // Clavier détaillé
  addBox(scene, 0.65, 0.03, 0.22, -1.75, 0.02, 0.35, 0x1e293b);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 14; c++) {
      addBox(scene, 0.034, 0.012, 0.03, -2.02 + c * 0.042, 0.041, 0.27 + r * 0.038, 0x334155);
    }
  }
  // Souris avec molette
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), material(0x1e293b));
  mouse.position.set(-1.05, 0.03, 0.35);
  mouse.scale.set(1, 0.6, 1.4);
  scene.add(mouse);
  addBox(scene, 0.012, 0.01, 0.03, -1.05, 0.062, 0.32, 0x64748b);
  // Lampe de bureau avec spot chaud
  addBox(scene, 0.18, 0.03, 0.18, -2.2, 0.015, -0.2, 0x1e293b);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 12), material(0x334155));
  arm.position.set(-2.2, 0.27, -0.2);
  arm.rotation.z = 0.25;
  scene.add(arm);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 20, 1, true), material(0x334155, { side: THREE.DoubleSide }));
  head.position.set(-2.05, 0.55, -0.2);
  head.rotation.x = 0.6;
  scene.add(head);
  const spot = new THREE.SpotLight(0xffd9a0, 0.6, 6, 0.7, 0.5, 1);
  spot.position.set(-2.05, 0.5, -0.2);
  spot.target.position.set(0, 0, 0.3);
  scene.add(spot);
  scene.add(spot.target);
}

/* ---------- Composants animés ---------- */
function makeFan(radius, bladeCount) {
  const fan = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, 0.03, 16), material(0x1f2937));
  hub.rotation.x = Math.PI / 2;
  fan.add(hub);
  for (let i = 0; i < bladeCount; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.85, radius * 0.28, 0.008), material(0x64748b));
    blade.rotation.z = (i * Math.PI * 2) / bladeCount;
    blade.translateX(radius * 0.5);
    fan.add(blade);
  }
  return fan;
}

function tubeCable(points, hex, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3().fromArray(p); }));
  const geo = new THREE.TubeGeometry(curve, 24, radius || 0.015, 8, false);
  return new THREE.Mesh(geo, material(hex));
}

/* ---------- Tour PC ouverte avec composants nommés ---------- */
function buildPCCase(scene, position, rotY, opts, fans) {
  opts = opts || {};
  const g = new THREE.Group();
  g.name = 'pc-case';
  // Châssis blanc, face et flanc droit ouverts
  addBox(g, 0.9, 0.05, 1.0, 0, 0.025, 0, 0xe2e8f0);
  addBox(g, 0.9, 0.05, 1.0, 0, 1.275, 0, 0xe2e8f0);
  addBox(g, 0.9, 1.3, 0.05, 0, 0.65, -0.475, 0xe2e8f0);
  addBox(g, 0.05, 1.3, 1.0, -0.425, 0.65, 0, 0xe2e8f0);
  // Carte mère
  addBox(g, 0.55, 0.7, 0.04, 0.05, 0.75, -0.3, 0x1f2937);
  // Ventirad CPU + ventilateur animé
  const cooler = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 24), material(0x334155));
  cooler.rotation.x = Math.PI / 2;
  cooler.position.set(0.05, 0.95, -0.2);
  g.add(cooler);
  const cpuFan = makeFan(0.15, 5);
  cpuFan.position.set(0.05, 0.95, -0.135);
  g.add(cpuFan);
  if (fans) fans.push(cpuFan);
  [[-0.25, 0.95, 0.4], [-0.25, 0.3, 0.4]].forEach(function (p) {
    const caseFan = makeFan(0.12, 5);
    caseFan.position.set(p[0], p[1], p[2]);
    g.add(caseFan);
    if (fans) fans.push(caseFan);
  });
  // Barrettes RAM : une barrette nommée, pilotée par l'état machine
  const ram = addBox(g, 0.04, 0.35, 0.08, -0.2, 0.75, -0.25, 0x7c3aed);
  ram.name = 'ram-stick';
  addBox(g, 0.04, 0.35, 0.08, -0.13, 0.75, -0.25, 0x334155); // second slot (decor)
  // LEDs de carte mère émissives
  [[1.0, 0x22c55e], [0.95, 0x6366f1], [0.9, 0xf59e0b]].forEach(function (p) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: p[1] }));
    led.position.set(0.25, p[0], -0.27);
    g.add(led);
  });
  // Carte graphique PCIe avec double ventilateur
  const gpu = new THREE.Group();
  gpu.name = 'gpu';
  const gpuBody = addBox(gpu, 0.5, 0.12, 0.25, 0.05, 0.45, -0.1, 0x111827);
  gpuBody.name = 'gpu-body';
  [-0.12, 0.12].forEach(function (dx) {
    const fan = makeFan(0.065, 5);
    fan.position.set(0.05 + dx, 0.45, 0.035);
    gpu.add(fan);
    if (fans) fans.push(fan);
  });
  addBox(gpu, 0.05, 0.2, 0.06, 0.32, 0.45, -0.45, 0xcbd5e1);
  g.add(gpu);
  // Alimentation + SSD/HDD
  addBox(g, 0.5, 0.25, 0.4, 0, 0.18, -0.2, 0x0f172a);
  const ssd = addBox(g, 0.35, 0.08, 0.25, 0.2, 0.2, 0.25, 0x334155);
  ssd.name = 'ssd';
  // Câbles nommés, pilotés par l'état machine
  const atx = tubeCable([[-0.15, 0.3, -0.2], [-0.05, 0.5, -0.1], [0.15, 0.65, -0.25], [0.28, 0.75, -0.3]], 0x374151, 0.025);
  atx.name = 'atx-cable';
  g.add(atx);
  const gpuCable = tubeCable([[0.1, 0.3, -0.25], [0.25, 0.45, -0.1], [0.35, 0.45, -0.05], [0.3, 0.45, 0.0]], 0x111827, 0.02);
  gpuCable.name = 'gpu-cable';
  g.add(gpuCable);
  const sata = tubeCable([[0.2, 0.24, 0.25], [0.1, 0.35, 0.1], [0.0, 0.5, -0.1], [-0.1, 0.6, -0.25]], 0xdc2626, 0.015);
  sata.name = 'sata-cable';
  g.add(sata);
  // Câbles décoratifs gainés
  g.add(tubeCable([[-0.15, 0.3, -0.2], [-0.2, 0.5, -0.1], [0.0, 0.6, -0.25], [0.2, 0.7, -0.3]], 0xdc2626));
  g.position.fromArray(position);
  g.rotation.y = rotY || 0;
  scene.add(g);
  return g;
}

/* ============================================================
   Skill & You — Écran OS simulé (ES module)
   - Texture Canvas mise à jour en temps réel pour le moniteur 3D
   - Fenêtre plein écran « Zoom Écran » avec 4 onglets :
     BIOS/UEFI, Terminal Diag (commandes fonctionnelles),
     Ticketing / KB (brouillon GLPI/Jira), Cours dédié (PDF + checklist)
   ============================================================ */

function createOSScreen(engine, scenario, callbacks) {
  const cb = callbacks || {};
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;

  const TABS = [
    ['bios', 'BIOS / UEFI'],
    ['terminal', 'Terminal Diag'],
    ['ticket', 'Ticketing / KB'],
    ['cours', 'Cours dédié']
  ];

  const checklistKey = 'skillandyou.checklist.' + scenario.pdf;

  const ui = {
    activeTab: 'bios',
    terminalLines: ['Skill&You Terminal Diag — tapez help pour la liste des commandes.'],
    checklist: loadChecklist()
  };

  function loadChecklist() {
    try { return JSON.parse(localStorage.getItem(checklistKey)) || {}; } catch (e) { return {}; }
  }

  function saveChecklist() {
    try { localStorage.setItem(checklistKey, JSON.stringify(ui.checklist)); } catch (e) { /* ignore */ }
  }

  function changed() {
    renderTexture();
    if (cb.onChange) cb.onChange();
  }

  /* ---------- Texture du moniteur 3D ---------- */
  function renderTexture() {
    const g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#0b1026');
    g.addColorStop(1, '#101a33');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 640);

    // Barre de titre + onglets
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 1024, 56);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('Skill&You OS — ' + scenario.label, 20, 36);
    let x = 20;
    TABS.forEach(function (t) {
      const active = ui.activeTab === t[0];
      ctx.fillStyle = active ? '#4f46e5' : '#334155';
      ctx.fillRect(x, 66, 220, 40);
      ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
      ctx.font = '16px Arial';
      ctx.fillText(t[1], x + 12, 92);
      x += 232;
    });

    // Contenu simplifié par onglet
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '18px Arial';
    let y = 150;
    const line = function (text, color) {
      ctx.fillStyle = color || '#e2e8f0';
      ctx.fillText(text, 30, y);
      y += 34;
    };

    if (ui.activeTab === 'bios') {
      const bios = engine.getBiosInfo();
      line('BIOS / UEFI — ' + bios.version, '#818cf8');
      line('RAM détectée : ' + bios.ramGB + ' Go' + (bios.ramSeated ? '' : ' (contact incomplet)'));
      line('Stockage : ' + bios.storage);
      line('GPU : ' + bios.gpu);
      line('Ordre de boot : ' + bios.bootOrder);
      line('XMP : ' + (bios.xmp ? 'activé' : 'désactivé'));
    } else if (ui.activeTab === 'terminal') {
      line('Terminal Diag', '#818cf8');
      ui.terminalLines.slice(-9).forEach(function (l) { line(l); });
    } else if (ui.activeTab === 'ticket') {
      const draft = engine.getTicketDraft();
      line('Ticketing / KB — ' + draft.categorie, '#818cf8');
      line(draft.titre);
      line('Priorité : ' + draft.priorite);
      line(engine.state.ticketCreated ? 'Ticket GLPI créé ✓' : 'Brouillon — non créé');
    } else {
      const done = scenario.checklist.filter(function (c, i) { return ui.checklist[i]; }).length;
      line('Cours dédié', '#818cf8');
      line('PDF : ./cours/' + scenario.pdf);
      line('Notions clés : ' + done + '/' + scenario.checklist.length + ' validées');
    }

    // Barre de statut
    const status = engine.getStatus();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 596, 1024, 44);
    ctx.fillStyle = status.ok ? '#4ade80' : '#f87171';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('PC Status : ' + status.label + '  ·  CPU ' + Math.round(engine.state.cpu.tempC) + ' °C', 20, 625);
    texture.needsUpdate = true;
  }

  /* ---------- Fenêtre plein écran « Zoom Écran » ---------- */
  const overlay = document.createElement('div');
  overlay.className = 'os-overlay';
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="os-window">' +
      '<div class="os-titlebar">' +
        '<span class="os-title">🖥 Écran OS — ' + scenario.label + '</span>' +
        '<div class="os-tabs">' +
          TABS.map(function (t) {
            return '<button class="os-tab" data-ostab="' + t[0] + '">' + t[1] + '</button>';
          }).join('') +
        '</div>' +
        '<button class="os-close" title="Fermer le zoom">✕</button>' +
      '</div>' +
      '<div class="os-content"></div>' +
    '</div>';

  const content = overlay.querySelector('.os-content');

  function renderActiveTab() {
    overlay.querySelectorAll('[data-ostab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-ostab') === ui.activeTab);
    });
    if (ui.activeTab === 'bios') renderBiosTab();
    else if (ui.activeTab === 'terminal') renderTerminalTab();
    else if (ui.activeTab === 'ticket') renderTicketTab();
    else renderCoursTab();
  }

  function renderBiosTab() {
    const bios = engine.getBiosInfo();
    content.innerHTML =
      '<h3>BIOS / UEFI</h3>' +
      '<table class="os-table">' +
        '<tr><td>Version</td><td>' + bios.version + '</td></tr>' +
        '<tr><td>RAM détectée</td><td>' + bios.ramGB + ' Go' + (bios.ramSeated ? '' : ' (contact incomplet)') + '</td></tr>' +
        '<tr><td>Stockage</td><td>' + bios.storage + '</td></tr>' +
        '<tr><td>GPU</td><td>' + bios.gpu + '</td></tr>' +
        '<tr><td>Alimentation</td><td>' + bios.psuWatts + ' W</td></tr>' +
      '</table>' +
      '<div class="os-field"><label>Ordre de boot</label>' +
        '<select id="os-boot-order">' +
          ['SSD 480Go', 'HDD 1To', 'Réseau PXE'].map(function (o) {
            return '<option' + (bios.bootOrder === o ? ' selected' : '') + '>' + o + '</option>';
          }).join('') +
        '</select></div>' +
      '<div class="os-field"><label><input type="checkbox" id="os-xmp"' + (bios.xmp ? ' checked' : '') + '> Activer le profil XMP</label></div>' +
      '<p class="os-hint" id="os-bios-msg"></p>';
    content.querySelector('#os-boot-order').addEventListener('change', function (e) {
      const r = engine.setBootOrder(e.target.value);
      content.querySelector('#os-bios-msg').textContent = r.message;
      changed();
    });
    content.querySelector('#os-xmp').addEventListener('change', function (e) {
      const r = engine.setXMP(e.target.checked);
      content.querySelector('#os-bios-msg').textContent = r.message;
      if (!r.ok) e.target.checked = false;
      changed();
    });
  }

  function renderTerminalTab() {
    content.innerHTML =
      '<h3>Terminal Diag</h3>' +
      '<pre class="os-terminal-output"></pre>' +
      '<form class="os-terminal-form">' +
        '<input id="os-terminal-input" type="text" autocomplete="off" placeholder="Tapez help, sysinfo, memtest, diskcheck, ipconfig, benchmark…" />' +
        '<button type="submit" class="btn btn-primary btn-sm">Exécuter</button>' +
      '</form>';
    const pre = content.querySelector('.os-terminal-output');
    pre.textContent = ui.terminalLines.join('\n');
    pre.scrollTop = pre.scrollHeight;
    content.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      const input = content.querySelector('#os-terminal-input');
      const cmd = input.value;
      if (!cmd.trim()) return;
      const result = engine.runCommand(cmd);
      if (result.clear) ui.terminalLines = [];
      else {
        ui.terminalLines.push('> ' + cmd);
        result.lines.forEach(function (l) { ui.terminalLines.push(l); });
      }
      input.value = '';
      pre.textContent = ui.terminalLines.join('\n');
      pre.scrollTop = pre.scrollHeight;
      if (cb.onCommand) cb.onCommand(cmd, result);
      changed();
    });
  }

  function renderTicketTab() {
    const draft = engine.getTicketDraft();
    content.innerHTML =
      '<h3>Ticketing / KB — brouillon GLPI / Jira</h3>' +
      '<table class="os-table">' +
        '<tr><td>Titre</td><td>' + draft.titre + '</td></tr>' +
        '<tr><td>Priorité</td><td>' + draft.priorite + '</td></tr>' +
        '<tr><td>Catégorie</td><td>' + draft.categorie + '</td></tr>' +
        '<tr><td>Codes POST</td><td>' + (draft.codesPost.join(' · ') || '—') + '</td></tr>' +
        '<tr><td>Commandes runoff</td><td>' + (draft.commandes.join(', ') || '—') + '</td></tr>' +
      '</table>' +
      '<div class="os-field"><label>Description du ticket</label>' +
        '<textarea id="os-ticket-desc" rows="5">' + draft.description + '</textarea></div>' +
      '<button id="os-ticket-create" class="btn btn-primary btn-sm">Créer le ticket GLPI</button>' +
      '<p class="os-hint" id="os-ticket-msg">' + (engine.state.ticketCreated ? 'Ticket déjà créé ✓' : '') + '</p>';
    content.querySelector('#os-ticket-create').addEventListener('click', function () {
      engine.state.ticketCreated = true;
      content.querySelector('#os-ticket-msg').textContent = 'Ticket GLPI créé ✓ — lié à la panne observée.';
      changed();
    });
  }

  function renderCoursTab() {
    content.innerHTML =
      '<h3>Cours dédié</h3>' +
      '<p><a class="btn btn-primary btn-sm" href="' + window.SY_COURSES.pdfUrl(scenario.pdf) + '" target="_blank" rel="noopener">📄 Ouvrir le cours PDF (' + scenario.pdf + ')</a></p>' +
      '<h4>Checklist des notions clés</h4>' +
      '<div class="os-checklist">' +
        scenario.checklist.map(function (c, i) {
          return '<label><input type="checkbox" data-notion="' + i + '"' + (ui.checklist[i] ? ' checked' : '') + '> ' + c + '</label>';
        }).join('') +
      '</div>';
    content.querySelectorAll('[data-notion]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        ui.checklist[cb.getAttribute('data-notion')] = cb.checked;
        saveChecklist();
        changed();
      });
    });
  }

  overlay.querySelector('.os-close').addEventListener('click', function () { closeFullscreen(); });
  overlay.querySelectorAll('[data-ostab]').forEach(function (b) {
    b.addEventListener('click', function () {
      ui.activeTab = b.getAttribute('data-ostab');
      renderActiveTab();
      renderTexture();
    });
  });

  function openFullscreen() {
    overlay.hidden = false;
    renderActiveTab();
    renderTexture();
  }

  function closeFullscreen() { overlay.hidden = true; }

  renderTexture();

  return {
    texture: texture,
    overlay: overlay,
    renderTexture: renderTexture,
    openFullscreen: openFullscreen,
    closeFullscreen: closeFullscreen,
    isFullscreenOpen: function () { return !overlay.hidden; },
    getActiveTab: function () { return ui.activeTab; },
    setActiveTab: function (tab) { ui.activeTab = tab; renderActiveTab(); renderTexture(); },
    destroy: function () {
      overlay.remove();
      texture.dispose();
    }
  };
}


/* ============================================================
   Skill & You — Atelier 3D PC & OS (ES module)
   - Three.js ES modules : PBR, PMREM (RoomEnvironment), ombres douces
   - Moteur matériel pcEngine + écran OS (BIOS / Terminal / Ticket / Cours)
   - Scénarios liés aux cours, raycasting (moniteur, composants),
     câblage animé, presets caméra, HUD complet
   - Progression des objectifs persistée en localStorage
   ============================================================ */

let inst = null;

const PRESETS = {
  overview: { pos: [1.65, 1.45, 2.45], target: [0, 0.65, -0.35] },
  interior: { pos: [0.55, 0.98, 1.12], target: [0, 0.72, -0.35] },
  screen: { pos: [-1.75, 0.8, 0.9], target: [-1.75, 0.65, -0.55] }
};

const NAMED_PARTS = ['gpu', 'ram-stick', 'atx-cable', 'gpu-cable', 'sata-cable', 'ssd', 'pc-case'];

/* ---------- Sons WebAudio ---------- */
const Sound = {
  ctx: null,
  ensure: function () {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone: function (freq, dur, type, gain, delay) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },
  success: function () { this.tone(660, 0.1, 'sine', 0.08, 0); this.tone(880, 0.14, 'sine', 0.08, 0.09); },
  error: function () { this.tone(150, 0.3, 'sawtooth', 0.06, 0); },
  complete: function () {
    const self = this;
    [523, 659, 784, 1047].forEach(function (f, i) { self.tone(f, 0.18, 'sine', 0.08, i * 0.12); });
  }
};

/* ---------- Persistance de la progression du scénario ---------- */
function progressKey(scenarioId) { return 'skillandyou.scenario.' + scenarioId; }

function loadProgress(scenarioId) {
  try { return JSON.parse(localStorage.getItem(progressKey(scenarioId))); } catch (e) { return null; }
}

function saveProgress(i) {
  try {
    localStorage.setItem(progressKey(i.scenario.id), JSON.stringify({
      step: i.currentStep,
      completed: i.finished,
      bestScore: i.bestScore || null
    }));
  } catch (e) { /* ignore */ }
}

/* ---------- Construction de l'instance ---------- */
function create(container, options, callbacks) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const scenario = getScenario(options.scenario);
  const engine = createPCEngine(scenario);
  scenario.setup(engine);

  const i = {
    container: container,
    options: options,
    callbacks: callbacks || {},
    scenario: scenario,
    steps: scenario.steps,
    engine: engine,
    scene: null, camera: null, renderer: null, controls: null, composer: null,
    raycaster: new THREE.Raycaster(), pointer: new THREE.Vector2(),
    fans: [], fanSpeed: 0.15,
    currentStep: 0, errors: 0, budget: 120,
    benchmarkProgressActive: false, benchmarkStart: 0,
    finished: false, disposed: false, startTime: Date.now(), lastTime: Date.now(),
    cameraTween: null, rafId: null, hud: {}, downPos: null, moved: false,
    lastOsRender: 0, bestScore: null
  };

  i.scene = new THREE.Scene();
  i.scene.background = new THREE.Color(0x11161f);

  i.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
  i.camera.position.fromArray(PRESETS.overview.pos);

  i.renderer = new THREE.WebGLRenderer({ antialias: true });
  i.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  i.renderer.setSize(width, height);
  i.renderer.outputEncoding = THREE.sRGBEncoding;
  i.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  i.renderer.toneMappingExposure = 1.05;
  i.renderer.shadowMap.enabled = true;
  i.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvasWrap = document.createElement('div');
  canvasWrap.id = 'atelier-canvas';
  container.appendChild(canvasWrap);
  canvasWrap.appendChild(i.renderer.domElement);

  i.controls = new OrbitControls(i.camera, i.renderer.domElement);
  i.controls.target.fromArray(PRESETS.overview.target);
  i.controls.enableDamping = true;
  i.controls.update();

  // Éclairage PBR + environnement réflexif (PMREM / RoomEnvironment)
  SYScene.setupEnvironment(i.scene, i.renderer);
  i.scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x334155, 0.55));
  i.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(4, 8, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 25;
  key.shadow.bias = -0.0004;
  i.scene.add(key);
  const fill = new THREE.DirectionalLight(0x94a3b8, 0.35);
  fill.position.set(-5, 4, -5);
  i.scene.add(fill);
  const rgbScreen = new THREE.PointLight(0x6366f1, 0.5, 5);
  rgbScreen.position.set(-1.75, 0.9, 0.2);
  i.scene.add(rgbScreen);
  const rgbCase = new THREE.PointLight(0xa855f7, 0.45, 5);
  rgbCase.position.set(1.2, 1.1, 0.2);
  i.scene.add(rgbCase);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.74;
  ground.receiveShadow = true;
  i.scene.add(ground);

  // Environnement procédural
  SYScene.buildRoom(i.scene);
  SYScene.buildDeskSetup(i.scene);
  i.pcCase = buildDetailedCase(i.scene, [0, 0, -0.35], 0, {}, i.fans);
  const rim = new THREE.PointLight(0x55dfd0, 2.2, 4);
  rim.position.set(1.0, 1.65, -0.5);
  i.scene.add(rim);
  const softbox = new THREE.DirectionalLight(0xffe6c6, 1.3);
  softbox.position.set(-2, 3, 3);
  i.scene.add(softbox);
  i.screenMesh = i.scene.getObjectByName('monitor-screen');
  i.offTexture = i.screenMesh.userData.off;
  i.ramMesh = i.scene.getObjectByName('ram-stick');
  i.gpuGroup = i.scene.getObjectByName('gpu');
  i.atxCable = i.scene.getObjectByName('atx-cable');
  i.gpuCable = i.scene.getObjectByName('gpu-cable');
  i.sataCable = i.scene.getObjectByName('sata-cable');

  i.scene.traverse(function (o) {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });

  // Écran OS : texture dynamique sur le moniteur 3D + fenêtre plein écran
  i.osScreen = createOSScreen(engine, scenario, {
    onCommand: function (cmd, result) { onCommand(i, cmd, result); },
    onChange: function () { updateHud(i); }
  });
  container.appendChild(i.osScreen.overlay);

  // Restauration de la progression sauvegardée
  restoreProgress(i);

  buildHud(i);
  updateHud(i);
  bindEvents(i);
  setupComposer(i, width, height);
  loadExternalModel(i);
  animate(i);
  return i;
}

/** Réapplique les étapes déjà validées pour restaurer l'état machine. */
function restoreProgress(i) {
  const saved = loadProgress(i.scenario.id);
  i.bestScore = saved && saved.bestScore ? saved.bestScore : null;
  if (!saved || saved.completed || !saved.step) return;
  const stepsToReplay = Math.min(saved.step, i.steps.length);
  for (let k = 0; k < stepsToReplay; k++) {
    const step = i.steps[k];
    if (step.action === 'BENCH') continue; // le benchmark sera rejoué
    if (step.apply) step.apply(i.engine);
    if (step.command && step.action === 'CMD') i.engine.runCommand(step.command);
  }
  i.currentStep = stepsToReplay;
  syncVisuals(i);
}

/** Synchronise les meshes 3D avec l'état machine du PC. */
function syncVisuals(i) {
  const e = i.engine;
  if (i.ramMesh) {
    i.ramMesh.visible = e.totalRamGB() > 0;
    i.ramMesh.material.color.setHex(e.totalRamGB() >= 4 ? 0x22c55e : 0xf59e0b);
  }
  if (i.gpuGroup) i.gpuGroup.visible = e.state.gpu.installed;
  if (i.atxCable) i.atxCable.visible = e.state.psu.atxConnected;
  if (i.gpuCable) i.gpuCable.visible = e.state.gpu.powerCable;
  if (i.sataCable) i.sataCable.visible = e.state.sataConnected;
  if (i.screenMesh) {
    i.screenMesh.material.map = e.state.booted ? i.osScreen.texture : i.offTexture;
    i.screenMesh.material.needsUpdate = true;
  }
  i.fanSpeed = e.state.booted ? 0.35 : 0.15;
}

/* ---------- Chargement du modèle externe (.glb/.gltf) ---------- */
function loadExternalModel(i) {
  const url = window.SY_DATA && window.SY_DATA.atelier ? window.SY_DATA.atelier.model : null;
  if (!url) {
    if (i.callbacks.onModel) i.callbacks.onModel(false);
    return;
  }
  const loader = new GLTFLoader();
  loader.load(url, function (gltf) {
    if (i.disposed) return;
    i.pcCase.visible = false;
    const model = gltf.scene;
    model.position.set(0, 0, -0.35);
    i.scene.add(model);
    ['ram-stick', 'gpu', 'atx-cable', 'gpu-cable', 'sata-cable', 'ssd'].forEach(function (name) {
      const node = model.getObjectByName(name);
      if (!node) return;
      if (name === 'ram-stick') i.ramMesh = node;
      if (name === 'gpu') i.gpuGroup = node;
      if (name === 'atx-cable') i.atxCable = node;
      if (name === 'gpu-cable') i.gpuCable = node;
      if (name === 'sata-cable') i.sataCable = node;
    });
    syncVisuals(i);
    if (i.callbacks.onModel) i.callbacks.onModel(true);
  }, undefined, function () {
    if (i.disposed) return;
    if (i.callbacks.onModel) i.callbacks.onModel(false); // fallback procédural conservé
  });
}

/* ---------- HUD ---------- */
function buildHud(i) {
  const c = i.container;

  const exit = document.createElement('button');
  exit.className = 'atelier-exit';
  exit.textContent = 'Exit';
  exit.title = 'Retour (Échap)';
  exit.addEventListener('click', function () { if (i.callbacks.onExit) i.callbacks.onExit(); });
  c.appendChild(exit);

  const presets = document.createElement('div');
  presets.className = 'atelier-presets';
  [['overview', "Vue d'ensemble"], ['interior', 'Intérieur boîtier'], ['screen', 'Écran OS']].forEach(function (p) {
    const b = document.createElement('button');
    b.className = 'atelier-preset';
    b.textContent = p[1];
    b.addEventListener('click', function () { setPreset(i, p[0]); });
    presets.appendChild(b);
  });
  const zoom = document.createElement('button');
  zoom.className = 'atelier-preset atelier-zoom';
  zoom.textContent = '🔍 Zoom Écran';
  zoom.addEventListener('click', function () { i.osScreen.openFullscreen(); });
  presets.appendChild(zoom);
  c.appendChild(presets);

  const stats = document.createElement('div');
  stats.className = 'atelier-stats';
  stats.innerHTML = '<div class="atelier-level">NIVEAU 3</div><div class="atelier-budget">$ <span data-hud="budget">120</span></div>';
  c.appendChild(stats);
  i.hud.budget = stats.querySelector('[data-hud="budget"]');

  const objectives = document.createElement('div');
  objectives.className = 'atelier-objectives';
  objectives.innerHTML =
    '<div class="ao-head"><span class="ao-wrench">🔧</span><div><strong>Atelier Skill &amp; You</strong><br><span>' + i.scenario.label + '</span></div></div>' +
    '<div class="ao-section"><h4>Objectifs :</h4><ul>' +
    i.scenario.objectives.map(function (o) {
      return '<li data-obj="' + o.key + '"><span class="obj-box"></span>' + o.label + '</li>';
    }).join('') +
    '</ul></div>' +
    '<div class="ao-section"><h4>PC Status :</h4>' +
    '<div class="ao-status"><span class="obj-box" data-hud="status-box"></span><span data-hud="status"></span></div></div>';
  c.appendChild(objectives);
  i.hud.objectives = objectives;
  i.hud.status = objectives.querySelector('[data-hud="status"]');
  i.hud.statusBox = objectives.querySelector('[data-hud="status-box"]');

  const actions = document.createElement('div');
  actions.className = 'atelier-actions';
  [['INSTALL', '1', '📥'], ['REMOVE', '2', '📤'], ['CABLE', '3', '🔌'], ['POWER', 'P', '⏻']].forEach(function (a) {
    const b = document.createElement('button');
    b.className = 'atelier-action';
    b.setAttribute('data-action', a[0]);
    b.innerHTML = '<span class="aa-key">' + a[1] + '</span><span class="aa-icon">' + a[2] + '</span><span class="aa-label">' + a[0] + '</span>';
    b.addEventListener('click', function () { doAction(i, a[0]); });
    actions.appendChild(b);
  });
  c.appendChild(actions);
  i.hud.actions = actions;

  const msg = document.createElement('div');
  msg.className = 'atelier-msg';
  msg.hidden = true;
  c.appendChild(msg);
  i.hud.msg = msg;
}

let msgTimer = null;
function hudMessage(i, text) {
  const el = i.hud.msg;
  el.hidden = false;
  el.textContent = text;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(function () { if (!i.disposed) el.hidden = true; }, 3200);
}

function updateHud(i) {
  if (i.disposed) return;
  i.hud.budget.textContent = i.budget;
  i.scenario.objectives.forEach(function (o) {
    const li = i.hud.objectives.querySelector('[data-obj="' + o.key + '"]');
    if (!li) return;
    let done = false;
    try { done = o.test(i.engine); } catch (e) { done = false; }
    li.classList.toggle('done', done);
    li.querySelector('.obj-box').className = 'obj-box ' + (done ? 'box-done' : 'box-todo');
  });
  const status = i.engine.getStatus();
  i.hud.status.textContent = status.label;
  i.hud.statusBox.className = 'obj-box ' + (status.ok ? 'box-done' : 'box-todo');
  const step = i.steps[i.currentStep];
  const expected = !i.finished && step && ['INSTALL', 'REMOVE', 'CABLE', 'POWER'].indexOf(step.action) !== -1 ? step.action : null;
  i.hud.actions.querySelectorAll('[data-action]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-action') === expected);
  });
  syncVisuals(i);
  i.osScreen.renderTexture();
}

/* ---------- Logique des actions & étapes ---------- */
function advance(i) {
  i.currentStep += 1;
  updateHud(i);
  saveProgress(i);
  if (i.currentStep >= i.steps.length) finish(i);
}

function wrongAction(i, step) {
  i.errors += 1;
  Sound.error();
  hudMessage(i, 'Action incorrecte : utilisez ' + step.action);
}

function doAction(i, action) {
  if (i.finished || i.disposed) return;
  Sound.ensure();
  const step = i.steps[i.currentStep];
  if (!step) return;
  if (step.action === 'CMD') {
    hudMessage(i, 'Utilisez le Terminal Diag (onglet OS) : tapez « ' + step.command + ' »');
    return;
  }
  if (step.action === 'BENCH') {
    if (action === 'BENCH') startBenchmark(i);
    else wrongAction(i, step);
    return;
  }
  if (action !== step.action) { wrongAction(i, step); return; }
  const result = step.apply(i.engine);
  if (result && result.ok === false) {
    i.errors += 1;
    Sound.error();
    hudMessage(i, result.message || 'Action impossible');
    updateHud(i);
    return;
  }
  if (step.id === 'remove-ram' || step.id === 'install-ram') i.budget += step.id === 'remove-ram' ? 20 : -40;
  Sound.success();
  hudMessage(i, (result && result.message) || step.label);
  advance(i);
}

function onCommand(i, cmd, result) {
  if (result && result.action === 'benchmark') { startBenchmark(i); updateHud(i); return; }
  const step = i.steps[i.currentStep];
  if (step && step.action === 'CMD' && step.command === cmd) {
    if (result.ok) {
      Sound.success();
      hudMessage(i, 'Commande validée : ' + cmd);
      advance(i);
      return;
    }
    i.errors += 1;
    Sound.error();
    hudMessage(i, (result.lines || []).join(' '));
  }
  updateHud(i);
}

function startBenchmark(i) {
  if (i.benchmarkProgressActive || i.finished) return;
  const res = i.engine.state.benchmarkRunning ? { ok: true } : i.engine.runCommand('benchmark');
  if (!res.ok) {
    i.errors += 1;
    Sound.error();
    hudMessage(i, (res.lines || ['Benchmark impossible']).join(' '));
    updateHud(i);
    return;
  }
  i.benchmarkProgressActive = true;
  i.benchmarkStart = Date.now();
  Sound.success();
  hudMessage(i, 'Benchmark 3D en cours…');
  updateHud(i);
}

function finish(i) {
  i.finished = true;
  i.benchmarkProgressActive = false;
  Sound.complete();
  const result = {
    score: Math.max(10, 20 - i.errors * 2),
    errors: i.errors,
    timeMs: Date.now() - i.startTime,
    resourceId: i.options.resourceId || null,
    cardId: i.options.cardId || null
  };
  i.bestScore = i.bestScore === null ? result.score : Math.max(i.bestScore, result.score);
  saveProgress(i);
  updateHud(i);

  const overlay = document.createElement('div');
  overlay.className = 'atelier-overlay';
  overlay.innerHTML =
    '<div class="ao-big">🎉</div><h2>Atelier validé !</h2>' +
    '<p>Note : <strong>' + result.score + '/20</strong> · Erreurs : <strong>' + result.errors +
    '</strong> · Objectifs et progression sauvegardés.</p>';
  const actions = document.createElement('div');
  actions.className = 'ao-actions';
  const replay = document.createElement('button');
  replay.className = 'btn-light';
  replay.textContent = '↻ Rejouer';
  replay.addEventListener('click', function () { if (i.callbacks.onReplay) i.callbacks.onReplay(); });
  const exit = document.createElement('button');
  exit.className = 'btn-primary-light';
  exit.textContent = 'Retour →';
  exit.addEventListener('click', function () { if (i.callbacks.onExit) i.callbacks.onExit(); });
  actions.appendChild(replay);
  actions.appendChild(exit);
  overlay.appendChild(actions);
  i.container.appendChild(overlay);

  if (i.callbacks.onComplete) i.callbacks.onComplete(result);
}

/* ---------- Caméra : presets avec transition fluide ---------- */
function setPreset(i, name) {
  const p = PRESETS[name];
  if (!p) return;
  i.cameraTween = {
    fromPos: i.camera.position.clone(),
    toPos: new THREE.Vector3().fromArray(p.pos),
    fromTarget: i.controls.target.clone(),
    toTarget: new THREE.Vector3().fromArray(p.target),
    start: Date.now(),
    duration: 700
  };
}

/* ---------- Post-traitements (fallback rendu direct) ---------- */
function setupComposer(i, width, height) {
  i.composer = null;
  try {
    const composer = new EffectComposer(i.renderer);
    composer.addPass(new RenderPass(i.scene, i.camera));
    const ssao = new SSAOPass(i.scene, i.camera, width, height);
    ssao.kernelRadius = 8;
    ssao.minDistance = 0.001;
    ssao.maxDistance = 0.1;
    composer.addPass(ssao);
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.35, 0.5, 0.85));
    composer.addPass(new ShaderPass(GammaCorrectionShader));
    i.composer = composer;
  } catch (e) {
    i.composer = null;
  }
}

/* ---------- Raycasting & interactions ---------- */
function findNamedAncestor(obj) {
  let o = obj;
  while (o) {
    if (NAMED_PARTS.indexOf(o.name) !== -1) return o.name;
    o = o.parent;
  }
  return null;
}

function componentInfo(i, name) {
  const e = i.engine;
  if (name === 'gpu') return 'Carte graphique : ' + (e.state.gpu.installed ? 'installée' : 'absente') + (e.state.gpu.installed ? (e.state.gpu.powerCable ? ' — alimentée ✓' : ' — alimentation manquante') : '');
  if (name === 'ram-stick') return 'RAM : ' + e.totalRamGB() + ' Go' + (e.ramSeatedOk() ? ' — en place ✓' : ' — contact incomplet');
  if (name === 'atx-cable') return 'Alimentation ATX : ' + (e.state.psu.atxConnected ? 'branchée ✓' : 'non branchée');
  if (name === 'gpu-cable') return 'Alimentation PCIe : ' + (e.state.gpu.powerCable ? 'branchée ✓' : 'non branchée');
  if (name === 'sata-cable' || name === 'ssd') return 'SSD 480Go : ' + (e.state.sataConnected ? 'détecté ✓' : 'non détecté (câble SATA)');
  if (name === 'pc-case') return 'Boîtier ouvert — cliquez sur le moniteur pour le Zoom Écran';
  return '';
}

function bindEvents(i) {
  const dom = i.renderer.domElement;

  i.onDown = function (e) {
    i.downPos = { x: e.clientX, y: e.clientY };
    i.moved = false;
  };
  i.onMove = function (e) {
    if (!i.downPos) return;
    const dx = e.clientX - i.downPos.x;
    const dy = e.clientY - i.downPos.y;
    if (dx * dx + dy * dy > 36) i.moved = true;
  };
  i.onUp = function (e) {
    if (i.moved || !i.downPos || i.finished) { i.downPos = null; return; }
    const rect = dom.getBoundingClientRect();
    i.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    i.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    i.raycaster.setFromCamera(i.pointer, i.camera);
    // Clic sur le moniteur = Zoom Écran OS
    if (i.raycaster.intersectObject(i.screenMesh, false).length) {
      i.osScreen.openFullscreen();
      i.downPos = null;
      return;
    }
    // Clic sur un composant = information d'état
    const hits = i.raycaster.intersectObject(i.pcCase, true);
    if (hits.length) {
      const name = findNamedAncestor(hits[0].object);
      const info = componentInfo(i, name);
      if (info) hudMessage(i, info);
    }
    i.downPos = null;
  };
  i.onKey = function (e) {
    if (e.key === 'Escape') {
      if (i.osScreen.isFullscreenOpen()) i.osScreen.closeFullscreen();
      else if (i.callbacks.onExit) i.callbacks.onExit();
      return;
    }
    const map = { '1': 'INSTALL', '2': 'REMOVE', '3': 'CABLE', 'p': 'POWER', 'P': 'POWER', '4': 'POWER' };
    const action = map[e.key];
    if (action) { e.preventDefault(); doAction(i, action); return; }
    if (e.key === 'b' || e.key === 'B') {
      const step = i.steps[i.currentStep];
      if (step && step.action === 'BENCH') startBenchmark(i);
      else hudMessage(i, 'Le benchmark sera disponible à la fin du scénario.');
    }
  };
  i.onResize = function () {
    if (i.disposed) return;
    const w = i.container.clientWidth || window.innerWidth;
    const h = i.container.clientHeight || window.innerHeight;
    i.camera.aspect = w / h;
    i.camera.updateProjectionMatrix();
    i.renderer.setSize(w, h);
    if (i.composer) i.composer.setSize(w, h);
  };

  dom.addEventListener('pointerdown', i.onDown);
  window.addEventListener('pointermove', i.onMove);
  window.addEventListener('pointerup', i.onUp);
  window.addEventListener('keydown', i.onKey);
  window.addEventListener('resize', i.onResize);
}

/* ---------- Boucle de rendu ---------- */
function animate(i) {
  if (i.disposed) return;
  i.rafId = requestAnimationFrame(function () { animate(i); });
  const now = Date.now();
  const dt = Math.min(0.1, (now - i.lastTime) / 1000);
  i.lastTime = now;

  i.controls.update();
  i.engine.tick(dt);

  if (i.cameraTween) {
    const tw = i.cameraTween;
    const t = Math.min(1, (now - tw.start) / tw.duration);
    const e = 1 - Math.pow(1 - t, 3);
    i.camera.position.lerpVectors(tw.fromPos, tw.toPos, e);
    i.controls.target.lerpVectors(tw.fromTarget, tw.toTarget, e);
    if (t >= 1) i.cameraTween = null;
  }

  i.fans.forEach(function (f) { f.rotation.z += i.fanSpeed; });

  // Benchmark : progression puis validation
  if (i.benchmarkProgressActive) {
    const p = Math.min(1, (now - i.benchmarkStart) / 3000);
    if (p >= 1) {
      i.benchmarkProgressActive = false;
      i.engine.completeBenchmark();
      const step = i.steps[i.currentStep];
      if (step && step.action === 'BENCH') {
        Sound.success();
        hudMessage(i, 'Benchmark terminé : score ' + i.engine.state.benchmarkScore);
        advance(i);
      } else {
        updateHud(i);
      }
    }
  }

  // Rafraîchit la texture OS et le HUD ~2 fois/seconde
  if (now - i.lastOsRender > 500) {
    i.lastOsRender = now;
    i.osScreen.renderTexture();
    updateHud(i);
  }

  try {
    if (i.composer) i.composer.render();
    else i.renderer.render(i.scene, i.camera);
  } catch (err) {
    i.composer = null;
    i.renderer.render(i.scene, i.camera);
  }
}

/* ---------- Cycle de vie public ---------- */
function dispose(i) {
  i.disposed = true;
  if (i.rafId) cancelAnimationFrame(i.rafId);
  const dom = i.renderer.domElement;
  dom.removeEventListener('pointerdown', i.onDown);
  window.removeEventListener('pointermove', i.onMove);
  window.removeEventListener('pointerup', i.onUp);
  window.removeEventListener('keydown', i.onKey);
  window.removeEventListener('resize', i.onResize);
  if (i.osScreen) i.osScreen.destroy();
  if (i.composer && i.composer.dispose) { try { i.composer.dispose(); } catch (e) { /* ignore */ } }
  if (i.controls) i.controls.dispose();
  i.renderer.dispose();
  i.container.innerHTML = '';
}

function mountAtelier(container, options, callbacks) {
  unmountAtelier();
  inst = create(container, options || {}, callbacks);
  return inst;
}

function unmountAtelier() {
  if (inst) { dispose(inst); inst = null; }
}

function isAtelierMounted() {
  return !!inst;
}


/* ---------- Namespace de scène utilisé par l'atelier ---------- */
const SYScene = {
  setupEnvironment: setupEnvironment,
  material: material,
  addBox: addBox,
  makeWallpaperTexture: makeWallpaperTexture,
  makePosterTexture: makePosterTexture,
  makeWoodTexture: makeWoodTexture,
  makeScreenOffTexture: makeScreenOffTexture,
  buildRoom: buildRoom,
  buildDeskSetup: buildDeskSetup,
  makeFan: makeFan,
  tubeCable: tubeCable,
  buildPCCase: buildPCCase
};

/* ---------- Exports publics (montage + tests) ---------- */
export { mountAtelier, unmountAtelier, isAtelierMounted, createPCEngine, SCENARIOS, getScenario };

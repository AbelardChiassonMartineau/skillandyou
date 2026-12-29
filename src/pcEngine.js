/* ============================================================
   Skill & You — Moteur matériel PC & OS (logique pure, ES module)
   Simule : compatibilité RAM, alimentation (watts), câbles,
   température / throttling, codes POST/BIOS, commandes de
   diagnostic et brouillon de ticket. Aucune dépendance Three.js.
   ============================================================ */
export function createPCEngine(scenario) {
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

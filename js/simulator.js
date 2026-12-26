/* ============================================================
   Skill & You — Moteur de simulateurs 3D (Three.js r128)
   - Scène 3D avec caméra orbitale (OrbitControls)
   - Deux mécaniques : glisser-déposer de fils ('wires')
     et clics séquentiels sur composants ('sequence')
   - Retour visuel (flashs, halos d'aide) et sonore (WebAudio)
   - Chronomètre, score de précision, compteur d'erreurs
   ============================================================ */
window.SYSimulator = (function () {
  'use strict';

  let active = null; // instance de simulateur en cours

  /* ---------- Effets sonores (WebAudio, aucun asset externe) ---------- */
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
    click: function () { this.tone(500, 0.06, 'square', 0.04, 0); },
    success: function () { this.tone(660, 0.1, 'sine', 0.08, 0); this.tone(880, 0.14, 'sine', 0.08, 0.09); },
    error: function () { this.tone(150, 0.3, 'sawtooth', 0.06, 0); },
    complete: function () {
      const self = this;
      [523, 659, 784, 1047].forEach(function (f, i) { self.tone(f, 0.18, 'sine', 0.08, i * 0.12); });
    }
  };

  /* ---------- Utilitaires de construction 3D ---------- */
  function material(hex, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.6, metalness: 0.25 }, opts || {}));
  }

  function addBox(scene, w, h, d, x, y, z, hex, opts) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(hex, opts));
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }

  function addGrid(scene) {
    const grid = new THREE.GridHelper(14, 14, 0x334155, 0x1e293b);
    grid.position.y = -0.01;
    scene.add(grid);
  }

  /* ---------- Décors statiques par scénario ---------- */
  const Backdrops = {
    // Tableau électrique : armoire, rail, disjoncteur, barrette PE, plateau à fils
    panel: function (scene) {
      addBox(scene, 2.6, 2.2, 0.3, 0, 1.4, -0.55, 0x475569);
      addBox(scene, 2.2, 0.08, 0.12, 0, 1.2, -0.35, 0x94a3b8);
      addBox(scene, 0.7, 1.0, 0.4, 0, 1.55, -0.35, 0x1e293b);   // disjoncteur
      addBox(scene, 0.2, 0.16, 0.12, 0, 2.12, -0.2, 0x0f172a);  // levier
      addBox(scene, 0.8, 0.15, 0.15, 0, 0.9, -0.35, 0x94a3b8);  // barrette PE
      addBox(scene, 3.6, 0.08, 1.3, 0, 0.04, 1.35, 0x334155);   // plateau à fils
      addGrid(scene);
    },
    // Prise connectée murale
    outlet: function (scene) {
      addBox(scene, 1.3, 1.7, 0.15, 0, 1.5, -0.45, 0xcbd5e1);
      addBox(scene, 0.7, 0.7, 0.25, 0, 1.6, -0.25, 0xf8fafc);   // corps de prise
      addBox(scene, 0.5, 0.12, 0.12, 0, 1.1, -0.3, 0x94a3b8);   // zone vis PE
      addBox(scene, 3.6, 0.08, 1.3, 0, 0.04, 1.35, 0x334155);
      addGrid(scene);
    },
    // Bloc moteur
    engine: function (scene) {
      addBox(scene, 2.6, 1.2, 1.6, 0, 0.6, 0, 0x475569);        // bloc
      addBox(scene, 2.0, 0.3, 1.2, 0, 1.35, 0, 0x64748b);       // culasse
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 20), material(0x94a3b8));
      mount.position.set(0.9, 1.2, 0.5);
      scene.add(mount);                                          // support du filtre / joint
      addGrid(scene);
    },
    // Frein à disque
    wheel: function (scene) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 32), material(0x9ca3af, { metalness: 0.7 }));
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 1.2, -0.05);
      scene.add(disc);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24), material(0x64748b));
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0, 1.2, -0.15);
      scene.add(hub);
      addGrid(scene);
    },
    // Plan de travail pâtisserie
    table: function (scene) {
      addBox(scene, 3.6, 0.15, 2.4, 0, -0.08, 0.3, 0x8d6e63);   // plateau
      [[-1.6, -0.8], [1.6, -0.8], [-1.6, 1.4], [1.6, 1.4]].forEach(function (p) {
        addBox(scene, 0.12, 1.0, 0.12, p[0], -0.6, p[1], 0x6d4c41);
      });
      addGrid(scene);
    },
    // Poste de soin / coiffure
    vanity: function (scene) {
      addBox(scene, 3.4, 0.12, 1.6, 0, -0.06, 0.3, 0xf1f5f9);   // plan de travail
      addBox(scene, 1.6, 1.2, 0.06, 0, 1.7, -0.65, 0x93c5fd, { metalness: 0.8, roughness: 0.1 }); // miroir
      const bust = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.5, 20), material(0xfcd9b8));
      bust.position.set(0, 0.75, -0.35);
      scene.add(bust);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 24), material(0xfcd9b8));
      head.position.set(0, 1.15, -0.35);
      scene.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), material(0x4a2c1a));
      hair.position.set(0, 1.22, -0.42);
      hair.scale.set(1, 0.85, 1);
      scene.add(hair);
      addGrid(scene);
    }
  };

  /* ---------- Poste PC de marque (vue première personne) ---------- */
  // Texture d'écran générée : helpers visuel « Skill & You » dans la 3D
  function makeScreenTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 288;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 512, 288);
    grad.addColorStop(0, '#0b1120');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 288);
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(0, 238, 512, 6); // liseré accent marque
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 54px Arial';
    ctx.fillText('Skill & You', 256, 130);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '28px Arial';
    ctx.fillText('Simulateur 3D', 256, 182);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Bureau latéral avec écran PC, clavier et souris, face à l'apprenant
  function addWorkstation(scene) {
    const g = new THREE.Group();
    addBox(g, 1.5, 0.08, 0.95, 0, 0.75, 0, 0x475569); // plateau du bureau
    [[-0.65, -0.4], [0.65, -0.4], [-0.65, 0.4], [0.65, 0.4]].forEach(function (p) {
      addBox(g, 0.08, 0.75, 0.08, p[0], 0.375, p[1], 0x334155); // pieds
    });
    addBox(g, 0.3, 0.03, 0.2, 0, 0.8, -0.15, 0x1e293b); // socle écran
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 16), material(0x334155));
    stand.position.set(0, 0.95, -0.15);
    g.add(stand);
    addBox(g, 1.0, 0.6, 0.05, 0, 1.35, -0.15, 0x0f172a); // châssis écran
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.52),
      new THREE.MeshBasicMaterial({ map: makeScreenTexture() })
    );
    screen.position.set(0, 1.35, -0.122);
    g.add(screen);
    addBox(g, 0.62, 0.03, 0.22, 0, 0.8, 0.25, 0x1e293b); // clavier
    const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), material(0x1e293b));
    mouse.position.set(0.45, 0.81, 0.25);
    mouse.scale.set(1, 0.6, 1.4);
    g.add(mouse);
    g.position.set(-2.0, 0, -0.8);
    g.rotation.y = 0.45; // orienté vers le centre de la scène
    scene.add(g);
  }

  /* ---------- Points de vue : première personne / orbite ---------- */
  const FP_VIEWS = {
    panel: { pos: [0.2, 1.55, 2.7], target: [0, 1.35, -0.3] },
    outlet: { pos: [0.2, 1.5, 2.4], target: [0, 1.35, -0.3] },
    engine: { pos: [0.2, 1.75, 3.1], target: [0, 0.8, 0] },
    wheel: { pos: [0.2, 1.7, 3.2], target: [0, 1.0, 0] },
    table: { pos: [0.2, 1.5, 2.0], target: [0, 0.25, 0.2] },
    vanity: { pos: [0.2, 1.5, 1.9], target: [0, 0.4, 0] }
  };

  function applyView(inst, mode) {
    inst.viewMode = mode;
    if (mode === 'fp') {
      inst.controls.enabled = false;
      const v = FP_VIEWS[inst.config.backdrop] || FP_VIEWS.table;
      inst.fpBase = new THREE.Vector3().fromArray(v.pos);
      inst.fpTarget = new THREE.Vector3().fromArray(v.target);
      inst.camera.position.copy(inst.fpBase);
      inst.camera.lookAt(inst.fpTarget);
    } else {
      inst.controls.enabled = true;
      inst.camera.position.fromArray(inst.config.camera || [3.5, 3, 4.5]);
      const isTable = inst.config.backdrop === 'table' || inst.config.backdrop === 'vanity';
      inst.controls.target.fromArray(isTable ? [0, 0.3, 0.3] : [0, 1, 0]);
      inst.controls.update();
    }
    if (inst.hud.viewBtn) {
      inst.hud.viewBtn.textContent = mode === 'fp' ? '🎥 Vue orbite' : '👤 Vue 1ère pers.';
    }
  }

  /* ---------- Instance de simulateur ---------- */
  function createInstance(container, config, options, callbacks) {
    const inst = {
      container: container,
      config: config,
      options: options || {},
      callbacks: callbacks || {},
      scene: null, camera: null, renderer: null, controls: null,
      raycaster: new THREE.Raycaster(),
      pointer: new THREE.Vector2(),
      wires: [], terminals: [], parts: [],
      currentStep: 0,          // index (0-based) de l'étape en cours
      errors: 0, correct: 0,
      startTime: Date.now(),
      finished: false,
      dragging: null,          // fil en cours de glisser-déposer
      dragPlane: new THREE.Plane(),
      downPos: null, moved: false,
      viewMode: 'fp',          // 'fp' = première personne (défaut), 'orbit' = orbitale
      fpBase: null, fpTarget: null,
      mouseNDC: new THREE.Vector2(),
      hintTargets: [],
      rafId: null,
      hud: {},
      disposed: false
    };

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    inst.scene = new THREE.Scene();
    inst.scene.background = new THREE.Color(0x0b1120);
    inst.scene.fog = new THREE.Fog(0x0b1120, 14, 32);

    inst.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    inst.camera.position.fromArray(config.camera || [3.5, 3, 4.5]);

    inst.renderer = new THREE.WebGLRenderer({ antialias: true });
    inst.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    inst.renderer.setSize(width, height);
    // Rendu improved : encodage sRGB, tone mapping ACES et ombres douces
    inst.renderer.outputEncoding = THREE.sRGBEncoding;
    inst.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    inst.renderer.toneMappingExposure = 1.1;
    inst.renderer.shadowMap.enabled = true;
    inst.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(inst.renderer.domElement);

    inst.controls = new THREE.OrbitControls(inst.camera, inst.renderer.domElement);
    const isTable = config.backdrop === 'table' || config.backdrop === 'vanity';
    inst.controls.target.fromArray(isTable ? [0, 0.3, 0.3] : [0, 1, 0]);
    inst.controls.enableDamping = true;
    inst.controls.update();

    // Lumières : hémisphérique + clé avec ombres douces + remplissage
    inst.scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x334155, 0.55));
    inst.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(4, 8, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 25;
    key.shadow.bias = -0.0004;
    inst.scene.add(key);
    const fill = new THREE.DirectionalLight(0x94a3b8, 0.35);
    fill.position.set(-5, 4, -5);
    inst.scene.add(fill);

    // Sol recevant les ombres douces
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    inst.scene.add(ground);

    // Décor + objets interactifs
    (Backdrops[config.backdrop] || Backdrops.table)(inst.scene);
    if (config.type === 'wires') buildWires(inst); else buildSequence(inst);
    addWorkstation(inst.scene); // poste PC Skill & You devant l'apprenant

    // Ombres portées sur tous les meshes
    inst.scene.traverse(function (o) {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });

    buildHud(inst);
    updateHud(inst);
    setupHints(inst);
    bindEvents(inst);
    applyView(inst, 'fp'); // vue première personne par défaut
    animate(inst);
    return inst;
  }

  /* ---------- Construction : fils + bornes ---------- */
  function buildWires(inst) {
    const cfg = inst.config;
    const n = cfg.wires.length;

    cfg.wires.forEach(function (w, i) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16), material(w.hex, { roughness: 0.45 }));
      body.rotation.z = Math.PI / 2; // fil allongé horizontalement
      group.add(body);
      [-0.5, 0.5].forEach(function (x) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 12), material(0xcbd5e1, { metalness: 0.8 }));
        tip.rotation.z = Math.PI / 2;
        tip.position.x = x;
        group.add(tip);
      });
      group.position.set((i - (n - 1) / 2) * 1.2, 0.16, 1.35);
      group.userData = { kind: 'wire', id: w.id };
      inst.scene.add(group);
      inst.wires.push({ group: group, data: w, home: group.position.clone(), placed: false });
    });

    cfg.terminals.forEach(function (t) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), material(0xe2e8f0, { metalness: 0.8, roughness: 0.25 }));
      mesh.position.fromArray(t.position);
      mesh.userData = { kind: 'terminal', id: t.id, accept: t.accept };
      inst.scene.add(mesh);
      inst.terminals.push({ mesh: mesh, data: t });
    });
  }

  /* ---------- Construction : composants séquentiels ---------- */
  function buildSequence(inst) {
    inst.config.parts.forEach(function (p) {
      let geometry;
      if (p.shape === 'box') geometry = new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]);
      else if (p.shape === 'cylinder') geometry = new THREE.CylinderGeometry(p.radius, p.radius, p.height, 24);
      else if (p.shape === 'sphere') geometry = new THREE.SphereGeometry(p.radius, 24, 24);
      else geometry = new THREE.TorusGeometry(p.radius, p.tube, 16, 40); // torus par défaut

      const mesh = new THREE.Mesh(geometry, material(p.hex));
      mesh.position.fromArray(p.position);
      mesh.userData = { kind: 'part', id: p.id, step: p.step, visibleFromStep: p.visibleFromStep || 0, movesOnDone: p.movesOnDone || null, done: false };
      mesh.visible = !p.visibleFromStep || p.visibleFromStep <= 1;
      inst.scene.add(mesh);
      inst.parts.push({ mesh: mesh, data: p });
    });
  }

  /* ---------- HUD (chrono, score, erreurs, étape, jauge) ---------- */
  function buildHud(inst) {
    const hud = document.createElement('div');
    hud.className = 'sim-hud';
    hud.innerHTML =
      '<span class="hud-chip" data-hud="time">⏱ 00:00</span>' +
      '<span class="hud-chip" data-hud="score">🎯 100 %</span>' +
      '<span class="hud-chip" data-hud="errors">❌ 0 erreur</span>' +
      '<span class="hud-chip" data-hud="step"></span>' +
      '<span class="hud-chip hud-msg" data-hud="msg" hidden></span>';
    inst.container.appendChild(hud);
    inst.hud.time = hud.querySelector('[data-hud="time"]');
    inst.hud.score = hud.querySelector('[data-hud="score"]');
    inst.hud.errors = hud.querySelector('[data-hud="errors"]');
    inst.hud.step = hud.querySelector('[data-hud="step"]');
    inst.hud.msg = hud.querySelector('[data-hud="msg"]');

    // Flash de retour visuel (vert = succès, rouge = erreur)
    inst.flashEl = document.createElement('div');
    inst.flashEl.className = 'sim-flash';
    inst.container.appendChild(inst.flashEl);

    // Jauge de température (scénario pâtisserie)
    if (inst.config.gauge) {
      const g = document.createElement('div');
      g.className = 'sim-gauge';
      inst.container.appendChild(g);
      inst.hud.gauge = g;
    }

    // Barre d'outils : recentrer la caméra / recommencer
    const toolbar = document.createElement('div');
    toolbar.className = 'sim-toolbar';
    toolbar.innerHTML =
      '<button class="btn btn-sm" data-act="view" title="Basculer vue première personne / orbite">👤 Vue 1ère pers.</button>' +
      '<button class="btn btn-sm" data-act="recenter" title="Recentrer la caméra">🎥 Recentrer</button>' +
      '<button class="btn btn-sm" data-act="replay" title="Recommencer l\'exercice">↻ Rejouer</button>';
    inst.container.appendChild(toolbar);
    inst.hud.viewBtn = toolbar.querySelector('[data-act="view"]');
    inst.hud.viewBtn.addEventListener('click', function () {
      applyView(inst, inst.viewMode === 'fp' ? 'orbit' : 'fp');
    });
    toolbar.querySelector('[data-act="recenter"]').addEventListener('click', function () {
      applyView(inst, inst.viewMode);
    });
    toolbar.querySelector('[data-act="replay"]').addEventListener('click', function () {
      if (inst.callbacks.onReplay) inst.callbacks.onReplay();
    });
  }

  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function precision(inst) {
    const total = inst.correct + inst.errors;
    if (total === 0) return 100;
    return Math.max(0, Math.round(100 * inst.correct / total));
  }

  function updateHud(inst) {
    if (inst.disposed) return;
    const end = inst.finished && inst.endTime ? inst.endTime : Date.now();
    inst.hud.time.textContent = '⏱ ' + fmtTime(end - inst.startTime);
    inst.hud.score.textContent = '🎯 ' + precision(inst) + ' %';
    inst.hud.errors.textContent = '❌ ' + inst.errors + (inst.errors > 1 ? ' erreurs' : ' erreur');
    inst.hud.step.textContent = '📍 Étape ' + Math.min(inst.currentStep + 1, inst.config.steps.length) + '/' + inst.config.steps.length;
    if (inst.hud.gauge) {
      const g = inst.config.gauge;
      const val = inst.currentStep > 0 ? g.values[Math.min(inst.currentStep - 1, g.values.length - 1)] : null;
      inst.hud.gauge.innerHTML = g.label + ' : <strong>' + (val === null ? '—' : String(val).replace('.', ',') + ' ' + g.unit) + '</strong>' +
        (inst.currentStep >= g.values.length ? ' <span style="color:#4ade80">✓ cible ' + g.target + '</span>' : ' <span class="muted">(cible ' + g.target + ')</span>');
    }
  }

  let msgTimer = null;
  function hudMessage(inst, text, ok) {
    const el = inst.hud.msg;
    el.hidden = false;
    el.textContent = text;
    el.className = 'hud-chip hud-msg ' + (ok ? 'success' : 'error');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { if (!inst.disposed) el.hidden = true; }, 2600);
  }

  function flash(inst, ok) {
    inst.flashEl.className = 'sim-flash ' + (ok ? 'ok' : 'ko');
    setTimeout(function () { if (!inst.disposed) inst.flashEl.className = 'sim-flash'; }, 350);
  }

  /* ---------- Aides visuelles (halo pulsant sur la cible) ---------- */
  function clearHints(inst) {
    inst.hintTargets.forEach(function (t) {
      if (t.mesh.userData && t.mesh.userData.done) return; // conserve le tint vert des composants validés
      if (t.mesh.material && t.mesh.material.emissive) {
        t.mesh.material.emissive.setHex(0x000000);
        t.mesh.material.emissiveIntensity = 1;
      }
    });
    inst.hintTargets = [];
  }

  function setupHints(inst) {
    clearHints(inst);
    if (!inst.options.hints || inst.finished) return;
    if (inst.config.type === 'wires') {
      const expected = inst.config.sequence[inst.currentStep];
      if (!expected) return;
      const wire = inst.wires.find(function (w) { return w.data.id === expected.wire; });
      const terminal = inst.terminals.find(function (t) { return t.data.id === expected.terminal; });
      if (wire && !wire.placed) inst.hintTargets.push({ mesh: wire.group.children[0] });
      if (terminal) inst.hintTargets.push({ mesh: terminal.mesh });
    } else {
      inst.parts.forEach(function (p) {
        if (p.mesh.visible && p.data.step === inst.currentStep + 1 && !p.mesh.userData.done) {
          inst.hintTargets.push({ mesh: p.mesh });
        }
      });
    }
    inst.hintTargets.forEach(function (t) {
      if (t.mesh.material && t.mesh.material.emissive) t.mesh.material.emissive.setHex(0x6366f1);
    });
  }

  /* ---------- Avancement / erreur / fin ---------- */
  function advance(inst) {
    inst.currentStep += 1;
    // Rend visibles les composants programmés pour cette étape
    if (inst.config.type === 'sequence') {
      inst.parts.forEach(function (p) {
        if (p.data.visibleFromStep) {
          p.mesh.visible = (inst.currentStep + 1) >= p.data.visibleFromStep;
        }
      });
    }
    updateHud(inst);
    if (inst.callbacks.onStep) inst.callbacks.onStep(inst.currentStep);
    if (inst.currentStep >= inst.config.steps.length) finish(inst);
    else setupHints(inst);
  }

  function registerError(inst, message) {
    inst.errors += 1;
    Sound.error();
    flash(inst, false);
    hudMessage(inst, message, false);
    updateHud(inst);
  }

  function finish(inst) {
    inst.finished = true;
    inst.endTime = Date.now();
    clearHints(inst);
    Sound.complete();
    const result = {
      precision: precision(inst),
      timeMs: inst.endTime - inst.startTime,
      errors: inst.errors
    };
    updateHud(inst);

    // Overlay de résultat
    const passed = result.precision >= 80;
    const overlay = document.createElement('div');
    overlay.className = 'sim-overlay';
    overlay.innerHTML =
      '<div class="big">' + (passed ? '🎉' : '💪') + '</div>' +
      '<h3>' + (passed ? 'Exercice réussi !' : 'Session terminée') + '</h3>' +
      '<p>Précision : <strong>' + result.precision + ' %</strong> · Temps : <strong>' + fmtTime(result.timeMs) +
      '</strong> · Erreurs : <strong>' + result.errors + '</strong></p>' +
      (passed ? '' : '<p style="color:#f87171">Précision minimale pour valider la répétition : 80 %. Réessayez !</p>');
    const actions = document.createElement('div');
    actions.className = 'modal-actions';
    const replay = document.createElement('button');
    replay.className = 'btn';
    replay.textContent = '↻ Rejouer';
    replay.addEventListener('click', function () { if (inst.callbacks.onReplay) inst.callbacks.onReplay(); });
    const exit = document.createElement('button');
    exit.className = 'btn btn-primary';
    exit.textContent = 'Continuer →';
    exit.addEventListener('click', function () { if (inst.callbacks.onExit) inst.callbacks.onExit(); });
    actions.appendChild(replay);
    actions.appendChild(exit);
    overlay.appendChild(actions);
    inst.container.appendChild(overlay);

    if (inst.callbacks.onSuccess) inst.callbacks.onSuccess(result);
  }

  /* ---------- Interactions souris / tactile ---------- */
  function kindOf(obj) {
    let o = obj;
    while (o) {
      if (o.userData && o.userData.kind) return o;
      o = o.parent;
    }
    return null;
  }

  function setPointer(inst, e) {
    const rect = inst.renderer.domElement.getBoundingClientRect();
    inst.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    inst.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    inst.raycaster.setFromCamera(inst.pointer, inst.camera);
  }

  function bindEvents(inst) {
    // Capture sur le conteneur : permet de bloquer OrbitControls pendant un glisser
    inst.onDown = function (e) {
      if (inst.finished) return;
      Sound.ensure();
      setPointer(inst, e);
      inst.downPos = { x: e.clientX, y: e.clientY };
      inst.moved = false;

      if (inst.config.type === 'wires') {
        const groups = inst.wires.filter(function (w) { return !w.placed; }).map(function (w) { return w.group; });
        const hits = inst.raycaster.intersectObjects(groups, true);
        if (hits.length) {
          const root = kindOf(hits[0].object);
          const wire = inst.wires.find(function (w) { return w.group === root; });
          if (wire) {
            inst.dragging = wire;
            inst.controls.enabled = false;
            const normal = inst.camera.getWorldDirection(new THREE.Vector3());
            inst.dragPlane.setFromNormalAndCoplanarPoint(normal, wire.group.position);
            e.stopPropagation(); // n'active pas la rotation de caméra
            e.preventDefault();
          }
        }
      }
    };

    inst.onMove = function (e) {
      // Suivi du pointeur pour le léger parallaxe en vue première personne
      const rect = inst.renderer.domElement.getBoundingClientRect();
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (inside) {
        inst.mouseNDC.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      } else {
        inst.mouseNDC.set(0, 0);
      }
      if (inst.downPos) {
        const dx = e.clientX - inst.downPos.x;
        const dy = e.clientY - inst.downPos.y;
        if (dx * dx + dy * dy > 36) inst.moved = true;
      }
      if (!inst.dragging) return;
      setPointer(inst, e);
      const target = new THREE.Vector3();
      if (inst.raycaster.ray.intersectPlane(inst.dragPlane, target)) {
        inst.dragging.group.position.copy(target);
      }
    };

    inst.onUp = function (e) {
      if (inst.finished) { inst.downPos = null; return; }

      if (inst.config.type === 'wires' && inst.dragging) {
        const wire = inst.dragging;
        inst.dragging = null;
        inst.controls.enabled = inst.viewMode === 'orbit';
        setPointer(inst, e);
        const hits = inst.raycaster.intersectObjects(inst.terminals.map(function (t) { return t.mesh; }), false);
        const expected = inst.config.sequence[inst.currentStep];
        if (hits.length) {
          const terminal = inst.terminals.find(function (t) { return t.mesh === kindOf(hits[0].object); });
          const good = terminal && terminal.data.accept === wire.data.id &&
            expected && expected.wire === wire.data.id && expected.terminal === terminal.data.id;
          if (good) {
            wire.placed = true;
            wire.group.position.copy(terminal.mesh.position);
            inst.correct += 1;
            Sound.success();
            flash(inst, true);
            hudMessage(inst, wire.data.label + ' raccordé sur ' + terminal.data.label + ' ✓', true);
            advance(inst);
          } else {
            let reason = 'Mauvaise borne pour ce fil.';
            if (terminal && terminal.data.accept !== wire.data.id) reason = 'Ce fil ne va pas sur ' + terminal.data.label + '.';
            else if (terminal) reason = 'Respectez l\'ordre des étapes.';
            registerError(inst, reason);
            wire.group.position.copy(wire.home); // le fil retourne à sa place
          }
        } else {
          wire.group.position.copy(wire.home);
        }
        inst.downPos = null;
        return;
      }

      // Mode séquence : un clic (sans déplacement) valide l'étape
      if (inst.config.type === 'sequence' && inst.downPos && !inst.moved) {
        setPointer(inst, e);
        const visible = inst.parts.filter(function (p) { return p.mesh.visible; }).map(function (p) { return p.mesh; });
        const hits = inst.raycaster.intersectObjects(visible, false);
        if (hits.length) {
          const root = kindOf(hits[0].object);
          const part = inst.parts.find(function (p) { return p.mesh === root; });
          if (part && !part.mesh.userData.done) {
            if (part.data.step === inst.currentStep + 1) {
              part.mesh.userData.done = true;
              inst.correct += 1;
              Sound.success();
              flash(inst, true);
              hudMessage(inst, part.data.label + ' ✓', true);
              if (part.data.movesOnDone) {
                part.mesh.position.x += part.data.movesOnDone[0];
                part.mesh.position.y += part.data.movesOnDone[1];
                part.mesh.position.z += part.data.movesOnDone[2];
              }
              if (part.mesh.material.emissive) part.mesh.material.emissive.setHex(0x16a34a);
              advance(inst);
            } else {
              registerError(inst, 'Mauvaise étape : ' + inst.config.steps[inst.currentStep]);
            }
          }
        }
      }
      inst.downPos = null;
    };

    inst.onResize = function () {
      if (inst.disposed) return;
      const w = inst.container.clientWidth || 800;
      const h = inst.container.clientHeight || 560;
      inst.camera.aspect = w / h;
      inst.camera.updateProjectionMatrix();
      inst.renderer.setSize(w, h);
    };

    inst.container.addEventListener('pointerdown', inst.onDown, true);
    window.addEventListener('pointermove', inst.onMove);
    window.addEventListener('pointerup', inst.onUp);
    window.addEventListener('resize', inst.onResize);
  }

  /* ---------- Boucle de rendu ---------- */
  function animate(inst) {
    if (inst.disposed) return;
    inst.rafId = requestAnimationFrame(function () { animate(inst); });
    if (inst.viewMode === 'orbit') {
      inst.controls.update();
    } else if (!inst.dragging && inst.fpBase) {
      // Léger parallaxe « tête » en vue première personne
      const tx = inst.fpBase.x + inst.mouseNDC.x * 0.18;
      const ty = inst.fpBase.y + inst.mouseNDC.y * 0.1;
      inst.camera.position.x += (tx - inst.camera.position.x) * 0.08;
      inst.camera.position.y += (ty - inst.camera.position.y) * 0.08;
      inst.camera.lookAt(inst.fpTarget);
    }

    // Pulsation des halos d'aide
    if (inst.hintTargets.length) {
      const intensity = 0.35 + 0.35 * Math.sin(Date.now() / 180);
      inst.hintTargets.forEach(function (t) {
        if (t.mesh.material && t.mesh.material.emissive) t.mesh.material.emissiveIntensity = intensity;
      });
    }

    inst.renderer.render(inst.scene, inst.camera);

    // Rafraîchit le chrono ~4 fois/seconde
    if (!inst._lastHud || Date.now() - inst._lastHud > 250) {
      inst._lastHud = Date.now();
      updateHud(inst);
    }
  }

  /* ---------- Cycle de vie public ---------- */
  function dispose(inst) {
    inst.disposed = true;
    if (inst.rafId) cancelAnimationFrame(inst.rafId);
    inst.container.removeEventListener('pointerdown', inst.onDown, true);
    window.removeEventListener('pointermove', inst.onMove);
    window.removeEventListener('pointerup', inst.onUp);
    window.removeEventListener('resize', inst.onResize);
    if (inst.controls) inst.controls.dispose();
    if (inst.renderer) {
      inst.renderer.dispose();
      if (inst.renderer.domElement.parentNode) inst.renderer.domElement.parentNode.removeChild(inst.renderer.domElement);
    }
    inst.container.innerHTML = '';
  }

  return {
    /** Monte un simulateur dans le conteneur fourni. */
    mount: function (container, config, options, callbacks) {
      this.unmount();
      if (typeof THREE === 'undefined' || typeof THREE.OrbitControls === 'undefined') {
        container.innerHTML = '<div class="sim-error-msg">⚠️ Three.js n\'a pas pu être chargé.<br>Une connexion internet est requise pour les CDN (Three.js, Tailwind).<br>Vérifiez votre connexion puis rechargez la page.</div>';
        return null;
      }
      active = createInstance(container, config, options, callbacks);
      return active;
    },
    unmount: function () {
      if (active) { dispose(active); active = null; }
    },
    isMounted: function () { return !!active; }
  };
})();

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
    // Switch réseau sur le bureau avec LEDs d'activité
    reseau: function (scene) {
      addBox(scene, 0.9, 0.12, 0.35, 0, 0.06, -0.4, 0x1f2937);
      for (let i = 0; i < 3; i++) {
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        led.position.set(-0.3 + i * 0.3, 0.13, -0.24);
        scene.add(led);
      }
      addGrid(scene);
    },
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
    // Plan de travail pâtisserie (le bureau commun est déjà construit)
    table: function (scene) {
      addGrid(scene);
    },
    // Poste de soin / coiffure
    vanity: function (scene) {
      addBox(scene, 1.6, 1.2, 0.06, 0, 1.4, -2.33, 0x93c5fd, { metalness: 0.8, roughness: 0.1 }); // miroir mural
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

  /* ---------- Environnement « atelier PC » en vue première personne ---------- */
  // Papier peint « galaxie » pour l'écran du moniteur (texture générée)
  function makeWallpaperTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 288;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 288);
    grad.addColorStop(0, '#0b1026');
    grad.addColorStop(0.55, '#312e81');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 288);
    for (let i = 0; i < 90; i++) { // étoiles
      const x = Math.random() * 512;
      const y = Math.random() * 190;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')';
      ctx.fillRect(x, y, 1.6, 1.6);
    }
    ctx.fillStyle = '#020617'; // silhouette de montagne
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

  // Poster mural aux couleurs Skill & You
  function makePosterTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 340;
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

  // Texture bois procédurale (veines) pour le bureau et le sol
  function makeWoodTexture(baseColor, repeatX, repeatY) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { // veines du bois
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

  // Pièce : sol bois, murs, plinthes et posters
  function buildRoom(scene) {
    const floorTex = makeWoodTexture('#6d4c41', 4, 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.75;
    floor.receiveShadow = true;
    scene.add(floor);
    addBox(scene, 9, 3.2, 0.1, 0, 0.85, -2.4, 0x64748b);   // mur du fond
    addBox(scene, 0.1, 3.2, 7, -3.6, 0.85, 0.5, 0x64748b); // mur latéral
    addBox(scene, 9, 0.12, 0.06, 0, -0.69, -2.33, 0x475569); // plinthe
    const poster1 = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.05), new THREE.MeshBasicMaterial({ map: makeWallpaperTexture() }));
    poster1.position.set(-1.3, 1.35, -2.34);
    scene.add(poster1);
    const poster2 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.0), new THREE.MeshBasicMaterial({ map: makePosterTexture() }));
    poster2.position.set(0.1, 1.4, -2.34);
    scene.add(poster2);
  }

  // Bureau en bois avec moniteur (papier peint galaxie), clavier et souris
  function buildDeskSetup(scene) {
    const deskTex = makeWoodTexture('#8d6e63', 2, 1);
    const desktop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 2.4), new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.75 }));
    desktop.position.set(0, -0.04, 0.4);
    scene.add(desktop); // plateau en bois texturé
    [[-2.25, -0.65], [2.25, -0.65], [-2.25, 1.45], [2.25, 1.45]].forEach(function (p) {
      addBox(scene, 0.1, 0.75, 0.1, p[0], -0.375, p[1], 0x5d4037); // pieds
    });
    // Moniteur à gauche du bureau
    addBox(scene, 0.28, 0.03, 0.2, -1.75, 0.015, -0.55, 0x1e293b);
    addBox(scene, 0.06, 0.35, 0.05, -1.75, 0.2, -0.55, 0x1e293b);
    addBox(scene, 1.1, 0.65, 0.05, -1.75, 0.65, -0.55, 0x0f172a);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 0.57),
      new THREE.MeshBasicMaterial({ map: makeWallpaperTexture() })
    );
    screen.position.set(-1.75, 0.65, -0.522);
    scene.add(screen);
    // Clavier détaillé : base + rangées de touches individuelles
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

  // Ventilateur stylisé : moyeu + pales dans un groupe rotatif (animation jeu vidéo)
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

  // Câble gainé réaliste le long d'une courbe (TubeGeometry)
  function tubeCable(points, hex) {
    const curve = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3().fromArray(p); }));
    const geo = new THREE.TubeGeometry(curve, 24, 0.015, 8, false);
    return new THREE.Mesh(geo, material(hex));
  }

  // Tour PC ouverte avec composants (carte mère, ventirad, RAM, GPU, alim, câbles)
  function buildPCCase(scene, position, rotY, opts, fans) {
    opts = opts || {};
    const withGpu = opts.withGpu !== false;
    const g = new THREE.Group();
    // Châssis blanc, face et flanc droit ouverts
    addBox(g, 0.9, 0.05, 1.0, 0, 0.025, 0, 0xe2e8f0);       // fond
    addBox(g, 0.9, 0.05, 1.0, 0, 1.275, 0, 0xe2e8f0);       // dessus
    addBox(g, 0.9, 1.3, 0.05, 0, 0.65, -0.475, 0xe2e8f0);   // panneau arrière
    addBox(g, 0.05, 1.3, 1.0, -0.425, 0.65, 0, 0xe2e8f0);   // flanc gauche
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
    // Ventilateurs de boîtier animés
    [[-0.25, 0.95, 0.4], [-0.25, 0.3, 0.4]].forEach(function (p) {
      const caseFan = makeFan(0.12, 5);
      caseFan.position.set(p[0], p[1], p[2]);
      g.add(caseFan);
      if (fans) fans.push(caseFan);
    });
    // Barrettes RAM
    addBox(g, 0.04, 0.35, 0.08, -0.2, 0.75, -0.25, 0x7c3aed);
    addBox(g, 0.04, 0.35, 0.08, -0.13, 0.75, -0.25, 0x7c3aed);
    // LEDs de carte mère émissives (révélées par le bloom)
    [[1.0, 0x22c55e], [0.95, 0x6366f1], [0.9, 0xf59e0b]].forEach(function (p) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: p[1] }));
      led.position.set(0.25, p[0], -0.27);
      g.add(led);
    });
    // Carte graphique avec double ventilateur animé
    if (withGpu) {
      addBox(g, 0.5, 0.12, 0.25, 0.05, 0.45, -0.1, 0x111827);
      [-0.12, 0.12].forEach(function (dx) {
        const fan = makeFan(0.065, 5);
        fan.position.set(0.05 + dx, 0.45, 0.035);
        g.add(fan);
        if (fans) fans.push(fan);
      });
      addBox(g, 0.05, 0.2, 0.06, 0.32, 0.45, -0.45, 0xcbd5e1); // bride GPU
    }
    // Alimentation + disque dur
    addBox(g, 0.5, 0.25, 0.4, 0, 0.18, -0.2, 0x0f172a);
    addBox(g, 0.35, 0.08, 0.25, 0.2, 0.2, 0.25, 0x334155);
    // Câbles de connexion gainés le long de courbes réalistes
    g.add(tubeCable([[-0.15, 0.3, -0.2], [-0.2, 0.5, -0.1], [0.0, 0.6, -0.25], [0.2, 0.7, -0.3]], 0xdc2626));
    g.add(tubeCable([[0.1, 0.3, -0.25], [0.25, 0.45, -0.1], [0.3, 0.6, -0.2], [0.28, 0.72, -0.3]], 0x111827));
    g.position.fromArray(position);
    g.rotation.y = rotY || 0;
    scene.add(g);
  }

  /* ---------- Points de vue : première personne / orbite ---------- */
  const FP_VIEWS = {
    pc: { pos: [0.5, 1.05, 2.3], target: [0, 0.55, -0.3] },
    'pc-gpu': { pos: [0.5, 1.05, 2.3], target: [0, 0.55, -0.3] },
    panel: { pos: [0.2, 1.55, 2.7], target: [0, 1.35, -0.3] },
    outlet: { pos: [0.2, 1.5, 2.4], target: [0, 1.35, -0.3] },
    engine: { pos: [0.3, 1.15, 2.6], target: [0, 0.7, 0] },
    wheel: { pos: [0.3, 1.15, 2.7], target: [0, 0.9, 0] },
    table: { pos: [0.3, 1.1, 2.2], target: [0, 0.25, 0.2] },
    vanity: { pos: [0.3, 1.1, 2.1], target: [0, 0.4, 0] }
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

  /* ---------- Post-traitements : ambient occlusion + bloom ---------- */
  function setupComposer(inst, width, height) {
    inst.composer = null;
    if (typeof THREE.EffectComposer === 'undefined' || typeof THREE.SSAOPass === 'undefined' || typeof THREE.UnrealBloomPass === 'undefined') return;
    try {
      const composer = new THREE.EffectComposer(inst.renderer);
      composer.addPass(new THREE.RenderPass(inst.scene, inst.camera));
      const ssao = new THREE.SSAOPass(inst.scene, inst.camera, width, height);
      ssao.kernelRadius = 8;
      ssao.minDistance = 0.001;
      ssao.maxDistance = 0.1;
      composer.addPass(ssao);
      const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(width, height), 0.35, 0.5, 0.85);
      composer.addPass(bloom);
      if (typeof THREE.GammaCorrectionShader !== 'undefined') {
        composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
      }
      inst.composer = composer;
    } catch (e) {
      inst.composer = null; // fallback : rendu direct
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
      wires: [], terminals: [], parts: [], fans: [],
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
      composer: null,          // post-traitements (SSAO + bloom) si disponibles
      tweens: [],              // animations fluides de déplacement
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

    // Environnement atelier PC : pièce, bureau, tour ouverte
    buildRoom(inst.scene);
    buildDeskSetup(inst.scene);
    const isPcTask = config.backdrop === 'pc' || config.backdrop === 'pc-gpu';
    buildPCCase(inst.scene, isPcTask ? [0, 0, -0.35] : [1.9, 0, -0.5], isPcTask ? 0 : -0.35, { withGpu: config.backdrop !== 'pc-gpu' }, inst.fans);
    // Lumières d'ambiance RGB style jeu vidéo (halo écran + casing)
    const rgbScreen = new THREE.PointLight(0x6366f1, 0.5, 5);
    rgbScreen.position.set(-1.75, 0.9, 0.2);
    inst.scene.add(rgbScreen);
    const rgbCase = new THREE.PointLight(0xa855f7, 0.45, 5);
    rgbCase.position.set(1.2, 1.1, 0.2);
    inst.scene.add(rgbCase);
    if (!isPcTask) (Backdrops[config.backdrop] || Backdrops.table)(inst.scene);
    if (config.type === 'wires') buildWires(inst); else buildSequence(inst);

    // Ombres portées sur tous les meshes
    inst.scene.traverse(function (o) {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });

    buildHud(inst);
    updateHud(inst);
    setupHints(inst);
    bindEvents(inst);
    applyView(inst, 'fp'); // vue première personne par défaut
    setupComposer(inst, width, height);
    animate(inst);
    return inst;
  }

  /* ---------- Construction : fils + bornes ---------- */
  function buildWires(inst) {
    const cfg = inst.config;
    const n = cfg.wires.length;

    cfg.wires.forEach(function (w, i) {
      const group = new THREE.Group();
      if (w.flat) {
        // NAPPE plate (ex. câble ATX 24 pins)
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.7), material(w.hex, { roughness: 0.45 }));
        group.add(body);
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.12), material(0x1f2937));
        tip.position.z = -0.4;
        group.add(tip);
      } else {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16), material(w.hex, { roughness: 0.45 }));
        body.rotation.z = Math.PI / 2; // fil/câble allongé horizontalement
        group.add(body);
        [-0.5, 0.5].forEach(function (x) {
          const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 12), material(0xcbd5e1, { metalness: 0.8 }));
          tip.rotation.z = Math.PI / 2;
          tip.position.x = x;
          group.add(tip);
        });
      }
      if (w.home) group.position.fromArray(w.home);
      else group.position.set((i - (n - 1) / 2) * 1.2, 0.16, 1.35);
      group.userData = { kind: 'wire', id: w.id };
      inst.scene.add(group);
      inst.wires.push({ group: group, data: w, home: group.position.clone(), placed: false });
    });

    cfg.terminals.forEach(function (t) {
      const size = t.size || [0.16, 0.16, 0.16];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material(0xe2e8f0, { metalness: 0.8, roughness: 0.25 }));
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
    // Bouton Exit style jeu (retour à l'onglet répétition)
    const exit = document.createElement('button');
    exit.className = 'game-exit';
    exit.textContent = 'Exit';
    exit.addEventListener('click', function () { if (inst.callbacks.onExit) inst.callbacks.onExit(); });
    inst.container.appendChild(exit);

    const hud = document.createElement('div');
    hud.className = 'sim-hud';
    hud.innerHTML =
      '<span class="hud-chip" data-hud="time">⏱ 00:00</span>' +
      '<span class="hud-chip" data-hud="score">🎯 100 %</span>' +
      '<span class="hud-chip" data-hud="errors">❌ 0 erreur</span>' +
      '<span class="hud-chip" data-hud="step"></span>' +
      '<span class="hud-chip hud-msg" data-hud="msg" hidden></span>' +
      '<span class="hud-stats"><span class="hud-chip">NIVEAU 1</span><span class="hud-chip">⭐ <span data-hud="money">100</span></span></span>';
    inst.container.appendChild(hud);
    inst.hud.time = hud.querySelector('[data-hud="time"]');
    inst.hud.score = hud.querySelector('[data-hud="score"]');
    inst.hud.errors = hud.querySelector('[data-hud="errors"]');
    inst.hud.step = hud.querySelector('[data-hud="step"]');
    inst.hud.msg = hud.querySelector('[data-hud="msg"]');
    inst.hud.money = hud.querySelector('[data-hud="money"]');

    // Panneau d'objectifs style jeu : cases vertes (faites) / rouges (en cours)
    const objectives = document.createElement('div');
    objectives.className = 'game-objectives';
    let objHtml = '<h4>Objectifs : <span data-hud="objcount"></span></h4><ul>';
    inst.config.steps.forEach(function (s, i) {
      objHtml += '<li data-obj="' + i + '"><span class="obj-box"></span><span>' + s + '</span></li>';
    });
    objHtml += '</ul><div class="game-pc-status">Statut PC : <span data-hud="pcstatus">En cours</span></div>';
    objectives.innerHTML = objHtml;
    inst.container.appendChild(objectives);
    inst.hud.objectives = objectives;

    // Barre d'actions en bas de scène (slots numérotés de l'exercice)
    const actions = document.createElement('div');
    actions.className = 'game-actions';
    inst.config.steps.forEach(function (s, i) {
      const label = (inst.config.actionLabels && inst.config.actionLabels[i]) || ('ÉTAPE ' + (i + 1));
      actions.innerHTML += '<div class="game-action" data-action="' + i + '">' +
        '<span class="game-action-num">' + (i + 1) + '</span>' +
        '<span class="game-action-label">' + label + '</span></div>';
    });
    inst.container.appendChild(actions);
    inst.hud.actions = actions;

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
    if (inst.hud.money) inst.hud.money.textContent = precision(inst);
    if (inst.hud.objectives) {
      const counter = inst.hud.objectives.querySelector('[data-hud="objcount"]');
      counter.textContent = inst.currentStep + '/' + inst.config.steps.length;
      inst.hud.objectives.querySelectorAll('[data-obj]').forEach(function (li, i) {
        li.classList.toggle('done', i < inst.currentStep);
        li.classList.toggle('current', i === inst.currentStep && !inst.finished);
      });
      const status = inst.hud.objectives.querySelector('[data-hud="pcstatus"]');
      status.textContent = inst.finished ? 'Terminé ✓' : 'En cours';
      status.className = inst.finished ? 'obj-done-text' : 'obj-current-text';
    }
    if (inst.hud.actions) {
      inst.hud.actions.querySelectorAll('[data-action]').forEach(function (el, i) {
        el.classList.toggle('done', i < inst.currentStep);
        el.classList.toggle('active', i === inst.currentStep && !inst.finished);
      });
    }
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

  /* ---------- Animation fluide d'un déplacement (easeOutCubic dans la boucle) ---------- */
  function tweenPosition(inst, obj, target, duration) {
    inst.tweens.push({ obj: obj, from: obj.position.clone(), to: target.clone(), start: Date.now(), duration: duration || 300 });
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
            tweenPosition(inst, wire.group, terminal.mesh.position, 280);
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
            tweenPosition(inst, wire.group, wire.home, 250); // le fil retourne à sa place
          }
        } else {
          tweenPosition(inst, wire.group, wire.home, 250);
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
                const m = part.data.movesOnDone;
                tweenPosition(inst, part.mesh, part.mesh.position.clone().add(new THREE.Vector3(m[0], m[1], m[2])), 350);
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
      if (inst.composer) inst.composer.setSize(w, h);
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

    // Animation des ventilateurs (style jeu de simulation)
    inst.fans.forEach(function (f) { f.rotation.z += 0.15; });

    // Tweens d'animation douce (pose des câbles, déplacement des composants)
    const now = Date.now();
    inst.tweens = inst.tweens.filter(function (tw) {
      const t = Math.min(1, (now - tw.start) / tw.duration);
      const e = 1 - Math.pow(1 - t, 3);
      tw.obj.position.lerpVectors(tw.from, tw.to, e);
      return t < 1;
    });

    // Rendu via post-traitements si disponibles, sinon rendu direct
    try {
      if (inst.composer) inst.composer.render();
      else inst.renderer.render(inst.scene, inst.camera);
    } catch (err) {
      inst.composer = null;
      inst.renderer.render(inst.scene, inst.camera);
    }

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
    if (inst.composer && inst.composer.dispose) { try { inst.composer.dispose(); } catch (e) { /* ignore */ } }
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

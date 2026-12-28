/* ============================================================
   Skill & You — Atelier 3D interactif (plein écran)
   - Three.js avec caméra orbitale fluide + presets de vue
   - HUD style simulation PC : Exit, NIVEAU/BUDGET, Objectifs,
     PC Status, barre d'actions INSTALL / REMOVE / CABLE / POWER
     avec raccourcis clavier (1, 2, 3, P, B, Échap)
   - Scénarios adaptables : montage composants, upgrade RAM,
     diagnostic panne matérielle
   - Validation : callback onComplete (progression localStorage)
   ============================================================ */
window.SYAtelier = (function () {
  'use strict';

  let inst = null;

  /* ---------- Scénarios 3D adaptables ---------- */
  const SCENARIOS = {
    upgrade: {
      label: 'Mise à niveau RAM',
      firstObjective: 'Passer à 4 Go de RAM',
      initial: function (i) {
        if (i.ramOld) i.ramOld.visible = true;
        if (i.ramNew) i.ramNew.visible = false;
        if (i.atxCable) i.atxCable.visible = false;
        if (i.gpu) i.gpu.visible = true;
      },
      steps: [
        { id: 'remove-ram', action: 'REMOVE', msg: 'Ancienne barrette RAM retirée (+20 $ de revente)' },
        { id: 'install-ram', action: 'INSTALL', msg: 'Nouvelle barrette RAM 4 Go installée (-40 $)' },
        { id: 'cable-atx', action: 'CABLE', msg: "Alimentation 24 pins ATX branchée" },
        { id: 'boot', action: 'POWER', msg: 'PC démarré : Boot OS validé !' },
        { id: 'benchmark', action: 'BENCH', msg: "Lancez le benchmark : touche B ou clic sur l'écran" }
      ]
    },
    montage: {
      label: 'Montage / identification des composants',
      firstObjective: 'Installer la carte graphique (GPU)',
      initial: function (i) {
        if (i.gpu) i.gpu.visible = false;
        if (i.atxCable) i.atxCable.visible = false;
        if (i.ramNew) i.ramNew.visible = false;
      },
      steps: [
        { id: 'install-gpu', action: 'INSTALL', msg: 'Carte graphique installée dans le slot PCIe' },
        { id: 'cable-atx', action: 'CABLE', msg: "Câbles d'alimentation branchés" },
        { id: 'boot', action: 'POWER', msg: 'PC démarré : Boot OS validé !' },
        { id: 'benchmark', action: 'BENCH', msg: "Lancez le benchmark : touche B ou clic sur l'écran" }
      ]
    },
    diagnostic: {
      label: 'Diagnostic panne matérielle',
      firstObjective: 'Remplacer le composant défectueux',
      initial: function (i) {
        if (i.ramOld) i.ramOld.visible = true;
        if (i.ramNew) i.ramNew.visible = false;
        if (i.atxCable) i.atxCable.visible = true; // poste déjà câblé pour le diagnostic
      },
      steps: [
        { id: 'remove-ram', action: 'REMOVE', msg: 'Composant défectueux retiré (+20 $ de revente)' },
        { id: 'install-ram', action: 'INSTALL', msg: 'Composant neuf installé (-40 $)' },
        { id: 'boot', action: 'POWER', msg: 'Test de boot OS réussi !' },
        { id: 'benchmark', action: 'BENCH', msg: "Lancez le diagnostic / benchmark : touche B ou clic sur l'écran" }
      ]
    }
  };

  const PRESETS = {
    overview: { pos: [2.6, 1.9, 3.0], target: [0, 0.6, -0.3] },
    interior: { pos: [0.9, 1.05, 1.3], target: [0, 0.7, -0.35] },
    gpuRam: { pos: [1.1, 0.95, 0.9], target: [0.0, 0.6, -0.4] }
  };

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

  /* ---------- Construction de l'instance ---------- */
  function create(container, options, callbacks) {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const scenarioKey = SCENARIOS[options.scenario] ? options.scenario : 'upgrade';
    const scenario = SCENARIOS[scenarioKey];

    const i = {
      container: container,
      options: options,
      callbacks: callbacks || {},
      scenarioKey: scenarioKey,
      scenario: scenario,
      steps: scenario.steps,
      scene: null, camera: null, renderer: null, controls: null, composer: null,
      raycaster: new THREE.Raycaster(), pointer: new THREE.Vector2(),
      fans: [], fanSpeed: 0.15,
      currentStep: 0, errors: 0, budget: 120, booted: false,
      benchRunning: false, benchStart: 0,
      finished: false, disposed: false, startTime: Date.now(),
      cameraTween: null, rafId: null, hud: {}, downPos: null, moved: false,
      bootDoneAt: 0, firstDoneAt: 0
    };

    // Objectives dynamiques calculés depuis les étapes du scénario
    i.firstDoneAt = i.steps.findIndex(function (s) { return s.id === 'install-ram' || s.id === 'install-gpu'; }) + 1;
    i.bootDoneAt = i.steps.findIndex(function (s) { return s.id === 'boot'; }) + 1;

    i.scene = new THREE.Scene();
    i.scene.background = new THREE.Color(0x11161f);

    i.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    i.camera.position.fromArray(PRESETS.overview.pos);

    i.renderer = new THREE.WebGLRenderer({ antialias: true });
    i.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    i.renderer.setSize(width, height);
    i.renderer.outputEncoding = THREE.sRGBEncoding;
    i.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    i.renderer.toneMappingExposure = 1.1;
    i.renderer.shadowMap.enabled = true;
    i.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasWrap = document.createElement('div');
    canvasWrap.id = 'atelier-canvas';
    container.appendChild(canvasWrap);
    canvasWrap.appendChild(i.renderer.domElement);

    i.controls = new THREE.OrbitControls(i.camera, i.renderer.domElement);
    i.controls.target.fromArray(PRESETS.overview.target);
    i.controls.enableDamping = true;
    i.controls.update();

    // Lumières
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
    i.pcCase = SYScene.buildPCCase(i.scene, [0, 0, -0.35], 0, { withGpu: true }, i.fans);
    i.screen = i.scene.getObjectByName('monitor-screen');
    i.ramOld = i.scene.getObjectByName('ram-old');
    i.ramNew = i.scene.getObjectByName('ram-new');
    i.atxCable = i.scene.getObjectByName('atx-cable');
    i.gpu = i.scene.getObjectByName('gpu');

    i.scene.traverse(function (o) {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });

    scenario.initial(i); // état initial propre au scénario
    buildHud(i);
    updateHud(i);
    bindEvents(i);
    setupComposer(i, width, height);
    loadExternalModel(i);
    animate(i);
    return i;
  }

  /* ---------- Chargement du modèle externe (.glb/.gltf) ---------- */
  function loadExternalModel(i) {
    const url = window.SY_DATA.atelier.model;
    if (!url || !window.SYModels) return;
    window.SYModels.tryLoad(url, function (gltf) {
      if (i.disposed) return;
      i.pcCase.visible = false;
      const model = gltf.scene;
      model.position.set(0, 0, -0.35);
      i.scene.add(model);
      ['ram-old', 'ram-new', 'atx-cable', 'gpu', 'monitor-screen'].forEach(function (name) {
        const node = model.getObjectByName(name);
        if (!node) return;
        if (name === 'ram-old') i.ramOld = node;
        if (name === 'ram-new') i.ramNew = node;
        if (name === 'atx-cable') i.atxCable = node;
        if (name === 'gpu') i.gpu = node;
        if (name === 'monitor-screen') i.screen = node;
      });
      i.modelLoaded = true;
      if (i.callbacks.onModel) i.callbacks.onModel(true);
    }, function () {
      if (i.disposed) return;
      i.modelLoaded = false;
      if (i.callbacks.onModel) i.callbacks.onModel(false);
    });
  }

  /* ---------- HUD style Image 2 ---------- */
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
    [['overview', "Vue d'ensemble"], ['interior', 'Intérieur boîtier'], ['gpuRam', 'GPU / RAM']].forEach(function (p) {
      const b = document.createElement('button');
      b.className = 'atelier-preset';
      b.textContent = p[1];
      b.addEventListener('click', function () { setPreset(i, p[0]); });
      presets.appendChild(b);
    });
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
      '<li data-obj="first"><span class="obj-box"></span>' + i.scenario.firstObjective + '</li>' +
      '<li data-obj="boot"><span class="obj-box"></span>Le PC peut démarrer sur l\'OS</li>' +
      '<li data-obj="bench"><span class="obj-box"></span>Lancer le benchmark 3D</li>' +
      '</ul></div>' +
      '<div class="ao-section"><h4>PC Status :</h4>' +
      '<div class="ao-status"><span class="obj-box" data-hud="status-box"></span><span data-hud="status">Boîtier incomplet</span></div></div>';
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
    msgTimer = setTimeout(function () { if (!i.disposed) el.hidden = true; }, 3000);
  }

  function updateHud(i) {
    if (i.disposed) return;
    i.hud.budget.textContent = i.budget;
    setObj(i, 'first', i.currentStep >= i.firstDoneAt);
    setObj(i, 'boot', i.booted);
    setObj(i, 'bench', i.finished);

    let status = 'Boîtier incomplet';
    let ok = false;
    if (i.finished) { status = 'Validé ✓'; ok = true; }
    else if (i.benchRunning) { status = 'Benchmark en cours…'; }
    else if (i.booted) { status = "OS démarré — lancez le benchmark (B)"; }
    else if (i.currentStep >= i.bootDoneAt - 1) { status = 'Prêt au démarrage (POWER)'; }
    i.hud.status.textContent = status;
    i.hud.statusBox.className = 'obj-box ' + (ok ? 'box-done' : 'box-todo');

    const expected = !i.finished && i.currentStep < i.steps.length ? i.steps[i.currentStep].action : null;
    i.hud.actions.querySelectorAll('[data-action]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-action') === expected);
    });
  }

  function setObj(i, key, done) {
    const li = i.hud.objectives.querySelector('[data-obj="' + key + '"]');
    if (!li) return;
    li.classList.toggle('done', done);
    li.querySelector('.obj-box').className = 'obj-box ' + (done ? 'box-done' : 'box-todo');
  }

  /* ---------- Logique du scénario ---------- */
  function doAction(i, action) {
    if (i.finished || i.disposed) return;
    Sound.ensure();
    const step = i.steps[i.currentStep];
    if (!step) return;

    if (step.action === 'BENCH') {
      if (action === 'BENCH') startBenchmark(i);
      else wrongAction(i, step);
      return;
    }
    if (action !== step.action) { wrongAction(i, step); return; }

    if (step.id === 'remove-ram' && i.ramOld) { i.ramOld.visible = false; i.budget += 20; }
    if (step.id === 'install-ram' && i.ramNew) { i.ramNew.visible = true; i.budget -= 40; }
    if (step.id === 'install-gpu' && i.gpu) { i.gpu.visible = true; }
    if (step.id === 'cable-atx' && i.atxCable) { i.atxCable.visible = true; }
    if (step.id === 'boot' && i.screen) {
      i.booted = true;
      i.screen.material.map = i.screen.userData.wallpaper;
      i.screen.material.needsUpdate = true;
      i.fanSpeed = 0.35;
    }

    Sound.success();
    hudMessage(i, step.msg);
    i.currentStep += 1;
    updateHud(i);
  }

  function wrongAction(i, step) {
    i.errors += 1;
    Sound.error();
    hudMessage(i, 'Action incorrecte : utilisez ' + step.action);
  }

  function startBenchmark(i) {
    if (i.benchRunning) return;
    i.benchRunning = true;
    i.benchStart = Date.now();
    Sound.success();
    hudMessage(i, 'Benchmark 3D en cours…');
    updateHud(i);
  }

  function finish(i) {
    i.finished = true;
    i.benchRunning = false;
    Sound.complete();
    const result = {
      score: Math.max(10, 20 - i.errors * 2),
      errors: i.errors,
      timeMs: Date.now() - i.startTime,
      resourceId: i.options.resourceId || null,
      cardId: i.options.cardId || null
    };
    updateHud(i);

    const overlay = document.createElement('div');
    overlay.className = 'atelier-overlay';
    overlay.innerHTML =
      '<div class="ao-big">🎉</div><h2>Atelier validé !</h2>' +
      '<p>Note : <strong>' + result.score + '/20</strong> · Erreurs : <strong>' + result.errors +
      '</strong> · La progression a été mise à jour.</p>';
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
    if (typeof THREE.EffectComposer === 'undefined' || typeof THREE.SSAOPass === 'undefined' || typeof THREE.UnrealBloomPass === 'undefined') return;
    try {
      const composer = new THREE.EffectComposer(i.renderer);
      composer.addPass(new THREE.RenderPass(i.scene, i.camera));
      const ssao = new THREE.SSAOPass(i.scene, i.camera, width, height);
      ssao.kernelRadius = 8;
      ssao.minDistance = 0.001;
      ssao.maxDistance = 0.1;
      composer.addPass(ssao);
      composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(width, height), 0.35, 0.5, 0.85));
      if (typeof THREE.GammaCorrectionShader !== 'undefined') {
        composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
      }
      i.composer = composer;
    } catch (e) {
      i.composer = null;
    }
  }

  /* ---------- Interactions souris / clavier ---------- */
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
      const benchStep = i.steps[i.currentStep];
      if (!i.moved && i.downPos && benchStep && benchStep.action === 'BENCH' && i.screen && !i.finished) {
        const rect = dom.getBoundingClientRect();
        i.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        i.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        i.raycaster.setFromCamera(i.pointer, i.camera);
        const hits = i.raycaster.intersectObject(i.screen, false);
        if (hits.length) doAction(i, 'BENCH');
      }
      i.downPos = null;
    };
    i.onKey = function (e) {
      if (e.key === 'Escape') { if (i.callbacks.onExit) i.callbacks.onExit(); return; }
      const map = { '1': 'INSTALL', '2': 'REMOVE', '3': 'CABLE', 'p': 'POWER', 'P': 'POWER', '4': 'POWER', 'b': 'BENCH', 'B': 'BENCH' };
      const action = map[e.key];
      if (action) { e.preventDefault(); doAction(i, action); }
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

    i.controls.update();

    if (i.cameraTween) {
      const tw = i.cameraTween;
      const t = Math.min(1, (Date.now() - tw.start) / tw.duration);
      const e = 1 - Math.pow(1 - t, 3);
      i.camera.position.lerpVectors(tw.fromPos, tw.toPos, e);
      i.controls.target.lerpVectors(tw.fromTarget, tw.toTarget, e);
      if (t >= 1) i.cameraTween = null;
    }

    i.fans.forEach(function (f) { f.rotation.z += i.fanSpeed; });

    if (i.benchRunning) {
      const p = Math.min(1, (Date.now() - i.benchStart) / 3000);
      i.hud.status.textContent = 'Benchmark en cours… ' + Math.round(p * 100) + ' %';
      if (p >= 1) {
        i.benchRunning = false;
        i.currentStep = i.steps.length;
        finish(i);
      }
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
    if (i.composer && i.composer.dispose) { try { i.composer.dispose(); } catch (e) { /* ignore */ } }
    if (i.controls) i.controls.dispose();
    i.renderer.dispose();
    i.container.innerHTML = '';
  }

  return {
    mount: function (container, options, callbacks) {
      this.unmount();
      if (typeof THREE === 'undefined') {
        container.innerHTML = '<div class="sim-error-msg">Three.js n\'a pas pu être chargé (fichiers vendor/ manquants).</div>';
        return null;
      }
      inst = create(container, options || {}, callbacks);
      return inst;
    },
    unmount: function () {
      if (inst) { dispose(inst); inst = null; }
    },
    isMounted: function () { return !!inst; }
  };
})();

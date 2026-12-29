/* ============================================================
   Skill & You — Atelier 3D PC & OS (ES module)
   - Three.js ES modules : PBR, PMREM (RoomEnvironment), ombres douces
   - Moteur matériel pcEngine + écran OS (BIOS / Terminal / Ticket / Cours)
   - Scénarios liés aux cours, raycasting (moniteur, composants),
     câblage animé, presets caméra, HUD complet
   - Progression des objectifs persistée en localStorage
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from '../vendor/addons/controls/OrbitControls.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { EffectComposer } from '../vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/addons/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/addons/postprocessing/ShaderPass.js';
import { SSAOPass } from '../vendor/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from '../vendor/addons/postprocessing/UnrealBloomPass.js';
import { GammaCorrectionShader } from '../vendor/addons/shaders/GammaCorrectionShader.js';
import * as SYScene from './scene3d.js';
import { createPCEngine } from './pcEngine.js';
import { createOSScreen } from './osScreen.js';
import { getScenario } from './scenarios.js';

let inst = null;

const PRESETS = {
  overview: { pos: [2.6, 1.9, 3.0], target: [0, 0.6, -0.3] },
  interior: { pos: [0.9, 1.05, 1.3], target: [0, 0.7, -0.35] },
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
  i.pcCase = SYScene.buildPCCase(i.scene, [0, 0, -0.35], 0, {}, i.fans);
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
  if (!url) return;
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

export function mountAtelier(container, options, callbacks) {
  unmountAtelier();
  inst = create(container, options || {}, callbacks);
  return inst;
}

export function unmountAtelier() {
  if (inst) { dispose(inst); inst = null; }
}

export function isAtelierMounted() {
  return !!inst;
}

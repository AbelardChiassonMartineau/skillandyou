/* ============================================================
   Skill & You — Constructeurs de scène 3D procéduraux
   Environnement « atelier PC » : pièce, bureau, moniteur, tour PC
   ouverte avec composants. Utilisé par l'atelier 3D en fallback
   lorsqu'aucun modèle .glb/.gltf externe n'est fourni.
   ============================================================ */
window.SYScene = (function () {
  'use strict';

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
    // Moniteur : écran éteint par défaut, papier peint galaxie au boot
    addBox(scene, 0.28, 0.03, 0.2, -1.75, 0.015, -0.55, 0x1e293b);
    addBox(scene, 0.06, 0.35, 0.05, -1.75, 0.2, -0.55, 0x1e293b);
    addBox(scene, 1.1, 0.65, 0.05, -1.75, 0.65, -0.55, 0x0f172a);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 0.57),
      new THREE.MeshBasicMaterial({ map: makeScreenOffTexture() })
    );
    screen.name = 'monitor-screen';
    screen.position.set(-1.75, 0.65, -0.522);
    screen.userData.wallpaper = makeWallpaperTexture();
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

  /* ---------- Tour PC ouverte avec composants ----------
     Les pièces du scénario sont nommées pour être pilotées :
     ram-old, ram-new (cachée), atx-cable (caché), gpu, monitor-screen. */
  function buildPCCase(scene, position, rotY, opts, fans) {
    opts = opts || {};
    const withGpu = opts.withGpu !== false;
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
    // Barrettes RAM : ancienne (défectueuse) et nouvelle (cachée)
    const ramOld = addBox(g, 0.04, 0.35, 0.08, -0.2, 0.75, -0.25, 0x7c3aed);
    ramOld.name = 'ram-old';
    const ramNew = addBox(g, 0.04, 0.35, 0.08, -0.13, 0.75, -0.25, 0x22c55e);
    ramNew.name = 'ram-new';
    ramNew.visible = false;
    // LEDs de carte mère émissives
    [[1.0, 0x22c55e], [0.95, 0x6366f1], [0.9, 0xf59e0b]].forEach(function (p) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: p[1] }));
      led.position.set(0.25, p[0], -0.27);
      g.add(led);
    });
    // Carte graphique avec double ventilateur animé
    if (withGpu) {
      const gpu = addBox(g, 0.5, 0.12, 0.25, 0.05, 0.45, -0.1, 0x111827);
      gpu.name = 'gpu';
      [-0.12, 0.12].forEach(function (dx) {
        const fan = makeFan(0.065, 5);
        fan.position.set(0.05 + dx, 0.45, 0.035);
        g.add(fan);
        if (fans) fans.push(fan);
      });
      addBox(g, 0.05, 0.2, 0.06, 0.32, 0.45, -0.45, 0xcbd5e1);
    }
    // Alimentation + disque dur
    addBox(g, 0.5, 0.25, 0.4, 0, 0.18, -0.2, 0x0f172a);
    addBox(g, 0.35, 0.08, 0.25, 0.2, 0.2, 0.25, 0x334155);
    // Câble ATX 24 pins (caché jusqu'à l'action CABLE)
    const atx = tubeCable([[-0.15, 0.3, -0.2], [-0.05, 0.5, -0.1], [0.15, 0.65, -0.25], [0.28, 0.75, -0.3]], 0x374151, 0.025);
    atx.name = 'atx-cable';
    atx.visible = false;
    g.add(atx);
    // Câbles décoratifs gainés
    g.add(tubeCable([[-0.15, 0.3, -0.2], [-0.2, 0.5, -0.1], [0.0, 0.6, -0.25], [0.2, 0.7, -0.3]], 0xdc2626));
    g.add(tubeCable([[0.1, 0.3, -0.25], [0.25, 0.45, -0.1], [0.3, 0.6, -0.2], [0.28, 0.72, -0.3]], 0x111827));
    g.position.fromArray(position);
    g.rotation.y = rotY || 0;
    scene.add(g);
    return g;
  }

  return {
    material: material,
    addBox: addBox,
    addGrid: addGrid,
    makeWallpaperTexture: makeWallpaperTexture,
    makePosterTexture: makePosterTexture,
    makeWoodTexture: makeWoodTexture,
    buildRoom: buildRoom,
    buildDeskSetup: buildDeskSetup,
    makeFan: makeFan,
    tubeCable: tubeCable,
    buildPCCase: buildPCCase
  };
})();

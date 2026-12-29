import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/addons/geometries/RoundedBoxGeometry.js';

// Dimensions are in scene units. The open service side faces +Z.
export function buildDetailedCase(scene, position, rotation, options, fans) {
  const root = new THREE.Group();
  root.name = 'pc-case';
  root.position.fromArray(position);
  root.rotation.y = rotation || 0;
  scene.add(root);
  const mat = (color, roughness = .55, metalness = .2) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const steel = mat(0x303740, .34, .78);
  const edge = mat(0x151a21, .4, .65);
  const plastic = mat(0x20262d, .7, .12);
  const silver = mat(0xa6b1b8, .28, .85);
  const gold = mat(0xc6a45e, .35, .75);
  const pcb = mat(0x192a29, .72, .28);
  const glow = new THREE.MeshStandardMaterial({
    color: 0x55dfd0, emissive: 0x16a995, emissiveIntensity: 1.5, roughness: .3
  });
  function mesh(parent, geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function box(p, w, h, d, x, y, z, m, radius = 0) {
    return mesh(p, radius
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w/2, h/2, d/2))
      : new THREE.BoxGeometry(w, h, d), m, x, y, z);
  }
  function disc(p, r, depth, x, y, z, m) {
    const o = mesh(p, new THREE.CylinderGeometry(r, r, depth, 24), m, x, y, z);
    o.rotation.x = Math.PI / 2;
    return o;
  }
  function ring(p, r, tube, x, y, z, m) {
    return mesh(p, new THREE.TorusGeometry(r, tube, 8, 48), m, x, y, z);
  }
  function screw(p, x, y, z) {
    disc(p, .014, .009, x, y, z, silver);
    box(p, .017, .0025, .001, x, y, z+.005, edge);
    box(p, .0025, .017, .001, x, y, z+.005, edge);
  }
  function cable(p, points, radius, m, name) {
    const curve = new THREE.CatmullRomCurve3(points.map(v => new THREE.Vector3(...v)));
    const c = mesh(p, new THREE.TubeGeometry(curve, 32, radius, 10, false), m, 0, 0, 0);
    if (name) c.name = name;
    return c;
  }
  function fan(p, x, y, z, r, lit) {
    const assembly = new THREE.Group();
    assembly.position.set(x, y, z);
    p.add(assembly);
    box(assembly, r*2.35, r*2.35, .05, 0, 0, 0, plastic, .018);
    disc(assembly, r*.98, .012, 0, 0, .029, edge);
    ring(assembly, r*.95, .008, 0, 0, .04, steel);
    if (lit) ring(assembly, r*.85, .006, 0, 0, .041, glow);
    const rotor = new THREE.Group();
    rotor.position.z = .045;
    assembly.add(rotor);
    disc(rotor, r*.23, .025, 0, 0, 0, steel);
    disc(rotor, r*.11, .027, 0, 0, .002, silver);
    const shape = new THREE.Shape();
    shape.moveTo(r*.18, 0);
    shape.quadraticCurveTo(r*.46, -r*.28, r*.79, -r*.16);
    shape.quadraticCurveTo(r*.81, r*.04, r*.68, r*.19);
    shape.quadraticCurveTo(r*.39, r*.03, r*.18, r*.08);
    const blade = new THREE.ExtrudeGeometry(shape, { depth: .008, bevelEnabled: false, curveSegments: 8 });
    for (let k=0; k<7; k++) {
      const b = mesh(rotor, blade, steel, 0, 0, 0);
      b.rotation.z = k*Math.PI*2/7;
    }
    if (fans) fans.push(rotor);
    for (const a of [-1,1]) for (const b of [-1,1]) screw(assembly, a*r*1.03, b*r*1.03, .03);
  }

  // Folded steel chassis, open side rails and removable power supply shroud.
  box(root, 1.16, .055, .60, 0, .035, 0, steel, .018);
  box(root, 1.16, .045, .60, 0, 1.34, 0, steel, .018);
  box(root, 1.13, 1.28, .035, 0, .69, -.285, edge, .012);
  box(root, .035, 1.27, .57, -.565, .69, 0, steel, .012);
  for (const x of [-.55,.55]) {
    box(root, .038, 1.28, .035, x, .69, .285, steel, .009);
    for (const z of [-.22,.22]) box(root, .11, .035, .10, x*.83, .012, z, plastic, .012);
  }
  for (const y of [.075,1.31]) box(root, 1.1, .025, .04, 0, y, .285, steel, .007);
  box(root, 1.08, .20, .52, 0, .17, -.005, plastic, .015);
  box(root, .53, .008, .015, -.15, .275, .24, steel, .003);
  for (let k=0; k<18; k++)
    box(root, .018, .003, .13, -.48+k*.032, .273, -.03, edge, .001);

  // Motherboard with a printed copper routing and silkscreen texture.
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 896;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#172825'; ctx.fillRect(0,0,768,896);
  let seed = 193;
  function rnd() { seed = (seed*16807)%2147483647; return (seed-1)/2147483646; }
  for (let k=0; k<230; k++) {
    const x = Math.floor(rnd()*48)*16, y = Math.floor(rnd()*56)*16;
    const dx = (rnd()>.5 ? 1 : -1)*(16+Math.floor(rnd()*5)*16);
    const dy = (rnd()>.5 ? 1 : -1)*(12+Math.floor(rnd()*5)*16);
    ctx.strokeStyle = k%3 ? '#395047' : '#687057';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+dx,y);
    ctx.lineTo(x+dx+Math.sign(dx)*8,y+Math.sign(dy)*8);
    ctx.lineTo(x+dx+Math.sign(dx)*8,y+dy); ctx.stroke();
    ctx.fillStyle = '#a18c58'; ctx.fillRect(x-2,y-2,4,4);
  }
  ctx.strokeStyle = '#819587'; ctx.lineWidth = 2;
  ctx.strokeRect(12,12,744,872);
  ctx.font = 'bold 19px monospace'; ctx.fillStyle = '#9baa9c';
  ctx.fillText('ATX  /  REV 2.1', 35, 864);
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding;
  tex.anisotropy = 4;
  const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: .75, metalness: .2 });
  box(root, .80, .96, .025, -.10, .79, -.247, pcb);
  mesh(root, new THREE.PlaneGeometry(.79,.95), boardMat, -.10, .79, -.233);
  for (const x of [-.46,.26]) for (const y of [.34,1.23]) screw(root,x,y,-.224);
  // Rear I/O shield and heat sinks with machined fins.
  box(root, .075, .38, .11, -.51, .99, -.18, silver, .007);
  for (let k=0;k<5;k++) box(root,.047,.025,.008,-.51,.85+k*.064,-.12,edge,.003);
  box(root, .33,.085,.09,-.18,1.19,-.17,steel,.01);
  for (let k=0;k<12;k++) box(root,.012,.075,.075,-.33+k*.027,1.19,-.12,silver,.003);
  box(root,.25,.25,.028,-.16,.94,-.213,silver,.008);
  box(root,.19,.19,.024,-.16,.94,-.19,edge,.005);
  // CPU cooler and heat pipes.
  for (let k=0;k<10;k++)
    box(root,.27,.25,.009,-.16,.94,-.17+k*.012,silver,.003);
  const cooler = new THREE.Group();
  cooler.position.set(-.16,.94,-.035);
  root.add(cooler);
  fan(cooler,0,0,0,.112,false);
  // DIMM sockets and one removable DIMM.
  for (let k=0;k<3;k++) {
    const x=.065+k*.066;
    box(root,.034,.36,.025,x,.95,-.211,edge,.003);
    for (const y of [.765,1.135]) box(root,.042,.024,.035,x,y,-.19,silver,.003);
  }
  const ram = box(root,.035,.33,.06,.065,.95,-.16,mat(0x318e80),.004);
  ram.name = 'ram-stick';
  for (let k=0;k<5;k++) box(ram,.038,.043,.009,0,-.12+k*.06,.034,edge,.002);
  box(ram,.018,.29,.006,0,0,.04,glow,.002);
  // Capacitors and power stages.
  for (let k=0;k<8;k++) {
    disc(root,.014,.028,-.40+(k%2)*.034,.73+Math.floor(k/2)*.052,-.207,silver);
  }
  for (let k=0;k<4;k++) {
    box(root,.18,.018,.025,-.16,.60+k*.034,-.205,edge,.003);
  }
  // PCIe slot and graphics card. Fans face down, as in a horizontal installation.
  box(root,.65,.025,.035,-.08,.56,-.207,edge,.004);
  const gpu = new THREE.Group();
  gpu.name = 'gpu'; root.add(gpu);
  box(gpu,.70,.025,.24,-.08,.56,-.08,pcb,.005);
  box(gpu,.72,.10,.26,-.08,.495,-.07,plastic,.022);
  box(gpu,.67,.075,.014,-.08,.495,.068,steel,.006);
  for (let k=0;k<22;k++)
    box(gpu,.012,.055,.009,-.39+k*.029,.495,.078,edge,.002);
  box(gpu,.028,.19,.23,-.46,.50,-.08,silver,.004);
  for (const x of [-.26,.09]) {
    const under = new THREE.Group();
    under.position.set(x,.44,-.07);
    under.rotation.x = Math.PI/2;
    gpu.add(under);
    fan(under,0,0,0,.095,false);
  }
  box(gpu,.10,.028,.055,.19,.58,-.06,edge,.003);
  // Front intake assembly faces +X.
  const front = new THREE.Group();
  front.position.set(.56,.70,0);
  front.rotation.y = Math.PI/2;
  root.add(front);
  box(front,.54,1.19,.025,0,0,0,edge,.012);
  for (const y of [-.37,0,.37]) fan(front,0,y,.025,.145,true);
  // Front mesh guard: thin slats keep the intake visibly open.
  for (let k=0;k<19;k++)
    box(front,.004,1.12,.004,-.24+k*.026,0,.10,steel);
  box(root,.19,.012,.08,.32,1.369,.08,edge,.004);
  disc(root,.022,.008,.38,1.373,.1,glow).rotation.x = 0;
  // Cable harnesses with individual sleeving.
  const wire = mat(0x252a32,.82,.08);
  const atx = new THREE.Group();
  atx.name = 'atx-cable'; root.add(atx);
  for (let k=0;k<5;k++) {
    const d=k*.012;
    cable(atx,[[.12+d,.27,-.18],[.37+d,.39,-.15],[.39+d,.72,-.16],[.29,.82+d,-.19]],.006,wire);
  }
  const gc = new THREE.Group();
  gc.name = 'gpu-cable'; root.add(gc);
  for (let k=0;k<4;k++) {
    const d=k*.012;
    cable(gc,[[.20+d,.58,-.055],[.27+d,.64,.04],[.39+d,.46,.10],[.38+d,.27,.02]],.006,wire);
  }
  cable(root,[[.23,.29,-.19],[.34,.32,-.1],[.37,.37,-.2],[.30,.42,-.22]],.009,
    mat(0xb3523f),'sata-cable');
  box(root,.12,.045,.08,.31,.31,-.18,steel,.005).name='ssd';
  return root;
}

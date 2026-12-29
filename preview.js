import * as THREE from 'three';
import { buildDetailedCase } from './pc-model.js';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';

export function mountPreview(host) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
  catch { host.classList.add('preview-unavailable'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 30);
  camera.position.set(1.7, 1.35, 2.65);
  camera.lookAt(0,.69,0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), .04);
  scene.environment = env.texture;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xd5e9ff, 0x32424e, 1.1));
  const key = new THREE.DirectionalLight(0xffe6c6, 2.3);
  key.position.set(-2,4,3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias = .015;
  scene.add(key);
  const rim = new THREE.PointLight(0x49e7d0, 5, 6);
  rim.position.set(1,1.8,-.4); scene.add(rim);
  const fans = [];
  buildDetailedCase(scene,[0,0,0],0,{},fans);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.05,64),
    new THREE.ShadowMaterial({opacity:.32}));
  floor.rotation.x = -Math.PI/2; floor.position.y = -.012;
  floor.receiveShadow = true; scene.add(floor);
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h);
    camera.aspect=w/h;
    // Keep the entire tower in view on narrow screens.
    camera.fov = camera.aspect < 1 ? 32 / camera.aspect : 32;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host); resize();
  let frame, last=0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(t) {
    if (!host.isConnected) {
      observer.disconnect();
      env.dispose();
      scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      return;
    }
    if (!reduced && last) fans.forEach(f => { f.rotation.z += Math.min(t-last,50)*.0015; });
    last=t;
    renderer.render(scene,camera);
    frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
}

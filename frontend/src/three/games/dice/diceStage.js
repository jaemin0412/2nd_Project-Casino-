import { bindRendererSettings, createFrameGate } from '../../../settings/graphics.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DealerRig } from '../../common/DealerRig.js';
import { HeadLook } from '../../common/tracking/headLook.js';
import { buildPokerInterior } from '../../rooms/poker/interior.js';

const dots = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
const faces = [3, 4, 1, 6, 2, 5];
const normals = [new THREE.Vector3(1,0,0), new THREE.Vector3(-1,0,0), new THREE.Vector3(0,1,0),
  new THREE.Vector3(0,-1,0), new THREE.Vector3(0,0,1), new THREE.Vector3(0,0,-1)];

function faceMaterial(value) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f6ecd5';
  ctx.fillRect(0, 0, 96, 96);
  ctx.fillStyle = value === 1 ? '#9f3037' : '#263c34';
  for (const [x, y] of dots[value]) {
    ctx.beginPath();
    ctx.arc(48 + x * 24, 48 + y * 24, value === 1 ? 12 : 8, 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.42 });
}

export function createDiceStage(host) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b2019);
  const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 40);
  camera.position.set(0, 2.05, 4.1);
  camera.lookAt(0, 1.22, 0.65);
  const forward = camera.quaternion.clone();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(1.55, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  const room = new THREE.Group();
  scene.add(room);
  buildPokerInterior(room, { dice: true });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0x11231c, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.015;
  scene.add(floor);
  const light = new THREE.SpotLight(0xffd79a, 100, 13, 0.56, 0.85);
  light.position.set(0.4, 4, 2.6);
  light.target.position.set(0, 1.08, 1.65);
  const rim = new THREE.PointLight(0x78d6b8, 28, 8);
  rim.position.set(-1.9, 2.1, -0.6);
  scene.add(new THREE.HemisphereLight(0xffefc8, 0x264232, 1.2), light, light.target, rim);

  const tray = new THREE.Group();
  tray.position.set(0, 1.02, 1.49);
  scene.add(tray);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc8a267, metalness: 0.48, roughness: 0.34 });
  const felt = new THREE.MeshStandardMaterial({ color: 0x234d3b, roughness: 0.94 });
  for (const [radius, height, y, material] of [[0.67, 0.08, 0.035, brass], [0.62, 0.035, 0.08, felt]]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 60), material);
    tray.add(plate);
    plate.position.y = y;
  }
  const cover = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.55, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: 0xcfe9e1, transparent: true, opacity: 0.22, roughness: 0.16,
      clearcoat: 1, metalness: 0.1, depthWrite: false }));
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.023, 10, 60), brass);
  bezel.rotation.x = -Math.PI / 2;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 10, 30, Math.PI), brass);
  handle.position.set(0, 0.51, -0.14);
  const contact = new THREE.Object3D();
  contact.position.set(0, 0.62, -0.14);
  const lowerGrip = new THREE.Object3D();
  lowerGrip.position.set(0.36, 0.045, -0.26);
  cover.add(glass, bezel, handle, contact, lowerGrip);
  cover.position.y = 0.1;
  tray.add(cover);
  const geometry = new RoundedBoxGeometry(0.22, 0.22, 0.22, 2, 0.022);
  const materials = faces.map(faceMaterial);
  const dice = Array.from({ length: 3 }, () => {
    const mesh = new THREE.Mesh(geometry, materials);
    tray.add(mesh);
    return mesh;
  });

  let dealer, dead = false, raf, previous = 0, state = {}, phaseSeenAt = 0, phaseKey = '';
  let handling = 0, manualYaw = 0, lookYaw = 0;
  const leftRest = new THREE.Vector3(-0.22, 1.36, 0.98);
  const rightRest = new THREE.Vector3(0.22, 1.36, 0.98);
  const rightGripWorld = new THREE.Vector3();
  const leftGripWorld = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const restingDice = new THREE.Vector3();
  const restingRotation = new THREE.Quaternion();
  const head = new HeadLook();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.loadAsync('/models/' + encodeURIComponent('딜러누나.glb')).then(({ scene: model }) => {
    if (dead) {
      disposeTree(model);
      return;
    }
    let bounds = new THREE.Box3().setFromObject(model);
    model.scale.setScalar(1.08 / Math.max(0.01, bounds.max.y - bounds.min.y));
    bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.set(-center.x, 1.03 - bounds.min.y, 0.42 - center.z);
    scene.add(model);
    dealer = new DealerRig(model, () => ({
      Left: leftRest.clone().lerp(leftGripWorld, handling * 0.78),
      Right: rightRest.clone().lerp(rightGripWorld, handling),
    }));
  }).catch(error => console.warn('주사위 딜러 모델 로딩 실패', error));

  function resizeStage() {
    const width = host.clientWidth || 1, height = host.clientHeight || 1;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const resize = new ResizeObserver(resizeStage);
  resize.observe(host);
  const stopGraphics = bindRendererSettings(renderer, renderer.getPixelRatio(), resizeStage);
  const drawFrame = createFrameGate();

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - (previous || now)) / 1000);
    previous = now;
    if (now - head.lastSeen > 1000) head.target = { yaw: 0, pitch: 0 };
    const look = head.update(dt);
    lookYaw = THREE.MathUtils.damp(lookYaw, manualYaw, 7, dt);
    camera.quaternion.copy(forward).multiply(new THREE.Quaternion().setFromEuler(
      new THREE.Euler(look.pitch, look.yaw + lookYaw, 0, 'YXZ'),
    ));
    const time = (now - phaseSeenAt) / 1000;
    const prepare = state.phase === 'SHUFFLE' || state.phase === 'BETTING' && state.game !== 'CRAPS';
    const rolling = state.phase === 'ROLL';
    const result = state.dice?.length > 0;
    const count = state.game === 'CRAPS' ? 2 : 3;
    const dealerGame = Boolean(state.game) && state.game !== 'CRAPS';
    const reveal = dealerGame && result;
    const handlingTarget = dealerGame && (prepare || rolling || reveal && time < 1.75) ? 1 : 0;
    handling = THREE.MathUtils.damp(handling, handlingTarget, 6, dt);
    const shake = dealerGame && (prepare || rolling) ? Math.min(time * 3, 1) : 0;
    const lift = reveal ? THREE.MathUtils.smoothstep(time, 0.08, 0.95) : 0;
    cover.visible = dealerGame;
    cover.position.x = THREE.MathUtils.damp(cover.position.x, lift * 0.61 + Math.sin(time * 7) * shake * 0.033, 9, dt);
    cover.position.y = THREE.MathUtils.damp(cover.position.y, 0.1 + lift * 0.53 + Math.abs(Math.sin(time * 7)) * shake * 0.025, 9, dt);
    cover.rotation.z = THREE.MathUtils.damp(cover.rotation.z, lift * -0.18 + Math.sin(time * 7) * shake * 0.055, 9, dt);
    cover.rotation.y = THREE.MathUtils.damp(cover.rotation.y, Math.sin(time * 4) * shake * 0.12, 8, dt);
    cover.updateWorldMatrix(true, true);
    contact.getWorldPosition(rightGripWorld);
    lowerGrip.getWorldPosition(leftGripWorld);
    light.intensity = THREE.MathUtils.damp(light.intensity, rolling || result ? 122 : 85, 5, dt);
    for (const [index, die] of dice.entries()) {
      die.visible = Boolean(state.game) && index < count;
      const center = (index - (count - 1) / 2) * 0.32;
      const spin = rolling ? 18 : 6;
      if (rolling || prepare) {
        die.position.set(center + Math.sin(time * 8 + index) * 0.075, 0.2 + Math.abs(Math.sin(time * 8 + index)) * 0.16, Math.cos(time * 5 + index) * 0.13);
        die.rotateX(dt * spin);
        die.rotateZ(dt * spin * 0.7);
      } else {
        die.position.lerp(restingDice.set(center, 0.21, 0), 1 - Math.exp(-dt * 9));
        const face = faces.indexOf(state.dice?.[index] ?? index + 1);
        die.quaternion.slerp(restingRotation.setFromUnitVectors(normals[face], up), 1 - Math.exp(-dt * 12));
      }
    }
    dealer?.presence(true);
    dealer?.update(handling > 0.35 ? 'SHUFFLING' : 'WAITING', now / 1000, dt);
    if (drawFrame(now)) renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(tick);

  return {
    head,
    lookSide(side) { manualYaw = -side * 0.42; },
    sync(next) {
      const key = [next?.game, next?.round, next?.phase, next?.started].join(':');
      if (key !== phaseKey) phaseSeenAt = performance.now();
      phaseKey = key;
      state = next || {};
    },
    dispose() {
      stopGraphics();
      dead = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      disposeTree(scene);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

function disposeTree(root) {
  const resources = new Set();
  root.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    for (const material of [].concat(node.material || [])) {
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
    }
  });
  resources.forEach(resource => resource.dispose());
}

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadRoomModels } from '../../common/modelLoader.js';
import { addDigitalSlotBank } from '../../rooms/slot/digitalMachine.js';
import { addSlotChairs } from '../../rooms/slot/fixtures.js';
import { slotStaffModels } from '../../rooms/slot/staff.js';

function surfaceTexture(paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  paint(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

export function cabinetPart(parent, material, width, height, depth, x, y, z, radius = 0.04) {
  const geometry = new RoundedBoxGeometry(width, height, depth, 3, Math.min(radius, depth / 2));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function buildCabinetSet(scene, accent, wideDisplay = false) {
  scene.background = new THREE.Color(0x100911);
  scene.fog = new THREE.FogExp2(0x100911, 0.045);
  const grain = surfaceTexture((ctx) => {
    ctx.fillStyle = '#24110c';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 2) {
      ctx.strokeStyle = x % 10 ? '#b96d321a' : '#08030480';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 1.2, 85, x - 1.5, 171, x, 256);
      ctx.stroke();
    }
  });
  const darkWood = new THREE.MeshStandardMaterial({ map: grain, roughness: 0.62 });
  const lacquer = new THREE.MeshStandardMaterial({ color: 0x130809, roughness: 0.53, metalness: 0.22 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x9b673f, metalness: 0.67, roughness: 0.32 });
  const brocade = surfaceTexture((ctx) => {
    ctx.fillStyle = '#240b16';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#9e58364f';
    ctx.lineWidth = 2;
    for (const [x, y] of [[128, 134], [0, 6], [256, 6], [0, 262], [256, 262]]) {
      for (let radius = 18; radius < 124; radius += 19) {
        ctx.beginPath();
        ctx.ellipse(x, y, radius, radius * 0.77, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
  brocade.repeat.set(12, 12);
  const carpet = new THREE.MeshStandardMaterial({ map: brocade, roughness: 0.94, side: THREE.DoubleSide });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 25), carpet);
  floor.position.set(0, -1.89, -4);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  cabinetPart(scene, lacquer, 22, 8, 0.40, 0, 1.2, -8.2);
  cabinetPart(scene, lacquer, 22, 0.30, 15, 0, 4.96, -1);
  cabinetPart(scene, lacquer, 22, 0.45, 0.25, 0, -1.63, -7.76);
  cabinetPart(scene, trim, 22, 0.06, 0.09, 0, -1.37, -7.67);
  cabinetPart(scene, lacquer, 22, 0.31, 0.26, 0, 3.99, -7.74);
  cabinetPart(scene, trim, 22, 0.06, 0.09, 0, 3.84, -7.60);
  const amber = new THREE.MeshBasicMaterial({ color: 0xffcf8c });
  const indirect = new THREE.MeshBasicMaterial({ color: 0xc3803f, toneMapped: false });
  for (const x of [-8, -4, 0, 4, 8]) {
    cabinetPart(scene, darkWood, 3.7, 5.25, 0.07, x, 1.25, -7.92);
    cabinetPart(scene, lacquer, 0.21, 6.35, 0.47, x - 1.93, 1.3, -7.8);
    cabinetPart(scene, lacquer, 0.13, 0.22, 13.6, x - 1.98, 4.72, -1.3);
    cabinetPart(scene, indirect, 0.019, 0.025, 13.4, x - 1.90, 4.64, -1.3);
    for (const edge of [-1, 1]) cabinetPart(scene, trim, 0.023, 5.36, 0.11, x + edge * 1.87, 1.25, -7.85);
    if (!x) continue;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.3, 0.24, 28, 1, true), trim);
    shade.position.set(x, 2.75, -7.15);
    shade.material.side = THREE.DoubleSide;
    scene.add(shade);
    cabinetPart(scene, trim, 0.08, 0.06, 0.71, x, 2.88, -7.60);
    cabinetPart(scene, amber, 0.38, 0.025, 0.38, x, 2.635, -7.15, 0.018);
    const glow = new THREE.PointLight(0xff9c52, 24, 5);
    glow.position.set(x, 2.52, -7.05);
    scene.add(glow);
  }
  for (const sign of [-1, 1]) {
    const wall = new THREE.Group();
    wall.position.set(sign * 8.55, 0, -1.65);
    wall.rotation.y = -sign * Math.PI / 2;
    scene.add(wall);
    cabinetPart(wall, lacquer, 15, 6.9, 0.34, 0, 1.4, -0.20);
    for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) {
      cabinetPart(wall, darkWood, 2.57, 5.32, 0.11, x, 1.34, 0.02);
      cabinetPart(wall, trim, 0.035, 5.39, 0.08, x - 1.31, 1.34, 0.09);
    }
    cabinetPart(wall, trim, 14.9, 0.05, 0.09, 0, 3.91, 0.13);
    cabinetPart(scene, trim, 0.036, 0.008, 14, sign * 3.73, -1.881, -0.6);
  }

  const furnishings = new THREE.Group();
  furnishings.position.y = -1.89;
  scene.add(furnishings);
  const neighboringBank = new THREE.Group();
  neighboringBank.scale.setScalar(1.38);
  neighboringBank.position.set(wideDisplay ? 4.80 : 5.55, 0, wideDisplay ? -5.40 : -3.50);
  furnishings.add(neighboringBank);
  addDigitalSlotBank(neighboringBank, [{ id: 'slot-right-3', pos: [0, 0, 0], rotY: -0.51 }]);
  addSlotChairs(neighboringBank, [{ pos: [-0.64, 0, 1.64], rotY: 2.83 }]);
  const attendant = new THREE.Group();
  attendant.name = 'slot-floor-attendant';
  furnishings.add(attendant);
  const ready = loadRoomModels(attendant, [{
    ...slotStaffModels.staff1, pos: [wideDisplay ? -3.74 : -4.15, 0, wideDisplay ? -5.6 : -2.75],
    rotY: 0.28, targetHeight: 2.80,
  }]);
  const attendantLight = new THREE.PointLight(0xffd8b4, 29, 6);
  attendantLight.position.set(-3.70, 1.70, wideDisplay ? -3.85 : -1.2);
  scene.add(attendantLight);
  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 128;
  const ctx = shadow.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, '#060408');
  gradient.addColorStop(1, '#06040800');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.2), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadow), transparent: true, depthWrite: false, opacity: 0.82,
  }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, -1.88, -0.22);
  scene.add(contact);
  const rim = new THREE.SpotLight(accent, 37, 11, 0.72, 0.85);
  rim.position.set(2.8, 2.6, 0.90);
  rim.target.position.set(0, -0.2, 0);
  scene.add(rim, rim.target);
  return { ready, detachAttendant: () => attendant.removeFromParent() };
}

export function lightSlotCabinet(scene, renderer, cabinet) {
  renderer.shadowMap.enabled = true;
  const key = new THREE.SpotLight(0xffe2bd, 125, 16, 0.43, 0.75);
  key.position.set(-2.60, 4.9, 4.3);
  key.target.position.set(0, -0.7, -0.2);
  key.castShadow = true;
  key.shadow.camera.near = 0.75;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.04;
  scene.add(key, key.target, new THREE.HemisphereLight(0xe6d0ff, 0x381721, 0.46));
  cabinet.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = !node.material.transparent;
    node.receiveShadow = true;
  });
  return key.shadow;
}

export function disposeCabinetMeshes(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    }
  });
  for (const material of materials) {
    if (material.map) textures.add(material.map);
    if (material.bumpMap) textures.add(material.bumpMap);
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
  for (const geometry of geometries) geometry.dispose();
}

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createZoneSign } from '../../common/roomHelpers.js';

function chairParts(geometry, placements) {
  const source = geometry.index ? geometry.toNonIndexed() : geometry;
  const parts = placements.map(([x, y, z, tilt = 0]) =>
    source.clone().rotateX(tilt).translate(x, y, z));
  source.dispose();
  if (source !== geometry) geometry.dispose();
  return parts;
}
function makeSeatBack() {
  const curve = new THREE.Shape();
  curve.moveTo(-0.27, 0.02);
  curve.quadraticCurveTo(-0.33, 0.05, -0.31, 0.22);
  curve.quadraticCurveTo(-0.28, 0.37, 0, 0.38);
  curve.quadraticCurveTo(0.28, 0.37, 0.31, 0.22);
  curve.quadraticCurveTo(0.33, 0.05, 0.27, 0.02);
  curve.closePath();
  return new THREE.ExtrudeGeometry(curve, {
    depth: 0.065, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.038,
    bevelSegments: 2, curveSegments: 8,
  }).translate(0, 0, -0.0325);
}

export function addSlotChairs(group, banks) {
  const chairs = new THREE.Group();
  chairs.name = 'Slot chairs';
  const leather = new THREE.MeshStandardMaterial({ color: 0x541e2b, roughness: 0.44 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb78749, metalness: 0.50, roughness: 0.36 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x1c1216, metalness: 0.35, roughness: 0.52 });
  const studs = Array.from({ length: 11 }, (_, i) => {
    const x = (i - 5) * 0.045;
    const y = 0.84 - x * x * 1.05;
    return [x, y, -0.337 + (0.84 - y) * 0.19];
  });

  const partsByMaterial = [
    [
      ...chairParts(new THREE.CylinderGeometry(0.27, 0.31, 0.052, 24), [[0, 0.031, 0]]),
      ...chairParts(new THREE.CylinderGeometry(0.07, 0.095, 0.34, 16), [[0, 0.22, 0]]),
      ...chairParts(new THREE.SphereGeometry(0.012, 8, 6), studs),
    ],
    chairParts(new THREE.CylinderGeometry(0.17, 0.14, 0.052, 16), [[0, 0.41, 0]]),
    [
      ...chairParts(new RoundedBoxGeometry(0.69, 0.15, 0.63, 3, 0.072), [[0, 0.49, 0]]),
      ...chairParts(makeSeatBack(), [[0, 0.50, -0.235, -0.19]]),
      ...chairParts(new RoundedBoxGeometry(0.078, 0.18, 0.38, 2, 0.038), [
        [-0.298, 0.60, -0.093], [0.298, 0.60, -0.093],
      ]),
    ],
  ];
  const materialGeometries = partsByMaterial.map((parts) => {
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    return merged;
  });

  // 의자 모양은 공유하고, 충돌 범위는 의자 한 개씩 계산되도록 Mesh를 따로 배치합니다.
  const geometry = mergeGeometries(materialGeometries, true).scale(0.9, 1, 0.9);
  materialGeometries.forEach((part) => part.dispose());
  const materials = [brass, steel, leather];

  for (const { pos: [x, y, z], rotY } of banks) {
    for (const offset of [-0.82, 0.82]) {
      const chair = new THREE.Mesh(geometry, materials);
      chair.position.set(x, y, z + offset);
      chair.rotation.y = rotY;
      chair.receiveShadow = true;
      chairs.add(chair);
    }
  }
  group.add(chairs);
}
export function addCoinExchange(group) {
  const kiosk = new THREE.Group();
  kiosk.name = 'Coin exchange';
  kiosk.position.set(3.15, 0, 8.23);
  kiosk.rotation.y = Math.PI;
  const walnut = new THREE.MeshStandardMaterial({ color: 0x312019, roughness: 0.68 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x131117, roughness: 0.58 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xbe8c50, metalness: 0.42, roughness: 0.33 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xe0ae72 });

  function addPanel(material, width, height, depth, y, z, x = 0) {
    const panel = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 2, 0.027), material);
    panel.position.set(x, y, z);
    kiosk.add(panel);
  }

  addPanel(walnut, 0.96, 1.94, 0.60, 0.99, 0);
  addPanel(brass, 1.00, 0.07, 0.63, 0.04, 0);
  addPanel(brass, 0.99, 0.05, 0.63, 1.955, 0);
  addPanel(dark, 0.78, 1.29, 0.06, 0.95, 0.312);
  addPanel(brass, 0.48, 0.27, 0.036, 1.32, 0.356);
  addPanel(dark, 0.43, 0.22, 0.019, 1.32, 0.377);
  addPanel(lamp, 0.26, 0.025, 0.006, 1.32, 0.389);
  addPanel(brass, 0.22, 0.095, 0.033, 1.00, 0.357, 0.18);
  addPanel(dark, 0.14, 0.018, 0.010, 1.00, 0.377, 0.18);
  addPanel(brass, 0.55, 0.20, 0.09, 0.61, 0.372);
  addPanel(dark, 0.46, 0.115, 0.020, 0.61, 0.423);

  const sign = createZoneSign('COIN EXCHANGE', '동전 교환기', '#e6c18a', 0.79, 0.26);
  sign.position.set(0, 1.75, 0.335);
  kiosk.add(sign);
  group.add(kiosk);
}

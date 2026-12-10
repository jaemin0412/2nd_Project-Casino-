import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createZoneSign } from '../../common/roomHelpers.js';

function addInstancedChairPart(group, placements, geometry, material, localParts) {
  const meshes = new THREE.InstancedMesh(geometry, material, placements.length * localParts.length);
  const chairMatrix = new THREE.Matrix4();
  const chairScale = new THREE.Vector3(0.9, 1, 0.9);
  const partMatrix = new THREE.Matrix4();
  const transform = new THREE.Object3D();
  let index = 0;
  for (const { x, y, z, rotation } of placements) {
    chairMatrix.makeRotationY(rotation).scale(chairScale).setPosition(x, y, z);
    for (const [px, py, pz, tilt = 0] of localParts) {
      transform.position.set(px, py, pz);
      transform.rotation.x = tilt;
      transform.updateMatrix();
      partMatrix.multiplyMatrices(chairMatrix, transform.matrix);
      meshes.setMatrixAt(index++, partMatrix);
    }
  }
  meshes.instanceMatrix.needsUpdate = true;
  geometry.addEventListener('dispose', () => meshes.dispose());
  meshes.receiveShadow = true;
  group.add(meshes);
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
  const placements = banks.flatMap(({ pos: [x, y, z], rotY }) =>
    [-0.82, 0.82].map((offset) => ({ x, y, z: z + offset, rotation: rotY })));
  const leather = new THREE.MeshStandardMaterial({ color: 0x541e2b, roughness: 0.44 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb78749, metalness: 0.50, roughness: 0.36 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x1c1216, metalness: 0.35, roughness: 0.52 });

  addInstancedChairPart(chairs, placements, new THREE.CylinderGeometry(0.27, 0.31, 0.052, 24), brass, [[0, 0.031, 0]]);
  addInstancedChairPart(chairs, placements, new THREE.CylinderGeometry(0.07, 0.095, 0.34, 16), brass, [[0, 0.22, 0]]);
  addInstancedChairPart(chairs, placements, new THREE.CylinderGeometry(0.17, 0.14, 0.052, 16), steel, [[0, 0.41, 0]]);
  addInstancedChairPart(chairs, placements, new RoundedBoxGeometry(0.69, 0.15, 0.63, 3, 0.072), leather, [[0, 0.49, 0]]);
  addInstancedChairPart(chairs, placements, makeSeatBack(), leather, [[0, 0.50, -0.235, -0.19]]);
  addInstancedChairPart(chairs, placements, new RoundedBoxGeometry(0.078, 0.18, 0.38, 2, 0.038), leather, [
    [-0.298, 0.60, -0.093], [0.298, 0.60, -0.093],
  ]);

  const studs = Array.from({ length: 11 }, (_, i) => {
    const x = (i - 5) * 0.045;
    const y = 0.84 - x * x * 1.05;
    return [x, y, -0.337 + (0.84 - y) * 0.19];
  });
  addInstancedChairPart(chairs, placements, new THREE.SphereGeometry(0.012, 8, 6), brass, studs);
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

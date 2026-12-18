import * as THREE from 'three';
import { createZoneSign } from '../common/roomHelpers.js';

const location = { x: -4.8, z: 12.05 };
export const wardrobeZone = {
  id: 'skin-wardrobe', type: 'wardrobe', name: '스킨 옷장',
  pos: [location.x, 0, location.z - 0.8], radius: 2.1,
};

export function addSkinWardrobe(roomGroup, colliders) {
  const wardrobe = new THREE.Group();
  wardrobe.name = 'skin-wardrobe';
  wardrobe.position.set(location.x, 0, location.z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x261715, roughness: 0.56, metalness: 0.12 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc99b47, roughness: 0.32, metalness: 0.75 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x293d3a, roughness: 0.22, metalness: 0.6 });
  const box = (w, h, d, x, y, z, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    wardrobe.add(mesh);
  };
  box(2.65, 2.95, 0.72, 0, 1.475, 0, wood);
  for (const x of [-0.63, 0.63]) {
    box(1.18, 2.46, 0.055, x, 1.48, -0.39, brass);
    box(1.08, 2.35, 0.062, x, 1.48, -0.42, glass);
    box(0.045, 0.45, 0.095, x > 0 ? 0.18 : -0.18, 1.45, -0.48, brass);
  }
  box(2.76, 0.13, 0.85, 0, 0.07, 0, brass);
  box(2.76, 0.13, 0.85, 0, 2.93, 0, brass);
  const sign = createZoneSign('WARDROBE', 'CASH-NO SKIN COLLECTION', '#f5d78e', 2.55, 0.58);
  sign.position.set(0, 3.22, -0.39);
  sign.rotation.y = Math.PI;
  wardrobe.add(sign);
  roomGroup.add(wardrobe);
  colliders?.staticBoxes?.push({
    minX: location.x - 1.39, maxX: location.x + 1.39,
    minZ: location.z - 0.47, maxZ: location.z + 0.47, minY: 0, maxY: 3.05,
  });
}
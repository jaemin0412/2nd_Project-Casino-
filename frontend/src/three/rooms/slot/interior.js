import * as THREE from 'three';
import { createZoneSign } from '../../common/roomHelpers';
import { addDigitalSlotBank } from './digitalMachine.js';
import { addCoinExchange, addSlotChairs } from './fixtures.js';
import { addSlotMachineLights } from './machineLights.js';
import { slotCeilingHeight } from './lighting.js';
import { slotChairPlacements, slotDigitalPlacements } from './models.js';
import { buildSlotPortals } from './portals.js';

function makeTexture(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function paintWalnut(ctx, size) {
  ctx.fillStyle = '#432619';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 2) {
    const grain = Math.sin(x * 0.36) * 0.65 + Math.sin(x * 0.092) * 0.35;
    ctx.strokeStyle = grain > 0
      ? `rgba(180, 106, 60, ${grain * 0.38})`
      : `rgba(18, 7, 3, ${-grain * 0.65})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 5, size / 3, x + 6, size * 2 / 3, x + 2, size);
    ctx.stroke();
  }
}

function paintCarpet(ctx, size) {
  ctx.fillStyle = '#481e28';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(211, 150, 89, 0.32)';
  ctx.lineWidth = 1.6;
  const spacing = size / 4;
  for (let row = -1; row <= 9; row++) {
    for (let col = -1; col <= 4; col++) {
      const x = (col + (row % 2 ? 0.5 : 0)) * spacing;
      const y = row * spacing / 2;
      for (const radius of [0.22, 0.36, 0.50]) {
        ctx.beginPath();
        ctx.arc(x, y, spacing * radius, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }
    }
  }
}

function addBox(parent, material, size, position) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildSlotInterior(group, { width, depth }) {
  const walnut = new THREE.MeshStandardMaterial({ map: makeTexture(256, paintWalnut), roughness: 0.68 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x301b13, roughness: 0.59 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb98245, metalness: 0.45, roughness: 0.39 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xc8996e });
  const cove = new THREE.MeshStandardMaterial({
    color: 0x553043, emissive: 0x42142d, emissiveIntensity: 0.45, roughness: 0.9,
  });

  const carpetMap = makeTexture(512, paintCarpet);
  carpetMap.wrapS = carpetMap.wrapT = THREE.RepeatWrapping;
  carpetMap.repeat.set(width / 2, depth / 2);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ map: carpetMap, roughness: 1 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.y = 0.012;
  carpet.receiveShadow = true;
  group.add(carpet);
  for (const x of [-3.82, -2.53, 2.53, 3.82]) {
    addBox(group, brass, [0.055, 0.008, depth - 2.0], [x, 0.018, 0]);
  }

  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  addBox(group, frame, [width, 0.20, depth], [0, slotCeilingHeight + 0.10, 0]);
  for (const x of [-5.2, -2.6, 2.6, 5.2]) {
    addBox(group, walnut, [0.20, 0.20, depth], [x, slotCeilingHeight - 0.08, 0]);
  }
  for (let z = -6; z <= 6; z += 3) {
    addBox(group, frame, [width, 0.16, 0.20], [0, slotCeilingHeight - 0.08, z]);
  }

  for (const side of [-1, 1]) {
    const wall = new THREE.Group();
    wall.position.set(side * (halfWidth - 0.11), 0, 0);
    wall.rotation.y = -side * Math.PI / 2;
    group.add(wall);
    const panelCount = 8;
    const pitch = depth / panelCount;

    for (let index = 0; index < panelCount; index++) {
      const x = -halfDepth + pitch * (index + 0.5);
      addBox(wall, frame, [pitch - 0.035, 4.22, 0.12], [x, 2.12, 0]);
      addBox(wall, walnut, [pitch - 0.28, 3.70, 0.06], [x, 2.15, 0.075]);
      addBox(wall, brass, [0.026, 3.76, 0.024], [x - pitch / 2 + 0.12, 2.15, 0.116]);
      addBox(wall, brass, [0.60, 0.10, 0.23], [x, 2.82, 0.18]);
      addBox(wall, lamp, [0.52, 0.026, 0.17], [x, 2.76, 0.20]);
    }

    addBox(wall, frame, [depth, 0.18, 0.12], [0, 0.1, 0.13]);
    addBox(wall, cove, [depth, 0.16, 0.07], [0, 4.24, 0.075]);
    addBox(wall, brass, [depth, 0.028, 0.035], [0, 4.31, 0.13]);
  }

  addBox(group, walnut, [width - 0.30, 4.30, 0.18], [0, 2.15, -halfDepth + 0.10]);
  addBox(group, frame, [5.75, 2.04, 0.12], [0, 2.68, -halfDepth + 0.22]);
  for (const side of [-1, 1]) {
    addBox(group, brass, [0.035, 2.0, 0.025], [side * 2.76, 2.68, -halfDepth + 0.30]);
    addBox(group, brass, [5.55, 0.035, 0.025], [0, 2.68 + side * 0.98, -halfDepth + 0.30]);
  }
  const sign = createZoneSign('CASH-NO', 'SLOT ARCADE', '#f3ce88', 4.35, 1.19);
  sign.position.set(0, 2.72, -halfDepth + 0.31);
  group.add(sign);

  addDigitalSlotBank(group, slotDigitalPlacements);
  addSlotMachineLights(group);
    const staffLight = new THREE.SpotLight(
    0xffe5cd,       // 따뜻한 흰색
    16,             // 밝기
    2.4,            // 빛이 닿는 최대 거리
    Math.PI / 11,   // 좁은 조명 각도
    0.8,            // 부드러운 가장자리
    2,
  );

  staffLight.position.set(-0.25, 2.05, 5.45);
  staffLight.target.position.set(0, 1.42, 3.85);
  group.add(staffLight, staffLight.target);
  addSlotChairs(group, slotChairPlacements);
  addCoinExchange(group);
    // 문 양쪽의 음료 자판기와 동전교환기 앞면 조명
  for (const [x, color] of [[-3.15, 0xfff3e5], [3.15, 0xffdfb0]]) {
    const light = new THREE.SpotLight(color, 38, 4.1, Math.PI / 6, 0.55, 2);
    light.position.set(x, 2.55, 6.4);
    light.target.position.set(x, 1.1, 7.95);
    group.add(light, light.target);
  }
  buildSlotPortals(group);
}

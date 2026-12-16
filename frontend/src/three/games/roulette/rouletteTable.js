import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { roulettePocketColor } from '../../../games/roulette/wheelNumbers.js';
import { createRouletteWoodMaterial, createRouletteWheel } from './createRouletteWheel.js';

export const WHEEL_X = 2.8;

function createFelt() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const felt = ctx.createLinearGradient(0, 0, 1024, 512);
  felt.addColorStop(0, '#215644');
  felt.addColorStop(1, '#102e25');
  ctx.fillStyle = felt;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = '#cba970';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 980, 468);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f0d7a4';
  ctx.font = '600 30px Georgia, serif';
  ctx.fillText('AUREUM  ·  EUROPEAN ROULETTE', 512, 80);
  const cell = (text, x, y, width, height, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
    ctx.strokeRect(x, y, width, height);
    ctx.fillStyle = '#fff3d8';
    ctx.fillText(text, x + width / 2, y + height / 2);
  };
  cell('0', 64, 136, 72, 216, '#15583e');
  for (let column = 0; column < 12; column++) {
    for (let row = 0; row < 3; row++) {
      const number = column * 3 + 3 - row;
      cell(number, 136 + column * 68, 136 + row * 72, 68, 72, roulettePocketColor(number));
    }
  }
  ['1–18', 'EVEN', 'RED', 'BLACK', 'ODD', '19–36'].forEach((label, i) => {
    const color = label === 'RED' ? '#9e2325' : label === 'BLACK' ? '#18181b' : '#143f31';
    cell(label, 136 + i * 136, 352, 136, 64, color);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.88 });
}

export function createRouletteTable(sectors) {
  const table = new THREE.Group();
  const wood = createRouletteWoodMaterial();
  const trim = new THREE.MeshStandardMaterial({ color: 0xb28b53, metalness: 0.64, roughness: 0.34 });
  const box = (material, width, height, depth, radius, x, y) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), material);
    mesh.position.set(x, y, 0);
    mesh.receiveShadow = true;
    table.add(mesh);
  };

  box(wood, 12.6, 0.42, 6.2, 0.18, 0, -0.74);
  box(trim, 12.46, 0.07, 6.06, 0.035, 0, -0.97);
  for (const x of [-3.5, 3.5]) {
    box(wood, 1.45, 1.5, 3.15, 0.19, x, -1.69);
    box(trim, 1.64, 0.09, 3.26, 0.04, x, -2.39);
  }

  const felt = new THREE.Mesh(new THREE.PlaneGeometry(6.38, 5.69), createFelt());
  // The left portion is used by the betting layout. The right is the wheel plinth.
  felt.rotation.x = -Math.PI / 2;
  felt.position.set(-2.8, -0.527, 0);
  felt.receiveShadow = true;
  table.add(felt);

  const { wheel, rotor } = createRouletteWheel(sectors);
  wheel.position.x = WHEEL_X;
  table.add(wheel);
  return { table, rotor };
}

import * as THREE from 'three';
import { parseCard } from '../../../games/common/cards.js';

export const CARD_WIDTH = 0.28;
export const CARD_HEIGHT = 0.42;

function texture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Rigid card: no cloth simulation, subdivision, or per-frame vertex updates.
export function createBaccaratCard(code) {
  const { rank, suit, red } = parseCard(code);
  const front = texture(ctx => {
    ctx.fillStyle = '#fffdf4'; ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = '#d4c9ac'; ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 376);
    ctx.fillStyle = red ? '#b52130' : '#17232c';
    ctx.textAlign = 'left'; ctx.font = 'bold 48px Georgia';
    ctx.fillText(rank, 18, 58); ctx.fillText(suit, 18, 108);
    ctx.textAlign = 'center'; ctx.font = '110px Georgia';
    ctx.fillText(suit, 128, 244);
    ctx.save(); ctx.translate(256, 384); ctx.rotate(Math.PI);
    ctx.textAlign = 'left'; ctx.font = 'bold 48px Georgia';
    ctx.fillText(rank, 18, 58); ctx.fillText(suit, 18, 108);
    ctx.restore();
  });
  const back = texture(ctx => {
    ctx.fillStyle = '#f7edce'; ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = '#7d1832'; ctx.fillRect(12, 12, 232, 360);
    ctx.strokeStyle = '#dcac76'; ctx.lineWidth = 2;
    for (let y = 24; y < 360; y += 24) {
      for (let x = 24; x < 240; x += 24) {
        ctx.strokeRect(x, y, 12, 12);
      }
    }
  });
  const edge = new THREE.MeshStandardMaterial({ color: 0xeee8d6, roughness: 0.8 });
  const face = new THREE.MeshStandardMaterial({ map: front, roughness: 0.78 });
  const reverse = new THREE.MeshStandardMaterial({ map: back, roughness: 0.8 });
  // BoxGeometry material order: +X, -X, +Y, -Y, +Z, -Z.
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(CARD_WIDTH, 0.006, CARD_HEIGHT),
    [edge, edge, face, reverse, edge, edge],
  );
  const group = new THREE.Group();
  group.add(mesh);
  group.rotation.x = Math.PI;
  return group;
}

export function disposeCard(card) {
  const geometries = new Set();
  const materials = new Set();
  const maps = new Set();
  card.traverse(node => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.material) {
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        materials.add(material);
        if (material.map) maps.add(material.map);
      }
    }
  });
  geometries.forEach(g => g.dispose());
  materials.forEach(m => m.dispose());
  maps.forEach(t => t.dispose());
  card.removeFromParent();
}

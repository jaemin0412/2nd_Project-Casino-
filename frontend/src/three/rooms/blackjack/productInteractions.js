import * as THREE from 'three';

const products = [
  { productId: 'saucebag', name: '소스백 01 가방' },
  { productId: 'silk65', name: '앞치마 65 실크 스카프' },
  { productId: 'earcuff', name: '콩나물 추가 이어커프' },
  { productId: 'ceramic', name: '빈 접시 01 세라믹 트레이' },
  { productId: 'candle', name: '볶음밥 타임 향초' },
];

export const productInteractables = products.map((product, index) => ({
  ...product,
  id: 'bj-product-' + product.productId,
  type: 'product-sale',
  pos: [-8.65, 0, -6.4 + index * 2.05],
  radius: 1.18,
}));

const direction = new THREE.Vector3();
const rows = [.65, 1.7, 2.75, 3.8];
const cabinetProducts = [[0,0,1,2],[4,4,3,3]];
const shelfFrontZ = -8.42;

export function resolveShelfProduct(camera, player) {
  if (!camera || !player || player.z < shelfFrontZ || player.z > shelfFrontZ + 2.8) return null;
  const side = player.x < 0 ? 0 : 1;
  const centerX = side === 0 ? -7.55 : 7.55;
  if (Math.abs(player.x - centerX) > 2.3) return null;
  camera.getWorldDirection(direction);
  if (direction.z >= -.15) return null;
  const t = (shelfFrontZ - camera.position.z) / direction.z;
  if (t < 0 || t > 4.2) return null;
  const x = camera.position.x + direction.x * t;
  const y = camera.position.y + direction.y * t;
  if (Math.abs(x - centerX) > 1.71) return null;
  const row = rows.findIndex(level => y >= level - .08 && y <= level + .88);
  if (row < 0) return null;
  const product = products[cabinetProducts[side][row]];
  return {
    ...product,
    type: 'product-sale',
    id: 'bj-shelf-' + product.productId,
    pos: [centerX, 0, shelfFrontZ],
    radius: 2.8,
  };
}


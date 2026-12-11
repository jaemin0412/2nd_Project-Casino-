export const POKER_SIZE = { width: 20, height: 7.2, depth: 20 };
export const TABLE_CENTER = [0, 0, 0.4];
export const POKER_CHAIRS = Array.from({ length: 8 }, (_, i) => {
  const a = Math.PI / 2 + (i * Math.PI) / 4,
    x = Math.cos(a) * 4.05,
    z = 0.4 + Math.sin(a) * 3.12;
  return { id: 'poker-chair-' + (i + 1), x, z, yaw: Math.atan2(-x, 0.4 - z) };
});
export const SECRET = { x: 4, z: -5, width: 2.3, height: 3.3 };

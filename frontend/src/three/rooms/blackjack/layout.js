export const BLACKJACK_SIZE = Object.freeze({ width: 24, height: 13, depth: 24 });
export const BLACKJACK_HEROES = Object.freeze({
  ironman: { radius: 7.8, height: 9.6, period: 26 },
  strange: { position: [0, 8.9, -0.8] },
  hulk: { position: [-8.6, 0, -2.8], height: 4.0, yaw: 0.85 },
  thor: { position: [8.4, 0, -2.8], height: 3.25, yaw: -0.85 },
  breach: { position: [-11.83, 3.35, -2.8], height: 7.4 },
});
export const blackjackChairLayout = Array.from({ length: 6 }, (_, i) => {
  const a = 0.12 + ((Math.PI - 0.24) * i) / 5,
    x = 2.05 * Math.cos(a),
    z = 1.7 * Math.sin(a) + 0.15;
  return {
    id: 'bj-player-' + (i + 1),
    pos: [x, 0, z],
    sitPos: [x, 1.18, z],
    lookAt: [0, 1.02, -0.45],
    rotY: Math.atan2(-x, -0.45 - z),
  };
});

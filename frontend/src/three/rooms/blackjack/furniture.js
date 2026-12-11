import { blackjackChairLayout } from './layout.js';
export const blackjackChairModels = blackjackChairLayout.map((s) => ({
  file: '게임의자.glb',
  pos: s.pos,
  rotY: s.rotY,
  targetHeight: 0.9,
  snapBottomY: 0,
}));
export const blackjackFurnitureModels = {
  bench: {
    file: '벤치의자.glb',
    pos: [-7.6, 0, 7.4],
    rotY: 0.55,
    targetHeight: 0.9,
    snapBottomY: 0,
  },
  bin: { file: '쓰레기통.glb', pos: [10.5, 0, 9.9], rotY: 0, targetHeight: 0.78, snapBottomY: 0 },
};

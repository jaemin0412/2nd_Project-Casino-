import { baccaratSeatLayout } from './layout.js';

export const baccaratChairModels = baccaratSeatLayout.map(seat => ({
  file: '게임의자.glb', pos: seat.pos, rotY: seat.rotY,
  targetHeight: 0.88, snapBottomY: 0,
}));

// Side furniture stays at the existing coordinates.
export const baccaratFurnitureModels = {
  item5: { file: '벤치의자.glb', pos: [5.8, 0, -1.0], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
  item6: { file: '쓰레기통.glb', pos: [-6.8, 0, 6.2], rotY: Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
};

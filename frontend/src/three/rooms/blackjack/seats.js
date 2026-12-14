import { blackjackChairLayout } from './layout.js';
export const blackjackSeats = [
  ...blackjackChairLayout.map((s) => ({
    ...s,
    type: 'seat',
    name: '블랙잭 ' + s.id.slice(-1) + '번 좌석',
    radius: 0.85,
  })),
  {
    id: 'bj-bench',
    type: 'seat',
    name: 'aGUCCIm 관전석',
    pos: [-7.6, 0, 7.4],
    sitPos: [-7.6, 1.15, 7.4],
    lookAt: [0, 1.1, 0],
    radius: 1.5,
  },
];

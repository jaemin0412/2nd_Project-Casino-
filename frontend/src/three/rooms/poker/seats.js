import { POKER_CHAIRS } from './layout.js';
export const pokerSeats = [
  ...POKER_CHAIRS.map((s) => ({
    id: s.id,
    type: 'seat',
    name: '포커 관전 좌석 ' + s.id.split('-').pop(),
    pos: [s.x, 0, s.z],
    sitPos: [s.x, 1.22, s.z],
    lookAt: [0, 1.45, 0.4],
    radius: 1.0,
  })),
  {
    id: 'poker-sofa-main',
    type: 'seat',
    name: '에메랄드 관전 살롱',
    pos: [7.8, 0, 0.5],
    sitPos: [7.7, 1.15, 0.5],
    lookAt: [0, 1.4, 0.4],
    radius: 1.4,
  },
  {
    id: 'poker-secret-sofa',
    type: 'seat',
    name: '비밀 라운지 벨벳 소파',
    pos: [-5, 0, -8.45],
    sitPos: [-5, 1.15, -8.3],
    lookAt: [0, 2.5, -9],
    radius: 1.4,
  },
];

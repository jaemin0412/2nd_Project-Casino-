import { buildVipLoungeInterior } from './interior.js';
import { vipLoungeModels } from './models.js';
import { vipLoungeInteractions } from './interactions.js';
import { vipLoungeSeats } from './seats.js';

export const vipLoungeRoom = {
  id: 'vip-lounge-room',
  bannerName: 'VIP LOUNGE · 프라이빗 VIP 라운지',
  size: { width: 44, height: 8.5, depth: 36 },
  theme: {
    floorColor: 0x11131a,
    wallColor: 0x0a0c12,
    ceilingColor: 0x06070b,
    accentColor: 0xd4af37,
  },
  spawnPos: [0, 1.7, 13.8],
  spawnRotY: 0,
  

  returnSpawns: {
    'vip-pool-room': {
    pos: [13.5, 1.7, -14.5],
    lookAt: [0, 1.7, 17.85],
    },
  },
  models: vipLoungeModels,
  interactables: vipLoungeInteractions,
  seats: vipLoungeSeats,

  lights: [
    // 중앙 홀 & 샹들리에 메인 조명
    { type: 'point', color: 0xfde68a, intensity: 36, distance: 34, pos: [0, 7.2, -2.0], castShadow: true },
    { type: 'point', color: 0xfde047, intensity: 28, distance: 26, pos: [-9.5, 6.8, -4.0] },
    { type: 'point', color: 0xfde047, intensity: 28, distance: 26, pos: [9.5, 6.8, -4.0] },
    { type: 'point', color: 0xf59e0b, intensity: 26, distance: 24, pos: [-9.5, 6.8, 6.5] },
    { type: 'point', color: 0xf59e0b, intensity: 26, distance: 24, pos: [9.5, 6.8, 6.5] },
    // 좌측 공연장 스테이지 스포트
    { type: 'point', color: 0x38bdf8, intensity: 26, distance: 22, pos: [-16.5, 5.2, -2.0] },
    { type: 'point', color: 0xf472b6, intensity: 24, distance: 22, pos: [-16.5, 5.2, 4.0] },
    // 뒷벽 와인바 & 우측 프라이빗 게임존 포인트
    { type: 'point', color: 0xfbbf24, intensity: 28, distance: 22, pos: [0, 4.2, -14.2] },
    { type: 'point', color: 0x34d399, intensity: 24, distance: 22, pos: [15.5, 4.5, -5.5] },
    // 전방 슈퍼카 쇼케이스 조명
    { type: 'point', color: 0xfef08a, intensity: 28, distance: 20, pos: [14.5, 4.8, 10.5] },
  ],

  buildInterior: buildVipLoungeInterior,
};
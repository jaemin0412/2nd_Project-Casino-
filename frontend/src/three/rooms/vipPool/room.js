import { buildVipPoolInterior } from './interior.js';

export const vipPoolRoom = {
  id: 'vip-pool-room',
  bannerName: 'VIP INDOOR POOL · 프라이빗 실내 수영장',
  size: { width: 22, height: 6.5, depth: 24 },
  theme: {
    floorColor: 0xb8aa94,
    wallColor: 0x9c8e78,
    ceilingColor: 0x3b332a,
    accentColor: 0x5eead4,
  },
  spawnPos: [0, 1.7, 9.6],
  spawnRotY: 0,
  models: [],
  interactables: [
    { id: 'vip-lounge-room', type: 'portal', name: 'VIP 라운지로 돌아가기', pos: [0, 0, 11.0], radius: 2.4 },
  ],
  seats: [
    { id: 'pool-bed-1', type: 'seat', name: '풀사이드 선베드 #1', pos: [-8.2, 0, -6.8], sitPos: [-8.2, 0.95, -6.8], lookAt: [0.8, 0.8, -6.8], radius: 1.8 },
    { id: 'pool-bed-2', type: 'seat', name: '풀사이드 선베드 #2', pos: [-8.2, 0, -3.2], sitPos: [-8.2, 0.95, -3.2], lookAt: [0.8, 0.8, -3.2], radius: 1.8 },
    { id: 'pool-bed-3', type: 'seat', name: '풀사이드 선베드 #3', pos: [-8.2, 0, 0.4], sitPos: [-8.2, 0.95, 0.4], lookAt: [0.8, 0.8, 0.4], radius: 1.8 },
    { id: 'pool-bed-4', type: 'seat', name: '풀사이드 선베드 #4', pos: [-8.2, 0, 4.0], sitPos: [-8.2, 0.95, 4.0], lookAt: [0.8, 0.8, 4.0], radius: 1.8 },
  ],
  lights: [
    // 천장 따뜻한 간접 메인 조명
    { type: 'point', color: 0xffdfa8, intensity: 95, distance: 30, pos: [0.8, 5.6, -1.0], castShadow: true },
    // 수면 에메랄드 수중 조명 2기
    { type: 'point', color: 0x2dd4bf, intensity: 55, distance: 18, pos: [0.8, 1.4, -5.5] },
    { type: 'point', color: 0x2dd4bf, intensity: 55, distance: 18, pos: [0.8, 1.4, 3.5] },
    // 좌측 선베드 데크 무드 조명
    { type: 'point', color: 0xffcf87, intensity: 45, distance: 16, pos: [-8.0, 3.5, -1.5] },
  ],
  buildInterior: buildVipPoolInterior,
};
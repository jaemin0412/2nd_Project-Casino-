import { vipLoungeModels } from './models.js';
import { vipLoungeMovement } from './movement.js';
import { vipLoungeSeats } from './seats.js';
import { vipLoungeInteractables } from './interactions.js';
import { buildVipLoungeInterior } from './interior.js';
import { createVipStageRuntime } from './stageEffects.js';

export const vipLoungeRoom = {
  id: 'vip-lounge-room',
  bannerName: 'VIP LOUNGE · 프라이빗 VIP 라운지',
  size: { width: 32, height: 8.5, depth: 28 },
  theme: {
    floorColor: 0x1e1b24,
    wallColor: 0x161219,
    ceilingColor: 0x0e0b10,
    accentColor: 0xfde047,
  },
  ...vipLoungeMovement,
  models: vipLoungeModels,
  interactables: vipLoungeInteractables,
  seats: vipLoungeSeats,
  lights: [
    // 중앙 대형 소파 메인 조명
    { type: 'point', color: 0xffd58a, intensity: 110, distance: 34, pos: [-0.8, 6.2, -1.5], castShadow: true },
    // 우측 당구대 & 1인 소파 존 조명
    { type: 'point', color: 0xfbbf24, intensity: 85, distance: 26, pos: [9.2, 5.8, -2.5] },
    // 좌측 소공연장 무대 스포트 무드 조명
    { type: 'point', color: 0xffc4d6, intensity: 85, distance: 24, pos: [-11.0, 6.0, -1.5] },
    // 뒷벽 와인바 간접 조명
    { type: 'point', color: 0xffc870, intensity: 65, distance: 18, pos: [0, 4.2, -11.8] },
    // 좌측 벽난로 & 흔들의자 존 무드 조명
    { type: 'point', color: 0xff7b3a, intensity: 45, distance: 16, pos: [-13.2, 2.0, 6.5] },
    // 우측 벽난로 존 무드 조명
    { type: 'point', color: 0xff7b3a, intensity: 45, distance: 16, pos: [13.2, 2.0, -1.5] },
    // 우측 전방 전시용차 & 레이싱 모델 쇼케이스 조명
    { type: 'point', color: 0xfff3d6, intensity: 70, distance: 20, pos: [8.8, 5.8, 8.8] },
  ],
  buildInterior: buildVipLoungeInterior,
  createRuntime: createVipStageRuntime,
};
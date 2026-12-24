import { entranceStaffModels } from './staff.js';
import { entranceLightingModels } from './lighting.js';
import { entranceFlameModels } from './fireBowlLayout.js';
import { vipLoungeFurnitureModels } from '../vipLounge/furniture.js';

export const entranceModels = [
  ...entranceFlameModels,
  // 1. 초입 환영 도어맨 2명 (레드카펫 양옆 웅장한 스케일)
  {
    ...entranceStaffModels.staff1,
    pos: [-2.9, 0, 11.8],
    rotY: Math.PI / 5,
    targetHeight: 2.25,
    anim: { type: 'idle' },
  },
  {
    ...entranceStaffModels.staff2,
    pos: [2.9, 0, 11.8],
    optionalDecoration: true,
    rotY: -Math.PI / 5,
    targetHeight: 2.28,
    anim: { type: 'idle' },
  },

  // 2. 레드카펫 양옆 순찰 컨시어지 2명 (중앙 동선 침범 없이 사이드 라인 왕복)
  {
    ...entranceStaffModels.staff1,
    pos: [-3.6, 0, 5.5],
    optionalDecoration: true,
    targetHeight: 2.18,
    anim: { type: 'patrol', waypoints: [[-3.6, 5.5], [-3.6, -8.5]], speed: 1.15 },
  },
  {
    ...entranceStaffModels.staff2,
    pos: [3.6, 0, -8.5],
    optionalDecoration: true,
    targetHeight: 2.22,
    anim: { type: 'patrol', waypoints: [[3.6, -8.5], [3.6, 5.5]], speed: 1.15 },
  },

  // 3. 우측 웰컴 체크인 리셉션 스태프 & 좌측 포토월 호스트
  {
    ...entranceStaffModels.staff2,
    pos: [6.2, 0, -1.5],
    rotY: -Math.PI / 2,
    targetHeight: 2.22,
    anim: { type: 'idle' },
  },
  {
    ...entranceStaffModels.staff1,
    pos: [-6.1, 0, 1.6],
    rotY: Math.PI / 3,
    targetHeight: 2.2,
    anim: { type: 'idle' },
  },

  // 4. 좌·우 사이드 안내 스태프 & 게스트 4명
  {
    ...entranceStaffModels.staff1,
    pos: [-5.6, 0, -4.5],
    optionalDecoration: true,
    rotY: Math.PI / 3,
    targetHeight: 2.18,
    anim: { type: 'idle' },
  },
  {
    ...entranceStaffModels.staff2,
    pos: [5.6, 0, 3.5],
    optionalDecoration: true,
    rotY: -Math.PI / 3,
    targetHeight: 2.24,
    anim: { type: 'idle' },
  },
  {
    ...entranceStaffModels.staff1,
    pos: [-6.4, 0, -9.8],
    optionalDecoration: true,
    rotY: Math.PI / 2.4,
    targetHeight: 2.2,
    anim: { type: 'idle' },
  },
  {
    ...entranceStaffModels.staff2,
    pos: [6.4, 0, -9.8],
    optionalDecoration: true,
    rotY: -Math.PI / 2.4,
    targetHeight: 2.22,
    anim: { type: 'idle' },
  },

  // 5. MAIN LOBBY 입장 문 양옆 대형 VIP 가드 2명
  {
    ...entranceStaffModels.staff3,
    pos: [-2.5, 0, -13.0],
    rotY: 0.2,
    targetHeight: 2.38,
    anim: { type: 'idle' },
  },
  {
    ...entranceStaffModels.staff4,
    pos: [2.5, 0, -13.0],
    rotY: -0.2,
    targetHeight: 2.38,
    anim: { type: 'idle' },
  },

  // 6. 초입 좌·우 발렛파킹 슈퍼카 2대 (입구 스케일 확대)
  {
    file: 'g-class/g-class.glb',
    pos: [-5.5, 0, 7.6],
    rotY: Math.PI / 6,
    targetHeight: 2.22,
    snapBottomY: 0,
  },
  {
    ...vipLoungeFurnitureModels.item17,
    pos: [5.5, 0, 7.6],
    rotY: -Math.PI / 6,
    targetHeight: 1.6,
    snapBottomY: 0,
  },

  // 7. 천장 샹들리에 3기 (7.5m 층고와 30m 깊이에 맞춰 배치)
  { ...entranceLightingModels.fixture1, pos: [0, 6.3, 8.5], targetHeight: 2.6 },
  { ...entranceLightingModels.fixture2, pos: [0, 6.3, 0.0], targetHeight: 2.65 },
  { ...entranceLightingModels.fixture1, pos: [0, 6.3, -8.5], targetHeight: 2.6 },
];

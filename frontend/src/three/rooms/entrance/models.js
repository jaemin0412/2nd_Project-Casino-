import { entranceStaffModels } from './staff.js';
import { entranceLightingModels } from './lighting.js';
import { vipLoungeFurnitureModels } from '../vipLounge/furniture.js';

export const entranceModels = [
  // 1. 초입 환영 도어맨 2명
  {
    ...entranceStaffModels.staff1,
    file: 'attendent.glb',
    pos: [-2.9, 0, 11.8],
    rotY: Math.PI / 5,
    targetHeight: 2.25,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },
  {
    ...entranceStaffModels.staff2,
    file: 'attendent.glb',
    pos: [2.9, 0, 11.8],
    rotY: -Math.PI / 5,
    targetHeight: 2.28,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },

  // 2. 레드카펫 양옆 순찰 컨시어지 2명
  {
    ...entranceStaffModels.staff1,
    file: 'attendent.glb',
    pos: [-3.6, 0, 5.5],
    rotY: 0,
    targetHeight: 2.18,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      clipName: 'mixamo.com',
      points: [
        [-3.6, 5.5],
        [-3.6, -8.5],
      ],
      waypoints: [
        [-3.6, 5.5],
        [-3.6, -8.5],
      ],
      speed: 1.15,
    },
  },
  {
    ...entranceStaffModels.staff2,
    file: 'attendent.glb',
    pos: [3.6, 0, -8.5],
    rotY: Math.PI,
    targetHeight: 2.22,
    snapBottomY: 0,
    anim: {
      type: 'patrol',
      clipName: 'mixamo.com',
      points: [
        [3.6, -8.5],
        [3.6, 5.5],
      ],
      waypoints: [
        [3.6, -8.5],
        [3.6, 5.5],
      ],
      speed: 1.15,
    },
  },

  // 3. 우측 웰컴 체크인 리셉션 스태프 & 좌측 포토월 호스트
  {
    ...entranceStaffModels.staff2,
    file: 'attendent.glb',
    pos: [6.2, 0, -1.5],
    rotY: -Math.PI / 2,
    targetHeight: 2.22,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },
  {
    ...entranceStaffModels.staff1,
    file: 'attendent.glb',
    pos: [-6.1, 0, 1.6],
    rotY: Math.PI / 3,
    targetHeight: 2.2,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },

  // 4. 좌·우 사이드 안내 스태프 & 게스트 4명
  {
    ...entranceStaffModels.staff1,
    pos: [-5.6, 0, -4.5],
    rotY: Math.PI / 3,
    targetHeight: 2.18,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },
  {
    ...entranceStaffModels.staff2,
    pos: [5.6, 0, 3.5],
    rotY: -Math.PI / 3,
    targetHeight: 2.24,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },
  {
    ...entranceStaffModels.staff1,
    pos: [-6.4, 0, -9.8],
    rotY: Math.PI / 2.4,
    targetHeight: 2.2,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },
  {
    ...entranceStaffModels.staff2,
    pos: [6.4, 0, -9.8],
    rotY: -Math.PI / 2.4,
    targetHeight: 2.22,
    snapBottomY: 0,
    anim: { type: 'idle', clipName: 'mixamo.com' },
  },

  // 5. MAIN LOBBY 입장 문 양옆 대형 VIP 가드 2명
  {
    ...entranceStaffModels.staff3,
    file: 'guard.glb',
    pos: [-2.5, 0, -13.0],
    rotY: 0.2,
    targetHeight: 2.38,
    snapBottomY: 0,
    anim: { type: 'guard', clipName: 'mixamo.com' },
  },
  {
    ...entranceStaffModels.staff4,
    file: 'guard.glb',
    pos: [2.5, 0, -13.0],
    rotY: -0.2,
    targetHeight: 2.38,
    snapBottomY: 0,
    anim: { type: 'guard', clipName: 'mixamo.com' },
  },

  // 6. 초입 좌·우 발렛파킹 슈퍼카 2대
  {
    ...vipLoungeFurnitureModels.item17,
    pos: [-5.5, 0, 7.6],
    rotY: Math.PI / 6,
    targetHeight: 1.6,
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
  {
    ...entranceLightingModels.fixture1,
    pos: [0, 6.3, 8.5],
    targetHeight: 2.6,
  },
  {
    ...entranceLightingModels.fixture2,
    pos: [0, 6.3, 0.0],
    targetHeight: 2.65,
  },
  {
    ...entranceLightingModels.fixture1,
    pos: [0, 6.3, -8.5],
    targetHeight: 2.6,
  },
];
import { entranceStaffModels } from './staff.js';
import { entranceLightingModels } from './lighting.js';
import { vipLoungeFurnitureModels } from '../vipLounge/furniture.js';

export const entranceModels = [
  // 1. 초입 환영 도어맨 2명 (스폰 바로 앞)
  { ...entranceStaffModels.staff1, pos: [-2.8, 0, 11.8], rotY: Math.PI / 5, anim: { type: 'idle' } },
  { ...entranceStaffModels.staff2, pos: [2.8, 0, 11.8], rotY: -Math.PI / 5, anim: { type: 'idle' } },

  // 2. 레드카펫 양옆 순찰 컨시어지 2명 (왕복 이동)
  {
    ...entranceStaffModels.staff1,
    pos: [-3.4, 0, 5.5],
    anim: { type: 'patrol', waypoints: [[-3.4, 5.5], [-3.4, -7.5]], speed: 1.15 },
  },
  {
    ...entranceStaffModels.staff2,
    pos: [3.4, 0, -7.5],
    anim: { type: 'patrol', waypoints: [[3.4, -7.5], [3.4, 5.5]], speed: 1.15 },
  },

  // 3. 우측 웰컴 체크인 리셉션 직원 & 좌측 포토월 스태프
  { ...entranceStaffModels.staff1, pos: [6.4, 0, -1.5], rotY: -Math.PI / 2, anim: { type: 'idle' } },
  { ...entranceStaffModels.staff2, pos: [-6.1, 0, 1.6], rotY: Math.PI / 3, anim: { type: 'idle' } },

  // 4. 입장 대기 / 관람 VIP 게스트 2명
  { ...entranceStaffModels.staff3, pos: [-5.2, 0, -4.5], rotY: Math.PI / 4, anim: { type: 'idle' } },
  { ...entranceStaffModels.staff4, pos: [4.8, 0, 3.2], rotY: -Math.PI / 3, anim: { type: 'idle' } },

  // 5. 메인 로비 입장 문 양옆 VIP 가드 2명 (depth 30에 맞춰 z: -13.0)
  { ...entranceStaffModels.staff3, pos: [-2.4, 0, -13.0], rotY: 0.2, anim: { type: 'idle' } },
  { ...entranceStaffModels.staff4, pos: [2.4, 0, -13.0], rotY: -0.2, anim: { type: 'idle' } },

  // 6. 초입 좌·우 발렛파킹 슈퍼카 2대
  { ...vipLoungeFurnitureModels.item17, pos: [-5.5, 0, 7.6], rotY: Math.PI / 6, snapBottomY: 0 },
  { ...vipLoungeFurnitureModels.item17, pos: [5.5, 0, 7.6], rotY: -Math.PI / 6, snapBottomY: 0 },

  // 7. 천장 샹들리에 2기 (높이 7.5m, 깊이 30m에 맞춰 재배치)
  { ...entranceLightingModels.fixture1, pos: [0, 6.2, 5.0] },
  { ...entranceLightingModels.fixture2, pos: [0, 6.2, -6.5] },
];
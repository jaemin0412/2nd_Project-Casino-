import { lobbyFountainModels } from './fountain.js';
import { lobbyBilliardsModels } from './billiards.js';
import { lobbyFurnitureModels } from './furniture.js';
import { lobbyStaffModels } from './staff.js';
import { lobbyLightingModels } from './lighting.js';
import { lobbyCrowdModels } from './crowdModels.js';

// Lobby: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const lobbyModels = [
  // 중앙 메인 분수대
  lobbyFountainModels.fountain1,

  // 좌측 하단 당구 존
  lobbyBilliardsModels.billiards1,
  lobbyBilliardsModels.billiards2,
  lobbyBilliardsModels.billiards3,

  // 대기 벤치 & 휴식 소파
  lobbyFurnitureModels.item1,
  lobbyFurnitureModels.item2,
  lobbyFurnitureModels.item3,

  // 로비 환영 컨시어지 스태프 (제자리 숨쉬기/둘러보기 적용)
  { ...lobbyStaffModels.staff1, anim: { type: 'idle' } },
  { ...lobbyStaffModels.staff2, anim: { type: 'idle' } },
  { ...lobbyStaffModels.staff3, anim: { type: 'idle' } },

  // 편의시설 (자판기 + 쓰레기통)
  lobbyFurnitureModels.item4,
  lobbyFurnitureModels.item5,
  lobbyFurnitureModels.item6,

  // 천장 대형 샹들리에 2기
  lobbyLightingModels.fixture1,
  lobbyLightingModels.fixture2,

  // 2층 VIP 라운지 계단 입구 전담 가드
  { ...lobbyStaffModels.staff4, anim: { type: 'idle' } },

  // 로비 군중 & 순찰 NPC (전개 연산자 적용)
  ...lobbyCrowdModels,

  { file: '로비화분.glb', pos: [-9.9, 0, -11.8], rotY: 0, targetHeight: 1.8, snapBottomY: 0 },
  { file: '로비화분.glb', pos: [9.9, 0, -11.8], rotY: 0, targetHeight: 1.8, snapBottomY: 0 },
  { file: '로비화분.glb', pos: [-11.8, 0, -7.2], rotY: Math.PI / 2, targetHeight: 1.8, snapBottomY: 0 },
  { file: '로비화분.glb', pos: [11.8, 0, -7.2], rotY: -Math.PI / 2, targetHeight: 1.8, snapBottomY: 0 },
];
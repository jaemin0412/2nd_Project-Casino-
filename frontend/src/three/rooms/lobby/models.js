import { lobbyFountainModels } from './fountain.js';
import { lobbyBilliardsModels } from './billiards.js';
import { lobbyFurnitureModels } from './furniture.js';
import { lobbyStaffModels } from './staff.js';
import { lobbyLightingModels } from './lighting.js';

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

    // 로비 환영 컨시어지 스태프
    lobbyStaffModels.staff1,
    lobbyStaffModels.staff2,
    lobbyStaffModels.staff3,

    // 편의시설 (자판기 + 쓰레기통)
    lobbyFurnitureModels.item4,
    lobbyFurnitureModels.item5,
    lobbyFurnitureModels.item6,

    // 천장 대형 샹들리에 2기
    lobbyLightingModels.fixture1,
    lobbyLightingModels.fixture2,

    // 2층 VIP 라운지 계단 입구 전담 가드
    lobbyStaffModels.staff4,
  ];

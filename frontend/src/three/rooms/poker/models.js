import { pokerTableModels } from './table.js';
import { pokerDealerModels } from './dealer.js';
import { pokerFurnitureModels } from './furniture.js';
import { pokerStaffModels } from './staff.js';
import { pokerLightingModels } from './lighting.js';

// Poker: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const pokerModels = [
    // 중앙 메인 포커 테이블 + 딜러 + 6석
    pokerTableModels.table1,
    pokerTableModels.chips2,
    pokerDealerModels.dealer1,    
    pokerFurnitureModels.item1,
    pokerFurnitureModels.item2,
    pokerFurnitureModels.item3,
    pokerFurnitureModels.item4,
    pokerFurnitureModels.item5,

    // 좌·우 관람 소파 & 스태프
    pokerFurnitureModels.item6,
    pokerFurnitureModels.item7,
    pokerStaffModels.staff1,
    pokerFurnitureModels.item8,
    pokerLightingModels.fixture1,
  ];

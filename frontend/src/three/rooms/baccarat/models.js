import { baccaratTableModels } from './table.js';
import { baccaratDealerModels } from './dealer.js';
import { baccaratFurnitureModels } from './furniture.js';
import { baccaratStaffModels } from './staff.js';
import { baccaratLightingModels } from './lighting.js';

// Baccarat: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const baccaratModels = [
    // 중앙 VIP 바카라 테이블 + 딜러 + 칩
    baccaratTableModels.table1,
    baccaratTableModels.chips2,
    baccaratDealerModels.dealer1,
    baccaratFurnitureModels.item1,
    baccaratFurnitureModels.item2,
    baccaratFurnitureModels.item3,
    baccaratFurnitureModels.item4,

    // 사이드 소파 · 스태프 · 샹들리에
    baccaratFurnitureModels.item5,
    baccaratStaffModels.staff1,
    baccaratFurnitureModels.item6,
    baccaratLightingModels.fixture1,
  ];

import { blackjackTableModels } from './table.js';
import { blackjackDealerModels } from './dealer.js';
import { blackjackFurnitureModels } from './furniture.js';
import { blackjackStaffModels } from './staff.js';
import { blackjackLightingModels } from './lighting.js';

// Blackjack: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const blackjackModels = [
    // 좌측 블랙잭 테이블 A
    blackjackTableModels.table1,
    blackjackTableModels.chips2,
    blackjackDealerModels.dealer1,
    blackjackFurnitureModels.item1,
    blackjackFurnitureModels.item2,
    blackjackFurnitureModels.item3,

    // 우측 블랙잭 테이블 B
    blackjackTableModels.table3,
    blackjackTableModels.chips4,
    blackjackDealerModels.dealer2,
    blackjackFurnitureModels.item4,
    blackjackFurnitureModels.item5,
    blackjackFurnitureModels.item6,

    // 대기석 · 스태프 · 샹들리에
    blackjackFurnitureModels.item7,
    blackjackStaffModels.staff1,
    blackjackFurnitureModels.item8,
    blackjackLightingModels.fixture1,
  ];

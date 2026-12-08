import { rouletteTableModels } from './table.js';
import { rouletteDealerModels } from './dealer.js';
import { rouletteFurnitureModels } from './furniture.js';
import { rouletteStaffModels } from './staff.js';
import { rouletteLightingModels } from './lighting.js';

// Roulette: 기존 models 값과 배열 순서를 그대로 보존합니다.
export const rouletteModels = [
    // 중앙 유러피안 룰렛 테이블 + 딜러 + 칩
    rouletteTableModels.table1,
    rouletteTableModels.chips2,
    rouletteDealerModels.dealer1,
    rouletteFurnitureModels.item1,
    rouletteFurnitureModels.item2,
    rouletteFurnitureModels.item3,

    // 대기 벤치 · 스태프 · 샹들리에
    rouletteFurnitureModels.item4,
    rouletteFurnitureModels.item5,
    rouletteStaffModels.staff1,
    rouletteFurnitureModels.item6,
    rouletteLightingModels.fixture1,
  ];

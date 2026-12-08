import { baccaratTableModels } from './table.js';
import { baccaratDealerModels } from './dealer.js';
import { baccaratChairModels, baccaratFurnitureModels } from './furniture.js';
import { baccaratStaffModels } from './staff.js';
import { baccaratLightingModels } from './lighting.js';

export const baccaratModels = [
  // The old table GLB is replaced, not overlaid with a second table.
  baccaratTableModels.chips2,
  baccaratDealerModels.dealer1,
  ...baccaratChairModels,
  baccaratFurnitureModels.item5,
  baccaratStaffModels.staff1,
  baccaratFurnitureModels.item6,
  baccaratLightingModels.fixture1,
];

import { blackjackTableModels } from './table.js';
import { blackjackDealerModels } from './dealer.js';
import { blackjackChairModels, blackjackFurnitureModels } from './furniture.js';
import { blackjackStaffModels } from './staff.js';
import { blackjackHeroModels } from './heroes.js';
export const blackjackModels = [
  ...Object.values(blackjackTableModels),
  ...Object.values(blackjackDealerModels),
  ...blackjackChairModels,
  ...Object.values(blackjackFurnitureModels),
  ...Object.values(blackjackStaffModels),
  ...blackjackHeroModels,
];

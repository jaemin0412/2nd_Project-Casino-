import { pokerDealerModels } from './dealer.js';
import { pokerStaffModels } from './staff.js';
export const pokerModels = [
  pokerDealerModels.dealer1,
  { ...pokerStaffModels.staff1, pos: [-7.4, 0, 6.4], rotY: 0.6 },
];

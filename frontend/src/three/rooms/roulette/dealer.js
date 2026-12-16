import { DEALER_BODY_BOTTOM, DEALER_BODY_HEIGHT, DEALER_Z } from '../../games/roulette/rouletteDealer.js';
import { ROOM_TABLE_SCALE, ROOM_TABLE_Y, ROOM_TABLE_Z } from './table.js';

const dealerBottom = ROOM_TABLE_Y + DEALER_BODY_BOTTOM * ROOM_TABLE_SCALE;
export const rouletteDealerModels = {
  dealer1: { file: '딜러누나.glb', pos: [0, dealerBottom, ROOM_TABLE_Z + DEALER_Z * ROOM_TABLE_SCALE], rotY: 0,
    targetHeight: DEALER_BODY_HEIGHT * ROOM_TABLE_SCALE, snapBottomY: dealerBottom, noCastShadow: true },
};

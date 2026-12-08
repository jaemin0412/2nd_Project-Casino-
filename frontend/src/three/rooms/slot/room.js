import { slotModels } from './models.js';
import { slotMovement } from './movement.js';
import { slotSeats } from './seats.js';
import { slotInteractables } from './interactions.js';
import { buildSlotInterior } from './interior.js';

export const slotRoom = {
  id: 'slot-room',
  bannerName: 'SLOT ARCADE · 슬롯 아케이드',
  size: { width: 16, height: 6.5, depth: 18 },
  theme: {
    floorColor: 0x1b0f2a,
    wallColor: 0x140d1f,
    ceilingColor: 0x0c0814,
    accentColor: 0xc084fc,
  },
  ...slotMovement,
  models: slotModels,
  interactables: slotInteractables,
  seats: slotSeats,
  lights: [
    { type: 'point', color: 0xd8b4fe, intensity: 75, distance: 22, pos: [0, 4.7, -2.0], castShadow: true },
    { type: 'point', color: 0xa855f7, intensity: 60, distance: 20, pos: [0, 4.7, 3.0] },
  ],
  buildInterior: buildSlotInterior,
};

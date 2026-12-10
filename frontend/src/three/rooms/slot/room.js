import { slotModels } from './models.js';
import { slotMovement } from './movement.js';
import { slotSeats } from './seats.js';
import { slotInteractables } from './interactions.js';
import { buildSlotInterior } from './interior.js';

const size = { width: 16, height: 6.5, depth: 18 };

export const slotRoom = {
  id: 'slot-room',
  bannerName: 'SLOT ARCADE · 슬롯 아케이드',
  size,
  theme: {
    floorColor: 0x481e28,
    wallColor: 0x26160f,
    ceilingColor: 0x1c120e,
    accentColor: 0xb98245,
  },
  ...slotMovement,
  models: slotModels,
  interactables: slotInteractables,
  seats: slotSeats,
  lights: [
    { type: 'point', color: 0xffc284, intensity: 32, distance: 12, pos: [0, 3.52, -3.0], castShadow: true },
    { type: 'point', color: 0xffd6a4, intensity: 29, distance: 12, pos: [0, 3.52, 3.1] },
    { type: 'point', color: 0xf1a664, intensity: 12, distance: 5.5, pos: [-5.3, 2.8, -3.4] },
    { type: 'point', color: 0xf1a664, intensity: 12, distance: 5.5, pos: [5.3, 2.8, -3.4] },
    { type: 'point', color: 0xf1b478, intensity: 12, distance: 5.5, pos: [-5.3, 2.8, 3.1] },
    { type: 'point', color: 0xf1b478, intensity: 12, distance: 5.5, pos: [5.3, 2.8, 3.1] },
  ],
  buildInterior: (group) => buildSlotInterior(group, size),
};

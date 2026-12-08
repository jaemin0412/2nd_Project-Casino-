import { baccaratModels } from './models.js';
import { baccaratMovement } from './movement.js';
import { baccaratSeats } from './seats.js';
import { baccaratInteractables } from './interactions.js';
import { buildBaccaratInterior } from './interior.js';

export const baccaratRoom = {
  id: 'baccarat-room',
  bannerName: 'BACCARAT ROOM · 바카라 전용실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x1d0f18,
    wallColor: 0x151017,
    ceilingColor: 0x0d090f,
    accentColor: 0xf43f5e,
  },
  ...baccaratMovement,
  models: baccaratModels,
  interactables: baccaratInteractables,
  seats: baccaratSeats,
  lights: [
    { type: 'point', color: 0xffd1b3, intensity: 80, distance: 22, pos: [0, 4.6, -1.0], castShadow: true },
    { type: 'point', color: 0xfb7185, intensity: 38, distance: 16, pos: [0, 4.2, 4.0] },
  ],
  buildInterior: buildBaccaratInterior,
};

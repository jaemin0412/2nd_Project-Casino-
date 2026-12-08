import { pokerModels } from './models.js';
import { pokerMovement } from './movement.js';
import { pokerSeats } from './seats.js';
import { pokerInteractables } from './interactions.js';
import { buildPokerInterior } from './interior.js';

export const pokerRoom = {
  id: 'poker-room',
  bannerName: 'POKER ROOM · 하이롤러 포커실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x260c11,
    wallColor: 0x191014,
    ceilingColor: 0x100a0d,
    accentColor: 0xf59e0b,
  },
  ...pokerMovement,
  models: pokerModels,
  interactables: pokerInteractables,
  seats: pokerSeats,
  lights: [
    { type: 'point', color: 0xffd58a, intensity: 80, distance: 22, pos: [0, 4.6, -0.8], castShadow: true },
    { type: 'point', color: 0xf59e0b, intensity: 40, distance: 16, pos: [0, 4.2, 4.2] },
  ],
  buildInterior: buildPokerInterior,
};

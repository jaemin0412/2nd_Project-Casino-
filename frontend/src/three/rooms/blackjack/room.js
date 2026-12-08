import { blackjackModels } from './models.js';
import { blackjackMovement } from './movement.js';
import { blackjackSeats } from './seats.js';
import { blackjackInteractables } from './interactions.js';
import { buildBlackjackInterior } from './interior.js';

export const blackjackRoom = {
  id: 'blackjack-room',
  bannerName: 'BLACKJACK ROOM · 블랙잭 전용실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x101829,
    wallColor: 0x111521,
    ceilingColor: 0x0b0e17,
    accentColor: 0x60a5fa,
  },
  ...blackjackMovement,
  models: blackjackModels,
  interactables: blackjackInteractables,
  seats: blackjackSeats,
  lights: [
    { type: 'point', color: 0x93c5fd, intensity: 75, distance: 22, pos: [0, 4.8, -1.0], castShadow: true },
    { type: 'point', color: 0xffddaa, intensity: 45, distance: 18, pos: [0, 4.5, 4.2] },
  ],
  buildInterior: buildBlackjackInterior,
};

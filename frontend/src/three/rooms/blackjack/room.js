import { blackjackModels } from './models.js';
import { blackjackMovement } from './movement.js';
import { blackjackSeats } from './seats.js';
import { blackjackInteractables } from './interactions.js';
import { buildBlackjackInterior } from './interior.js';
import { createBlackjackRuntime } from './runtime.js';
import { BLACKJACK_SIZE } from './layout.js';
export const blackjackRoom = {
  id: 'blackjack-room',
  bannerName: 'BLACKJACK · AVENGERS HALL',
  size: BLACKJACK_SIZE,
  theme: {
    floorColor: 0x11141b,
    wallColor: 0x11131a,
    ceilingColor: 0x0d1016,
    accentColor: 0xb99a64,
  },
  ...blackjackMovement,
  models: blackjackModels,
  interactables: blackjackInteractables,
  seats: blackjackSeats,
  lights: [
    { color: 0xffdfab, intensity: 200, distance: 30, pos: [0, 7, 4], castShadow: false },
    { color: 0x447dff, intensity: 180, distance: 22, pos: [-9, 5, 0] },
    { color: 0xff4250, intensity: 160, distance: 22, pos: [9, 5, 0] },
    { color: 0xffe9c2, intensity: 130, distance: 22, pos: [0, 4, -5] },
  ],
  buildInterior: buildBlackjackInterior,
  createRuntime: createBlackjackRuntime,
};

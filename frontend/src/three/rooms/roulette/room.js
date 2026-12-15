import { rouletteModels } from './models.js';
import { rouletteMovement } from './movement.js';
import { rouletteSeats } from './seats.js';
import { rouletteInteractables } from './interactions.js';
import { createRouletteRuntime } from './runtime.js';
import { buildRouletteInterior } from './interior.js';

export const rouletteRoom = {
  id: 'roulette-room',
  bannerName: 'ROULETTE ROOM · 유러피안 룰렛실',
  size: { width: 20, height: 7.2, depth: 20 },
  theme: {
    floorColor: 0x0d241b,
    wallColor: 0x0f1a16,
    ceilingColor: 0x09110e,
    accentColor: 0x34d399,
  },
  ...rouletteMovement,
  models: rouletteModels,
  interactables: rouletteInteractables,
  seats: rouletteSeats,
  lights: [
    { type: 'point', color: 0xa7f3d0, intensity: 75, distance: 22, pos: [0, 4.7, -1.0], castShadow: true },
    { type: 'point', color: 0xffddaa, intensity: 40, distance: 16, pos: [0, 4.3, 4.0] },
  ],
  buildInterior: buildRouletteInterior,
  createRuntime: createRouletteRuntime,
};

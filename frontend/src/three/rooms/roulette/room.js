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
    {
      type: 'point',
      color: 0xffdfb0,
      intensity: 80,
      distance: 16,
      pos: [0, 3.9, 0.5],
      castShadow: true,
    },
    {
      type: 'point',
      color: 0xffbd80,
      intensity: 24,
      distance: 11,
      pos: [0, 3.3, -4.4],
    },
  ],
  buildInterior: buildRouletteInterior,
  createRuntime: createRouletteRuntime,
};

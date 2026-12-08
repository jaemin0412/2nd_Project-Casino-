import { entranceModels } from './models.js';
import { entranceMovement } from './movement.js';
import { entranceSeats } from './seats.js';
import { entranceInteractables } from './interactions.js';
import { buildEntranceInterior } from './interior.js';

export const entranceRoom = {
  id: 'entrance-room',
  bannerName: 'AUREUM GRAND CASINO · ENTRANCE',
  size: { width: 10, height: 6.5, depth: 22 },
  theme: {
    floorColor: 0x161114,
    wallColor: 0x120e11,
    ceilingColor: 0x0a080a,
    accentColor: 0xd4af37,
  },
  ...entranceMovement,
  models: entranceModels,
  interactables: entranceInteractables,
  seats: entranceSeats,
  lights: [
    { type: 'point', color: 0xffddaa, intensity: 70, distance: 20, pos: [0, 4.6, 4.0], castShadow: true },
    { type: 'point', color: 0xffd58a, intensity: 75, distance: 20, pos: [0, 4.6, -4.5] },
    { type: 'point', color: 0xfde047, intensity: 45, distance: 14, pos: [0, 3.8, -9.2] },
  ],
  buildInterior: buildEntranceInterior,
};

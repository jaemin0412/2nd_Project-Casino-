import { vipLoungeModels } from './models.js';
import { vipLoungeMovement } from './movement.js';
import { vipLoungeSeats } from './seats.js';
import { vipLoungeInteractables } from './interactions.js';
import { buildVipLoungeInterior } from './interior.js';

export const vipLoungeRoom = {
  id: 'vip-lounge-room',
  bannerName: 'VIP LOUNGE · 프라이빗 VIP 라운지',
  size: { width: 24, height: 7.5, depth: 22 },
  theme: {
    floorColor: 0x1e1b24,
    wallColor: 0x161219,
    ceilingColor: 0x0e0b10,
    accentColor: 0xfde047,
  },
  ...vipLoungeMovement,
  models: vipLoungeModels,
  interactables: vipLoungeInteractables,
  seats: vipLoungeSeats,
  lights: [
    { type: 'point', color: 0xffd58a, intensity: 85, distance: 26, pos: [0, 5.0, -2.0], castShadow: true },
    { type: 'point', color: 0xfbbf24, intensity: 55, distance: 20, pos: [6.4, 4.8, -3.2] },
    { type: 'point', color: 0xffe4b5, intensity: 45, distance: 18, pos: [-6.5, 4.5, -1.5] },
    { type: 'point', color: 0xffc870, intensity: 40, distance: 12, pos: [0, 3.4, -7.2] },
  ],
  buildInterior: buildVipLoungeInterior,
};

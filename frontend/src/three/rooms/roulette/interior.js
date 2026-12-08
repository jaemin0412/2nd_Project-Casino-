import { addFloorZoneCarpet, createZoneSign } from '../../common/roomHelpers';
import { buildRoulettePortals } from './portals.js';

export function buildRouletteInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -1.0, w: 8.6, d: 7.2, color: 0x0f3b2c, borderColor: 0x34d399 });
    const sign = createZoneSign('ROULETTE ROOM', 'EUROPEAN SINGLE ZERO', '#6ee7b7', 4.4, 1.15);
    sign.position.set(0, 3.9, -7.75);
    group.add(sign);

    buildRoulettePortals(group);
  }

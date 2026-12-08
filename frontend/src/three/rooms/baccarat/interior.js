import { addFloorZoneCarpet, createZoneSign } from '../../common/roomHelpers';
import { buildBaccaratPortals } from './portals.js';

export function buildBaccaratInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -1.0, w: 9.0, d: 7.4, color: 0x3f1224, borderColor: 0xfda4af });
    const sign = createZoneSign('BACCARAT SALON', 'PLAYER · BANKER · TIE', '#fda4af', 4.4, 1.15);
    sign.position.set(0, 3.9, -7.75);
    group.add(sign);

    buildBaccaratPortals(group);
  }

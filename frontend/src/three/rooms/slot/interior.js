import { addFloorZoneCarpet, createZoneSign } from '../../common/roomHelpers';
import { buildSlotPortals } from './portals.js';

export function buildSlotInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -0.5, w: 5.4, d: 13.0, color: 0x32174d, borderColor: 0xc084fc });
    const sign = createZoneSign('MEGA SLOT ARCADE', '777 JACKPOT MACHINES', '#d8b4fe', 4.6, 1.15);
    sign.position.set(0, 4.0, -8.75);
    group.add(sign);

    buildSlotPortals(group);
  }

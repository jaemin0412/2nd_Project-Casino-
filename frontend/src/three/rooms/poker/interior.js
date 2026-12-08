import { addFloorZoneCarpet, createZoneSign } from '../../common/roomHelpers';
import { buildPokerPortals } from './portals.js';

export function buildPokerInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -0.8, w: 8.6, d: 7.4, color: 0x4c141d, borderColor: 0xf59e0b });
    const sign = createZoneSign('HIGH ROLLER POKER', 'TEXAS HOLDEM · PRIVATE TABLE', '#fcd34d', 4.4, 1.15);
    sign.position.set(0, 3.9, -7.75);
    group.add(sign);

    buildPokerPortals(group);
  }

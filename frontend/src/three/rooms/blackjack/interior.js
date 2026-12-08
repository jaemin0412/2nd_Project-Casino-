import { addFloorZoneCarpet, createZoneSign } from '../../common/roomHelpers';
import { buildBlackjackPortals } from './portals.js';

export function buildBlackjackInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -1.4, w: 12.2, d: 6.8, color: 0x132c4f, borderColor: 0x60a5fa });
    const sign = createZoneSign('BLACKJACK ROOM', '21 CLASSIC · VIP TABLES', '#7dd3fc', 4.4, 1.15);
    sign.position.set(0, 3.9, -7.75);
    group.add(sign);

    buildBlackjackPortals(group);
  }

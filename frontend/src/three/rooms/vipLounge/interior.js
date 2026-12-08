import { addFloorZoneCarpet, addZoneDivider, createZoneSign } from '../../common/roomHelpers';
import { buildVipLoungeBar } from './bar.js';
import { buildVipLoungePortals } from './portals.js';

export function buildVipLoungeInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -2.0, w: 8.0, d: 6.4, color: 0x33202a, borderColor: 0xfde047 });
    addFloorZoneCarpet(group, { x: 6.4, z: -3.2, w: 4.8, d: 5.8, color: 0x261d17, borderColor: 0xd4af37 });
    addZoneDivider(group, -4.3, 1.6, -2.5, 1.6);
    addZoneDivider(group, 2.5, 1.6, 4.3, 1.6);

    // === VIP 와인바 카운터 & 바 스툴 ===
    buildVipLoungeBar(group);

    const sign = createZoneSign('AUREUM VIP LOUNGE', 'PRIVATE CONCIERGE & RELAX', '#fde047', 4.8, 1.2);
    sign.position.set(0, 4.3, -8.75);
    group.add(sign);

    buildVipLoungePortals(group);
  }

import { addFloorZoneCarpet, addZoneDivider, createZoneSign } from '../../common/roomHelpers';
import { buildVipLoungeBar } from './bar.js';
import { buildVipLoungePortals } from './portals.js';
import { buildVipLoungeStage } from './stage.js'; 
import { buildVipRankingScreen } from './rankingScreen.js'; 

export function buildVipLoungeInterior(group) {
  // 1. 중앙 대형 라운지 소파 카펫
  addFloorZoneCarpet(group, { x: 0.6, z: -1.2, w: 7.2, d: 6.8, color: 0x33202a, borderColor: 0xfde047 });
  // 2. 좌측 소공연장 카펫
  addFloorZoneCarpet(group, { x: -8.6, z: -1.2, w: 5.2, d: 7.4, color: 0x3a101d, borderColor: 0xfde047 });
  // 3. 우측 프라이빗 당구대 카펫
  addFloorZoneCarpet(group, { x: 7.8, z: -2.8, w: 5.2, d: 6.2, color: 0x261d17, borderColor: 0xd4af37 });

  // 입구 동선 벨벳 차단봉
  addZoneDivider(group, -4.8, 3.0, -2.6, 3.0);
  addZoneDivider(group, 2.6, 3.0, 4.8, 3.0);

  // VIP 와인바 카운터 & 바 스툴
  buildVipLoungeBar(group);

  // 뒷벽 상단 메인 간판 (z: -10.75 벽면 밀착)
  const sign = createZoneSign('AUREUM VIP LOUNGE', 'PRIVATE CONCIERGE & LIVE STAGE', '#fde047', 5.2, 1.25);
  sign.position.set(0, 4.7, -10.75);
  group.add(sign);

  buildVipLoungePortals(group);
  buildVipLoungeStage(group); 
  buildVipRankingScreen(group);
}
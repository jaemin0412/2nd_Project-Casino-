import { addFloorZoneCarpet, addWallPillar, addZoneDivider, createZoneSign } from '../../common/roomHelpers';
import { buildEntrancePortals } from './portals.js';
import { buildEntranceClassicalDecor } from './classicalDecor.js';

export function buildEntranceInterior(group) {
    // 입구부터 로비 문까지 이어지는 롱 레드카펫
    addFloorZoneCarpet(group, { x: 0, z: 0, w: 4.2, d: 20.4, color: 0x6b111b, borderColor: 0xd4af37 });

    // 클래식 야간 외관 & 열주 통로 적용
    buildEntranceClassicalDecor(group, { width: 16, height: 8.2, depth: 22 });

    // 양옆 레드카펫 벨벳 차단봉
    addZoneDivider(group, -2.4, 5.5, -2.4, -2.5);
    addZoneDivider(group, 2.4, 5.5, 2.4, -2.5);

    // 양쪽 벽면 장식 기둥
    [-6.0, 0, 6.0].forEach((z) => {
      addWallPillar(group, -4.75, z, 6.5);
      addWallPillar(group, 4.75, z, 6.5);
    });

    // 정면 상단 웰컴 간판
    const sign = createZoneSign('WELCOME TO AUREUM', 'ROYAL GRAND CASINO', '#f5d78e', 5.2, 1.25);
    sign.position.set(0, 4.8, -10.72);
    group.add(sign);

    // 메인 로비로 들어가는 대형 포탈 문
    buildEntrancePortals(group);
  }

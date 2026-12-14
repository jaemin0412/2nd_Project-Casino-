import { addPortalDoor } from '../../common/roomHelpers';

export function buildVipLoungePortals(group) {
  // 1. 메인 로비 출구 포탈 (앞벽 z: 17.85 밀착)
  addPortalDoor(group, {
    pos: [0, 0, 17.85],
    rotY: Math.PI,
    title: 'EXIT TO LOBBY',
    subtitle: '메인 로비로 이동',
    accentColor: '#f5d78e',
    accentHex: 0xd4af37,
  });

  // 2. VIP 실내 수영장 이동 포탈 (뒷벽 z: -17.85 밀착, 바/냉장고/자판기 옆 여백 x: 13.5 배치)
  addPortalDoor(group, {
    pos: [13.5, 0, -17.85],
    rotY: 0,
    title: 'VIP INDOOR POOL',
    subtitle: '프라이빗 실내 수영장',
    accentColor: '#5eead4',
    accentHex: 0x14b8a6,
  });
}
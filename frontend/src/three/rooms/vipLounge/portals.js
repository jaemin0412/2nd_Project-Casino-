import { addPortalDoor } from '../../common/roomHelpers';

export function buildVipLoungePortals(group) {
  // 1. 메인 로비로 나가는 출구 포탈 (앞벽 중앙)
  addPortalDoor(group, {
    pos: [0, 0, 13.82],
    rotY: Math.PI,
    title: 'EXIT TO LOBBY',
    subtitle: '메인 로비로 이동',
    accentColor: '#f5d78e',
    accentHex: 0xd4af37,
  });

  // 2. [신규] VIP 실내 수영장 이동 포탈 (뒷벽 우측 여백)
  addPortalDoor(group, {
    pos: [12.6, 0, -13.82],
    rotY: 0,
    title: 'VIP INDOOR POOL',
    subtitle: '프라이빗 실내 수영장',
    accentColor: '#5eead4',
    accentHex: 0x14b8a6,
  });
}
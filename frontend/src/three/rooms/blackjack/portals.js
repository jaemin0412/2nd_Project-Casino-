import { addPortalDoor } from '../../common/roomHelpers';

export function buildBlackjackPortals(group) {
addPortalDoor(group, {
      pos: [0, 0, 7.82],
      rotY: Math.PI,
      title: 'EXIT TO LOBBY',
      subtitle: '메인 로비로 이동',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    });
}

import { addPortalDoor } from '../../common/roomHelpers';

export function buildEntrancePortals(group) {
addPortalDoor(group, {
      pos: [0, 0, -10.82],
      rotY: 0,
      title: 'MAIN LOBBY',
      subtitle: '카지노 메인 로비 입장',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    });
}

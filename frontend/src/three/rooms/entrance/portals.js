import { addPortalDoor } from '../../common/roomHelpers';
import { styleMainLobbyDoor } from '../../common/mainLobbyDoorStyle.js';

export function buildEntrancePortals(group) {
  const door = addPortalDoor(group, {
      pos: [0, 0, -14.8],
      rotY: 0,
      title: 'MAIN LOBBY',
      subtitle: '카지노 메인 로비 입장',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    });
  styleMainLobbyDoor(door);
}

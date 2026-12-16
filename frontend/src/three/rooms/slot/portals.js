import { addStyledGameDoor } from '../../common/gameDoorStyle.js';

export function buildSlotPortals(group) {
addStyledGameDoor(group, {
      pos: [0, 0, 8.82],
      rotY: Math.PI,
      title: 'EXIT TO LOBBY',
      subtitle: '메인 로비로 이동',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    }, 'slot');
}

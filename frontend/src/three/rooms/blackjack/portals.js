import { addStyledGameDoor } from '../../common/gameDoorStyle.js';
export function buildBlackjackPortals(group) {
  addStyledGameDoor(group, {
    pos: [0, 0, 11.82],
    rotY: Math.PI,
    title: 'CASH-NO · MAIN LOBBY',
    subtitle: '메인 로비로 돌아가기',
    accentColor: '#dcc18a',
    accentHex: 0xc6a46a,
  }, 'blackjack');
}

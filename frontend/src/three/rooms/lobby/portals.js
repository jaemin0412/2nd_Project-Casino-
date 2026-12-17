import { addPortalDoor } from '../../common/roomHelpers';
import { addStyledGameDoor } from '../../common/gameDoorStyle.js';
import { styleMainLobbyDoor } from '../../common/mainLobbyDoorStyle.js';

export function buildLobbyPortals(group) {
  addStyledGameDoor(group, {
    pos: [-7.2, 0, -12.82],
    rotY: 0,
    title: 'BACCARAT ROOM',
    subtitle: 'HIGH ROLLER TABLE',
    accentColor: '#fda4af',
    accentHex: 0xf43f5e,
  }, 'baccarat');
  addStyledGameDoor(group, {
    pos: [0, 0, -12.82],
    rotY: 0,
    title: 'ROULETTE ROOM',
    subtitle: 'EUROPEAN SINGLE ZERO',
    accentColor: '#6ee7b7',
    accentHex: 0x34d399,
  }, 'roulette');
  addStyledGameDoor(group, {
    pos: [7.2, 0, -12.82],
    rotY: 0,
    title: 'DICE CLUB',
    subtitle: 'SIC BO · CHUCK-A-LUCK · CRAPS',
    accentColor: '#fcd34d',
    accentHex: 0xf59e0b,
  }, 'dice');
  addStyledGameDoor(group, {
    pos: [-12.82, 0, -7.2],
    rotY: Math.PI / 2,
    title: 'SLOT ARCADE',
    subtitle: 'MEGA JACKPOT ZONE',
    accentColor: '#d8b4fe',
    accentHex: 0xc084fc,
  }, 'slot');
  addStyledGameDoor(group, {
    pos: [-12.82, 0, 5.8],
    rotY: Math.PI / 2,
    title: "HOLD'EM ROOM",
    subtitle: 'TEXAS HOLDEM TABLES',
    accentColor: '#fbbf24',
    accentHex: 0xf59e0b,
  }, 'holdem');
  addStyledGameDoor(group, {
    pos: [12.82, 0, -1.0],
    rotY: -Math.PI / 2,
    title: 'BLACKJACK ROOM',
    subtitle: '21 CLASSIC TABLES',
    accentColor: '#7dd3fc',
    accentHex: 0x60a5fa,
  }, 'blackjack');
  const entrance = addPortalDoor(group, {
    pos: [0, 0, 12.82],
    rotY: Math.PI,
    title: 'ENTRANCE',
    subtitle: '카지노 입구 통로로 이동',
    accentColor: '#f5d78e',
    accentHex: 0xd4af37,
  });
  styleMainLobbyDoor(entrance);
}
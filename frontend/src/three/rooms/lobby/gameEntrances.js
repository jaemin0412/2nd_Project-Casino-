export const lobbyGameEntrances = [
  {
    id: 'baccarat-room', name: '바카라 전용실', style: 'baccarat',
    pos: [-7.2, 0, -12.82], rotY: 0, guideOffset: 2.12,
    title: 'BACCARAT ROOM', subtitle: 'HIGH ROLLER TABLE', accentColor: '#fda4af', accentHex: 0xf43f5e,
  },
  {
    id: 'roulette-room', name: '룰렛 전용실', style: 'roulette',
    pos: [0, 0, -12.82], rotY: 0, guideOffset: 2.12,
    title: 'ROULETTE ROOM', subtitle: 'EUROPEAN SINGLE ZERO', accentColor: '#6ee7b7', accentHex: 0x34d399,
  },
  {
    id: 'poker-room', name: '주사위 클럽', style: 'dice',
    pos: [7.2, 0, -12.82], rotY: 0, guideOffset: 2.7,
    title: 'DICE CLUB', subtitle: 'SIC BO · CHUCK-A-LUCK · CRAPS', accentColor: '#fcd34d', accentHex: 0xf59e0b,
  },
  {
    id: 'slot-room', name: '슬롯 아케이드', style: 'slot',
    pos: [-12.82, 0, -7.2], rotY: Math.PI / 2, guideOffset: -2.25,
    title: 'SLOT ARCADE', subtitle: 'MEGA JACKPOT ZONE', accentColor: '#d8b4fe', accentHex: 0xc084fc,
  },
  {
    id: 'holdem-room', name: '홀덤 전용실', style: 'holdem',
    pos: [-12.82, 0, 5.8], rotY: Math.PI / 2, guideOffset: -2.12,
    title: "HOLD'EM ROOM", subtitle: 'TEXAS HOLDEM TABLES', accentColor: '#fbbf24', accentHex: 0xf59e0b,
  },
  {
    id: 'blackjack-room', name: '블랙잭 전용실', style: 'blackjack',
    pos: [12.82, 0, -1.0], rotY: -Math.PI / 2, guideOffset: -2.12,
    title: 'BLACKJACK ROOM', subtitle: '21 CLASSIC TABLES', accentColor: '#7dd3fc', accentHex: 0x60a5fa,
  },
];

function offset({ pos: [x, y, z], rotY }, forward, sideways = 0) {
  return [
    x + Math.sin(rotY) * forward + Math.cos(rotY) * sideways,
    y,
    z + Math.cos(rotY) * forward - Math.sin(rotY) * sideways,
  ];
}

const guideDepth = 0.44;
const deskDistance = 0.7;
const guides = lobbyGameEntrances.map(door => ({
  door,
  pos: offset(door, guideDepth, door.guideOffset),
  deskPos: offset(door, guideDepth + deskDistance, door.guideOffset),
}));

export const lobbyGamePortals = lobbyGameEntrances.map(door => ({
  id: door.id, name: door.name, type: 'portal', actionLabel: '입장',
  pos: offset(door, 0.82), radius: 2.8,
  aim: { pos: offset(door, 0.16), yaw: door.rotY, halfWidth: 1.36, height: 3.32 },
}));

export const lobbyGameGuideZones = guides.map(({ door, deskPos }) => ({
  id: `guide-${door.id}`, name: door.name, type: 'lobby-game-guide', actionLabel: '튜토리얼',
  roomId: door.id, pos: deskPos, radius: 3.5,
  aim: { pos: deskPos, yaw: door.rotY, halfWidth: 0.48, height: 1.78 },
  assistAim: { pos: deskPos, yaw: door.rotY, halfWidth: 0.95, height: 2.22 },
}));

export const lobbyTutorialDisplays = guides.map(({door, pos}) => ({pos, rotY: door.rotY}));

export const lobbyGameGuideDesks = guides.map(({ door, deskPos: [x, , z] }) => ({
  x, z, staffYaw: door.rotY, color: 0x10291f,
}));

export const lobbyGameGuideModels = guides.map(({ door, pos }) => ({
  file: 'reception/yuna.glb', pos, rotY: door.rotY, targetHeight: 1.67, snapBottomY: 0,
  anim: { type: 'idle' },
}));

import {
  addFloorZoneCarpet,
  addPortalDoor,
  addWallPillar,
  addZoneDivider,
  createZoneSign,
} from '../common/roomHelpers';

export const lobbyRoom = {
  id: 'lobby-room',
  bannerName: 'AUREUM CASINO · MAIN LOBBY',
  size: { width: 26, height: 8.2, depth: 26 },
  theme: {
    floorColor: 0x2a090d,
    wallColor: 0x171316,
    ceilingColor: 0x100d10,
    accentColor: 0xd4af37,
  },
  spawnPos: [0, 1.7, 9.8],
  spawnLookAt: [0, 2.0, -6.0],

  // 각 방에서 로비로 돌아왔을 때 해당 문 앞에 자연스럽게 스폰
  returnSpawns: {
    'vip-lounge-room': { pos: [0, 1.7, -9.8], lookAt: [0, 1.7, 4.0] },
    'baccarat-room': { pos: [-7.2, 1.7, -9.8], lookAt: [0, 1.7, 2.0] },
    'poker-room': { pos: [7.2, 1.7, -9.8], lookAt: [0, 1.7, 2.0] },
    'roulette-room': { pos: [-9.8, 1.7, -4.5], lookAt: [2.0, 1.7, -2.0] },
    'slot-room': { pos: [-9.8, 1.7, 3.8], lookAt: [2.0, 1.7, 2.0] },
    'blackjack-room': { pos: [9.8, 1.7, -1.0], lookAt: [-2.0, 1.7, -1.0] },
  },

  models: [
    // 중앙 환영 라운지 (당구대 + 휴식 소파 + 스태프)
    // 중앙 메인 분수대
    { file: '분수대.glb', pos: [0, 0, -0.5], rotY: 0, targetHeight: 2.6, snapBottomY: 0 },

    // 좌측 하단 당구 존 (우측 하단 소파 존과 대칭)
    { file: '당구대.glb', pos: [-8.0, 0, 8.8], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
    { file: '당구 큐대.glb', pos: [-11.8, 0, 10.6], rotY: Math.PI / 2, targetHeight: 1.55, snapBottomY: 0 },
    { file: '당구 큐대.glb', pos: [-8.0, 0, 12.2], rotY: Math.PI, targetHeight: 1.55, snapBottomY: 0 },
    { file: '벤치의자.glb', pos: [-5.2, 0, 5.8], rotY: Math.PI - 0.35, targetHeight: 0.9, snapBottomY: 0 },
    { file: '벤치의자.glb', pos: [5.2, 0, 5.8], rotY: Math.PI + 0.35, targetHeight: 0.9, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [8.8, 0, 6.2], rotY: -Math.PI / 2 - 0.2, targetHeight: 0.92, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [8.8, 0, 8.6], rotY: -Math.PI / 2 - 0.35, targetHeight: 0.92, snapBottomY: 0 },

    // 로비 환영 컨시어지 스태프
    { file: '노트든 서있는 여직원.glb', pos: [-3.4, 0, 3.2], rotY: 0.5, targetHeight: 1.68, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [3.4, 0, 3.2], rotY: -0.5, targetHeight: 1.75, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [2.8, 0, -8.5], rotY: -0.3, targetHeight: 1.75, snapBottomY: 0 },

    // 편의시설 (우측 앞 자판기 + 쓰레기통)
    { file: '자판기.glb', pos: [11.6, 0, 5.4], rotY: -Math.PI / 2, targetHeight: 1.95, snapBottomY: 0, noCastShadow: true },
    { file: '쓰레기통.glb', pos: [11.5, 0, 7.2], rotY: -Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
    { file: '쓰레기통.glb', pos: [-11.5, 0, 8.8], rotY: Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },

    // 천장 대형 샹들리에 2기
    { file: '천장 샹들리에.glb', pos: [0, 8.2, 3.2], rotY: 0, targetHeight: 3.1, snapTopY: 8.2, noCastShadow: true },
    { file: '천장 샹들리에.glb', pos: [0, 8.2, -5.2], rotY: Math.PI / 4, targetHeight: 3.1, snapTopY: 8.2, noCastShadow: true },
  ],

  interactables: [
    // 6개 전용 방 이동 포탈
    { id: 'vip-lounge-room', type: 'portal', name: 'VIP 라운지', pos: [0, 0, -12.0], radius: 2.8 },
    { id: 'baccarat-room', type: 'portal', name: '바카라 전용실', pos: [-7.2, 0, -12.0], radius: 2.8 },
    { id: 'poker-room', type: 'portal', name: '포커 전용실', pos: [7.2, 0, -12.0], radius: 2.8 },
    { id: 'roulette-room', type: 'portal', name: '룰렛 전용실', pos: [-12.0, 0, -4.5], radius: 2.8 },
    { id: 'slot-room', type: 'portal', name: '슬롯 아케이드', pos: [-12.0, 0, 3.8], radius: 2.8 },
    { id: 'blackjack-room', type: 'portal', name: '블랙잭 전용실', pos: [12.0, 0, -1.0], radius: 2.8 },
  ],

  seats: [
    {
      id: 'lobby-bench-left',
      type: 'seat',
      name: '로비 좌측 대기 벤치',
      pos: [-5.2, 0, 5.8],
      sitPos: [-5.1, 1.15, 5.6],
      lookAt: [0, 1.6, -4.0],
      radius: 2.5,
    },
    {
      id: 'lobby-bench-right',
      type: 'seat',
      name: '로비 우측 대기 벤치',
      pos: [5.2, 0, 5.8],
      sitPos: [5.1, 1.15, 5.6],
      lookAt: [0, 1.6, -4.0],
      radius: 2.5,
    },
    {
      id: 'lobby-sofa-1',
      type: 'seat',
      name: '로비 휴식 소파',
      pos: [8.8, 0, 6.2],
      sitPos: [8.6, 1.15, 6.2],
      lookAt: [0, 1.5, 0],
      radius: 2.4,
    },
  ],

  lights: [
    { type: 'point', color: 0xffddaa, intensity: 95, distance: 32, pos: [0, 5.4, 3.2], castShadow: true },
    { type: 'point', color: 0xffddaa, intensity: 95, distance: 32, pos: [0, 5.4, -5.2] },
    { type: 'point', color: 0xc084fc, intensity: 40, distance: 16, pos: [-10.0, 3.8, 3.8] },
    { type: 'point', color: 0x34d399, intensity: 40, distance: 16, pos: [-10.0, 3.8, -4.5] },
    { type: 'point', color: 0x60a5fa, intensity: 45, distance: 18, pos: [10.0, 3.8, -1.0] },
  ],

  buildInterior(group) {
    // 중앙 레드 카펫 & 당구 라운지 카펫
    addFloorZoneCarpet(group, { x: 0, z: 0, w: 6.4, d: 21.0, color: 0x5c1118 });
    addFloorZoneCarpet(group, { x: 0, z: -0.5, w: 7.4, d: 6.2, color: 0x3b1218, borderColor: 0xf5d78e });
    addZoneDivider(group, -4.0, 2.8, -2.2, 2.8);
    addZoneDivider(group, 2.2, 2.8, 4.0, 2.8);

    // 벽면 장식 기둥
    [-4.0, 4.0].forEach((x) => addWallPillar(group, x, -12.75, 8.2));
    [-0.5, 8.0].forEach((z) => addWallPillar(group, -12.75, z, 8.2));
    [-5.5, 3.5].forEach((z) => addWallPillar(group, 12.75, z, 8.2));
    
    // 정면 상단 웰컴 간판
    const welcomeSign = createZoneSign('AUREUM GRAND CASINO', 'SELECT A ROOM TO PLAY', '#f5d78e', 5.4, 1.3);
    welcomeSign.position.set(0, 6.2, -12.7);
    group.add(welcomeSign);

    // 6개 포탈 문 배치
    addPortalDoor(group, {
      pos: [0, 0, -12.82],
      rotY: 0,
      title: 'VIP LOUNGE',
      subtitle: 'PRIVATE SOFA · BAR',
      accentColor: '#fde047',
      accentHex: 0xfde047,
    });
    addPortalDoor(group, {
      pos: [-7.2, 0, -12.82],
      rotY: 0,
      title: 'BACCARAT ROOM',
      subtitle: 'HIGH ROLLER TABLE',
      accentColor: '#fda4af',
      accentHex: 0xf43f5e,
    });
    addPortalDoor(group, {
      pos: [7.2, 0, -12.82],
      rotY: 0,
      title: 'POKER ROOM',
      subtitle: 'TEXAS HOLDEM VIP',
      accentColor: '#fcd34d',
      accentHex: 0xf59e0b,
    });
    addPortalDoor(group, {
      pos: [-12.82, 0, -4.5],
      rotY: Math.PI / 2,
      title: 'ROULETTE ROOM',
      subtitle: 'EUROPEAN SINGLE ZERO',
      accentColor: '#6ee7b7',
      accentHex: 0x34d399,
    });
    addPortalDoor(group, {
      pos: [-12.82, 0, 3.8],
      rotY: Math.PI / 2,
      title: 'SLOT ARCADE',
      subtitle: 'MEGA JACKPOT ZONE',
      accentColor: '#d8b4fe',
      accentHex: 0xc084fc,
    });
    addPortalDoor(group, {
      pos: [12.82, 0, -1.0],
      rotY: -Math.PI / 2,
      title: 'BLACKJACK ROOM',
      subtitle: '21 CLASSIC TABLES',
      accentColor: '#7dd3fc',
      accentHex: 0x60a5fa,
    });
  },
};
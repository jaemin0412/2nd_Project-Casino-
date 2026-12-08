import { addFloorZoneCarpet, addPortalDoor, createZoneSign } from '../common/roomHelpers';

export const rouletteRoom = {
  id: 'roulette-room',
  bannerName: 'ROULETTE ROOM · 유러피안 룰렛실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x0d241b,
    wallColor: 0x0f1a16,
    ceilingColor: 0x09110e,
    accentColor: 0x34d399,
  },
  spawnPos: [0, 1.7, 5.6],
  spawnLookAt: [0, 1.4, -1.0],

  models: [
    // 중앙 유러피안 룰렛 테이블 + 딜러 + 칩
    { file: '테이블형 룰렛.glb', pos: [0, 0, -1.0], rotY: 0, targetHeight: 0.95, snapBottomY: 0 },
    { file: '칩 모음.glb', pos: [0.35, 0.95, -1.0], rotY: 0.5, targetHeight: 0.13, snapBottomY: 0.95, noCastShadow: true },
    { file: '딜러누나.glb', pos: [0, 0, -2.75], rotY: 0, targetHeight: 1.7, snapBottomY: 0, noCastShadow: true },
    { file: '게임의자.glb', pos: [-1.4, 0, 0.7], rotY: Math.PI - 0.25, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [0, 0, 0.9], rotY: Math.PI, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [1.4, 0, 0.7], rotY: Math.PI + 0.25, targetHeight: 0.88, snapBottomY: 0 },

    // 대기 벤치 · 스태프 · 샹들리에
    { file: '벤치의자.glb', pos: [-5.8, 0, -1.0], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
    { file: '벤치의자.glb', pos: [5.8, 0, -1.0], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
    { file: '노트든 서있는 여직원.glb', pos: [4.8, 0, 3.2], rotY: -0.9, targetHeight: 1.68, snapBottomY: 0 },
    { file: '쓰레기통.glb', pos: [-6.8, 0, 6.2], rotY: Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
    { file: '천장 샹들리에.glb', pos: [0, 6.5, -1.0], rotY: 0, targetHeight: 2.3, snapTopY: 6.5, noCastShadow: true },
  ],

  interactables: [
    { id: 'roulette', name: '유러피안 룰렛 테이블', pos: [0, 0, -1.0], radius: 3.8 },
    { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 7.2], radius: 2.6 },
  ],

  seats: [
    {
      id: 'roulette-bench-left',
      type: 'seat',
      name: '룰렛 관람 벤치 (좌)',
      pos: [-5.8, 0, -1.0],
      sitPos: [-5.6, 1.15, -1.0],
      lookAt: [0, 1.4, -1.0],
      radius: 2.4,
    },
    {
      id: 'roulette-bench-right',
      type: 'seat',
      name: '룰렛 관람 벤치 (우)',
      pos: [5.8, 0, -1.0],
      sitPos: [5.6, 1.15, -1.0],
      lookAt: [0, 1.4, -1.0],
      radius: 2.4,
    },
  ],

  lights: [
    { type: 'point', color: 0xa7f3d0, intensity: 75, distance: 22, pos: [0, 4.7, -1.0], castShadow: true },
    { type: 'point', color: 0xffddaa, intensity: 40, distance: 16, pos: [0, 4.3, 4.0] },
  ],

  buildInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -1.0, w: 8.6, d: 7.2, color: 0x0f3b2c, borderColor: 0x34d399 });
    const sign = createZoneSign('ROULETTE ROOM', 'EUROPEAN SINGLE ZERO', '#6ee7b7', 4.4, 1.15);
    sign.position.set(0, 3.9, -7.75);
    group.add(sign);

    addPortalDoor(group, {
      pos: [0, 0, 7.82],
      rotY: Math.PI,
      title: 'EXIT TO LOBBY',
      subtitle: '메인 로비로 이동',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    });
  },
};
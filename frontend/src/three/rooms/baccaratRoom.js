import { addFloorZoneCarpet, addPortalDoor, createZoneSign } from '../common/roomHelpers';

export const baccaratRoom = {
  id: 'baccarat-room',
  bannerName: 'BACCARAT ROOM · 바카라 전용실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x1d0f18,
    wallColor: 0x151017,
    ceilingColor: 0x0d090f,
    accentColor: 0xf43f5e,
  },
  spawnPos: [0, 1.7, 5.6],
  spawnLookAt: [0, 1.4, -1.2],

  models: [
    // 중앙 VIP 바카라 테이블 + 딜러 + 칩
    { file: '바카라테이블.glb', pos: [0, 0, -1.0], rotY: Math.PI / 2, targetHeight: 0.88, snapBottomY: 0, noCastShadow: true },
    { file: '칩 모음.glb', pos: [0, 0.88, -1.0], rotY: 0.7, targetHeight: 0.13, snapBottomY: 0.88, noCastShadow: true },
    { file: '딜러누나.glb', pos: [0, 0.87, -1.85], rotY: 0, targetHeight: 0.72, snapBottomY: 0.87, noCastShadow: true },
    { file: '게임의자.glb', pos: [-1.8, 0, 0.6], rotY: Math.PI - 0.35, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [-0.6, 0, 0.85], rotY: Math.PI - 0.1, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [0.6, 0, 0.85], rotY: Math.PI + 0.1, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [1.8, 0, 0.6], rotY: Math.PI + 0.35, targetHeight: 0.88, snapBottomY: 0 },

    // 사이드 소파 · 스태프 · 샹들리에
    { file: '벤치의자.glb', pos: [5.8, 0, -1.0], rotY: -Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [-5.5, 0, -2.2], rotY: 1.1, targetHeight: 1.75, snapBottomY: 0 },
    { file: '쓰레기통.glb', pos: [-6.8, 0, 6.2], rotY: Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
    { file: '천장 샹들리에.glb', pos: [0, 6.5, -1.0], rotY: Math.PI / 6, targetHeight: 2.35, snapTopY: 6.5, noCastShadow: true },
  ],

  interactables: [
    { id: 'baccarat', name: '바카라 메인 테이블', pos: [0, 0, -1.0], radius: 3.9 },
    { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 7.2], radius: 2.6 },
  ],

  seats: [
    {
      id: 'baccarat-bench',
      type: 'seat',
      name: '바카라 대기 벤치',
      pos: [5.8, 0, -1.0],
      sitPos: [5.6, 1.15, -1.0],
      lookAt: [0, 1.4, -1.0],
      radius: 2.4,
    },
  ],

  lights: [
    { type: 'point', color: 0xffd1b3, intensity: 80, distance: 22, pos: [0, 4.6, -1.0], castShadow: true },
    { type: 'point', color: 0xfb7185, intensity: 38, distance: 16, pos: [0, 4.2, 4.0] },
  ],

  buildInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -1.0, w: 9.0, d: 7.4, color: 0x3f1224, borderColor: 0xfda4af });
    const sign = createZoneSign('BACCARAT SALON', 'PLAYER · BANKER · TIE', '#fda4af', 4.4, 1.15);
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
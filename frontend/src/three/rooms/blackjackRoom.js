import { addFloorZoneCarpet, addPortalDoor, createZoneSign } from '../common/roomHelpers';

export const blackjackRoom = {
  id: 'blackjack-room',
  bannerName: 'BLACKJACK ROOM · 블랙잭 전용실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x101829,
    wallColor: 0x111521,
    ceilingColor: 0x0b0e17,
    accentColor: 0x60a5fa,
  },
  spawnPos: [0, 1.7, 5.6],
  spawnLookAt: [0, 1.5, -2.0],

  models: [
    // 좌측 블랙잭 테이블 A
    { file: '블랙잭 테이블.glb', pos: [-3.3, 0, -1.4], rotY: 0.15, targetHeight: 0.92, snapBottomY: 0 },
    { file: '칩 모음.glb', pos: [-3.3, 0.92, -1.4], rotY: 1.4, targetHeight: 0.13, snapBottomY: 0.92, noCastShadow: true },
    { file: '딜러누나.glb', pos: [-3.4, 0.91, -2.05], rotY: 0.15, targetHeight: 0.72, snapBottomY: 0.91, noCastShadow: true },
    { file: '게임의자.glb', pos: [-4.4, 0, 0.1], rotY: Math.PI + 0.35, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [-3.1, 0, 0.3], rotY: Math.PI + 0.15, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [-1.8, 0, 0.0], rotY: Math.PI - 0.1, targetHeight: 0.88, snapBottomY: 0 },

    // 우측 블랙잭 테이블 B
    { file: '블랙잭 테이블.glb', pos: [3.3, 0, -1.4], rotY: -0.15, targetHeight: 0.92, snapBottomY: 0 },
    { file: '칩 모음.glb', pos: [3.3, 0.92, -1.4], rotY: 2.1, targetHeight: 0.13, snapBottomY: 0.92, noCastShadow: true },
    { file: '딜러누나앉아있음.glb', pos: [3.5, 0, -2.85], rotY: -0.15, targetHeight: 1.35, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [1.8, 0, 0.0], rotY: Math.PI + 0.1, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [3.1, 0, 0.3], rotY: Math.PI - 0.15, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [4.4, 0, 0.1], rotY: Math.PI - 0.35, targetHeight: 0.88, snapBottomY: 0 },

    // 대기석 · 스태프 · 샹들리에
    { file: '벤치의자.glb', pos: [-5.8, 0, 4.6], rotY: Math.PI / 2, targetHeight: 0.9, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [5.6, 0, 3.2], rotY: -0.9, targetHeight: 1.75, snapBottomY: 0 },
    { file: '쓰레기통.glb', pos: [6.8, 0, 6.2], rotY: -Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
    { file: '천장 샹들리에.glb', pos: [0, 6.5, -1.0], rotY: 0, targetHeight: 2.3, snapTopY: 6.5, noCastShadow: true },
  ],

  interactables: [
    { id: 'blackjack', name: '블랙잭 테이블 A', pos: [-3.3, 0, -1.4], radius: 3.3 },
    { id: 'blackjack', name: '블랙잭 테이블 B', pos: [3.3, 0, -1.4], radius: 3.3 },
    { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 7.2], radius: 2.6 },
  ],

  seats: [
    {
      id: 'bj-bench',
      type: 'seat',
      name: '블랙잭 대기 벤치',
      pos: [-5.8, 0, 4.6],
      sitPos: [-5.6, 1.15, 4.6],
      lookAt: [0, 1.5, -1.4],
      radius: 2.4,
    },
  ],

  lights: [
    { type: 'point', color: 0x93c5fd, intensity: 75, distance: 22, pos: [0, 4.8, -1.0], castShadow: true },
    { type: 'point', color: 0xffddaa, intensity: 45, distance: 18, pos: [0, 4.5, 4.2] },
  ],

  buildInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -1.4, w: 12.2, d: 6.8, color: 0x132c4f, borderColor: 0x60a5fa });
    const sign = createZoneSign('BLACKJACK ROOM', '21 CLASSIC · VIP TABLES', '#7dd3fc', 4.4, 1.15);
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
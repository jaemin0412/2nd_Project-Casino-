import { addFloorZoneCarpet, addPortalDoor, createZoneSign } from '../common/roomHelpers';

export const pokerRoom = {
  id: 'poker-room',
  bannerName: 'POKER ROOM · 하이롤러 포커실',
  size: { width: 16, height: 6.5, depth: 16 },
  theme: {
    floorColor: 0x260c11,
    wallColor: 0x191014,
    ceilingColor: 0x100a0d,
    accentColor: 0xf59e0b,
  },
  spawnPos: [0, 1.7, 5.6],
  spawnLookAt: [0, 1.4, -1.0],

  models: [
    // 중앙 메인 포커 테이블 + 딜러 + 6석
    { file: '포커테이블.glb', pos: [0, 0, -0.8], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
    { file: '칩 모음.glb', pos: [0.85, 0.85, -0.55], rotY: 1.2, targetHeight: 0.11, snapBottomY: 0.85, noCastShadow: true },
    { file: '딜러누나.glb', pos: [0, 0.84, -1.55], rotY: 0, targetHeight: 0.72, snapBottomY: 0.84, noCastShadow: true },    
    { file: '게임의자.glb', pos: [-2.05, 0, -0.8], rotY: Math.PI / 2, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [2.05, 0, -0.8], rotY: -Math.PI / 2, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [-1.15, 0, 0.65], rotY: Math.PI - 0.3, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [0, 0, 0.85], rotY: Math.PI, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [1.15, 0, 0.65], rotY: Math.PI + 0.3, targetHeight: 0.88, snapBottomY: 0 },

    // 좌·우 관람 소파 & 스태프
    { file: '1인용 소파.glb', pos: [-5.8, 0, -2.5], rotY: Math.PI / 2 - 0.2, targetHeight: 0.92, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [5.8, 0, -2.5], rotY: -Math.PI / 2 + 0.2, targetHeight: 0.92, snapBottomY: 0 },
    { file: '노트든 서있는 여직원.glb', pos: [-5.2, 0, 3.0], rotY: 0.8, targetHeight: 1.68, snapBottomY: 0 },
    { file: '쓰레기통.glb', pos: [6.8, 0, 6.2], rotY: -Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
    { file: '천장 샹들리에.glb', pos: [0, 6.5, -0.8], rotY: 0, targetHeight: 2.35, snapTopY: 6.5, noCastShadow: true },
  ],

  interactables: [
    { id: 'poker', name: '하이롤러 포커 테이블', pos: [0, 0, -0.8], radius: 3.8 },
    { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 7.2], radius: 2.6 },
  ],

  seats: [
    {
      id: 'poker-sofa-left',
      type: 'seat',
      name: '포커 관람 소파 (좌)',
      pos: [-5.8, 0, -2.5],
      sitPos: [-5.6, 1.15, -2.5],
      lookAt: [0, 1.4, -0.8],
      radius: 2.4,
    },
    {
      id: 'poker-sofa-right',
      type: 'seat',
      name: '포커 관람 소파 (우)',
      pos: [5.8, 0, -2.5],
      sitPos: [5.6, 1.15, -2.5],
      lookAt: [0, 1.4, -0.8],
      radius: 2.4,
    },
  ],

  lights: [
    { type: 'point', color: 0xffd58a, intensity: 80, distance: 22, pos: [0, 4.6, -0.8], castShadow: true },
    { type: 'point', color: 0xf59e0b, intensity: 40, distance: 16, pos: [0, 4.2, 4.2] },
  ],

  buildInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -0.8, w: 8.6, d: 7.4, color: 0x4c141d, borderColor: 0xf59e0b });
    const sign = createZoneSign('HIGH ROLLER POKER', 'TEXAS HOLDEM · PRIVATE TABLE', '#fcd34d', 4.4, 1.15);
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
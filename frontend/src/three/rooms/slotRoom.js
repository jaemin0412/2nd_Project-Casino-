import { addFloorZoneCarpet, addPortalDoor, createZoneSign } from '../common/roomHelpers';

export const slotRoom = {
  id: 'slot-room',
  bannerName: 'SLOT ARCADE · 슬롯 아케이드',
  size: { width: 16, height: 6.5, depth: 18 },
  theme: {
    floorColor: 0x1b0f2a,
    wallColor: 0x140d1f,
    ceilingColor: 0x0c0814,
    accentColor: 0xc084fc,
  },
  spawnPos: [0, 1.7, 6.4],
  spawnLookAt: [0, 1.5, -3.0],

  models: [
    // 좌측 슬롯 머신 2기 + 의자
    { file: '슬롯 머신.glb', pos: [-6.0, 0, -2.6], rotY: Math.PI / 2, targetHeight: 2.0, snapBottomY: 0 },
    { file: '슬롯 머신.glb', pos: [-6.0, 0, 1.6], rotY: Math.PI / 2, targetHeight: 2.0, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [-4.2, 0, -2.6], rotY: -Math.PI / 2, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [-4.2, 0, 1.6], rotY: -Math.PI / 2, targetHeight: 0.88, snapBottomY: 0 },

    // 우측 슬롯 머신 2기 + 의자
    { file: '슬롯 머신.glb', pos: [6.0, 0, -2.6], rotY: -Math.PI / 2, targetHeight: 2.0, snapBottomY: 0 },
    { file: '슬롯 머신.glb', pos: [6.0, 0, 1.6], rotY: -Math.PI / 2, targetHeight: 2.0, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [4.2, 0, -2.6], rotY: Math.PI / 2, targetHeight: 0.88, snapBottomY: 0 },
    { file: '게임의자.glb', pos: [4.2, 0, 1.6], rotY: Math.PI / 2, targetHeight: 0.88, snapBottomY: 0 },

    // 안쪽 휴식 & 음료 존
    { file: '자판기.glb', pos: [-3.5, 0, -7.8], rotY: 0, targetHeight: 1.95, snapBottomY: 0, noCastShadow: true },
    { file: '벤치의자.glb', pos: [1.5, 0, -7.4], rotY: 0, targetHeight: 0.9, snapBottomY: 0 },
    { file: '쓰레기통.glb', pos: [-5.2, 0, -7.8], rotY: 0, targetHeight: 0.82, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [4.8, 0, -6.4], rotY: -0.7, targetHeight: 1.75, snapBottomY: 0 },

    // 샹들리에 2기
    { file: '천장 샹들리에.glb', pos: [0, 6.5, -2.4], rotY: 0, targetHeight: 2.2, snapTopY: 6.5, noCastShadow: true },
    { file: '천장 샹들리에.glb', pos: [0, 6.5, 2.8], rotY: Math.PI / 4, targetHeight: 2.2, snapTopY: 6.5, noCastShadow: true },
  ],

  interactables: [
    { id: 'slot-left-1', name: '슬롯머신 #1', pos: [-6.0, 0, -2.6], radius: 3.1 },
    { id: 'slot-left-2', name: '슬롯머신 #2', pos: [-6.0, 0, 1.6], radius: 3.1 },
    { id: 'slot-right-1', name: '슬롯머신 #3', pos: [6.0, 0, -2.6], radius: 3.1 },
    { id: 'slot-right-2', name: '슬롯머신 #4', pos: [6.0, 0, 1.6], radius: 3.1 },
    { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 8.2], radius: 2.6 },
  ],

  seats: [
    {
      id: 'slot-bench',
      type: 'seat',
      name: '슬롯존 휴식 벤치',
      pos: [1.5, 0, -7.4],
      sitPos: [1.5, 1.15, -7.2],
      lookAt: [0, 1.5, 2.0],
      radius: 2.5,
    },
  ],

  lights: [
    { type: 'point', color: 0xd8b4fe, intensity: 75, distance: 22, pos: [0, 4.7, -2.0], castShadow: true },
    { type: 'point', color: 0xa855f7, intensity: 60, distance: 20, pos: [0, 4.7, 3.0] },
  ],

  buildInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -0.5, w: 5.4, d: 13.0, color: 0x32174d, borderColor: 0xc084fc });
    const sign = createZoneSign('MEGA SLOT ARCADE', '777 JACKPOT MACHINES', '#d8b4fe', 4.6, 1.15);
    sign.position.set(0, 4.0, -8.75);
    group.add(sign);

    addPortalDoor(group, {
      pos: [0, 0, 8.82],
      rotY: Math.PI,
      title: 'EXIT TO LOBBY',
      subtitle: '메인 로비로 이동',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    });
  },
};
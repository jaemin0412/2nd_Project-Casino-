import {
  addFloorZoneCarpet,
  addPortalDoor,
  addZoneDivider,
  createZoneSign,
} from '../common/roomHelpers';

export const vipLoungeRoom = {
  id: 'vip-lounge-room',
  bannerName: 'VIP LOUNGE · 프라이빗 VIP 라운지',
  size: { width: 20, height: 7.0, depth: 18 },
  theme: {
    floorColor: 0x1e1b24,
    wallColor: 0x161219,
    ceilingColor: 0x0e0b10,
    accentColor: 0xfde047,
  },
  spawnPos: [0, 1.7, 6.4],
  spawnLookAt: [0, 1.5, -2.0],

  models: [
    // 중앙 체스터필드 소파 세트
    { file: '소파, 2의자 세트.glb', pos: [0, 0, -2.0], rotY: 0, targetHeight: 0.88, snapBottomY: 0, noCastShadow: true },

    // 좌측 흔들의자 라운지
    { file: '동그란 흔들의자.glb', pos: [-6.8, 0, -4.5], rotY: 0.5, targetHeight: 1.9, snapBottomY: 0 },
    { file: '동그란 흔들의자.glb', pos: [-6.8, 0, 1.5], rotY: 1.0, targetHeight: 1.9, snapBottomY: 0 },

    // 우측 프라이빗 당구 & 리프레시먼트 존
    { file: '당구대.glb', pos: [6.4, 0, -3.2], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
    { file: '당구 큐대.glb', pos: [9.1, 0, -3.2], rotY: -Math.PI / 2, targetHeight: 1.55, snapBottomY: 0 },
    { file: '당구 큐대.glb', pos: [-9.1, 0, -1.5], rotY: Math.PI / 2, targetHeight: 1.55, snapBottomY: 0 },
    { file: '자판기.glb', pos: [8.8, 0, 2.8], rotY: -Math.PI / 2, targetHeight: 1.95, snapBottomY: 0, noCastShadow: true },
    { file: '쓰레기통.glb', pos: [8.6, 0, 4.6], rotY: -Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },

    // 뒷벽 1인용 가죽 소파 2석
    { file: '1인용 소파.glb', pos: [-3.4, 0, -7.2], rotY: 0.2, targetHeight: 0.92, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [3.4, 0, -7.2], rotY: -0.2, targetHeight: 0.92, snapBottomY: 0 },

    // 전담 컨시어지 스태프
    { file: '서있는 남자 웨이터.glb', pos: [3.2, 0, 1.8], rotY: -0.6, targetHeight: 1.75, snapBottomY: 0 },
    { file: '노트든 서있는 여직원.glb', pos: [-3.2, 0, 1.8], rotY: 0.6, targetHeight: 1.68, snapBottomY: 0 },

    // 천장 샹들리에 2기
    { file: '천장 샹들리에.glb', pos: [0, 7.0, -2.0], rotY: 0, targetHeight: 2.5, snapTopY: 7.0, noCastShadow: true },
    { file: '천장 샹들리에.glb', pos: [6.4, 7.0, -3.2], rotY: Math.PI / 4, targetHeight: 2.2, snapTopY: 7.0, noCastShadow: true },

    // 뒷벽 중앙 와인바 캐비넷 (추후 앞쪽 z: -6.0 부근에 바 카운터 배치 가능)
    {file: '와인바캐비넷.glb',
      pos: [0, 0, -8.5],
      rotY: 0,
      targetHeight: 2.6,
      snapBottomY: 0,
      noCastShadow: true,},
  ],

  interactables: [
    { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 8.2], radius: 2.6 },
  ],

  seats: [
    {
      id: 'vip-sofa-center',
      type: 'seat',
      name: 'VIP 체스터필드 소파',
      pos: [0, 0, -3.0],
      sitPos: [0, 1.15, -2.85],
      lookAt: [0, 1.4, 4.0],
      radius: 2.8,
    },
    {
      id: 'vip-armchair-left',
      type: 'seat',
      name: 'VIP 왼쪽 암체어',
      pos: [-2.0, 0, -1.6],
      sitPos: [-1.9, 1.15, -1.6],
      lookAt: [2.0, 1.4, -1.6],
      radius: 2.2,
    },
    {
      id: 'vip-armchair-right',
      type: 'seat',
      name: 'VIP 오른쪽 암체어',
      pos: [2.0, 0, -1.6],
      sitPos: [1.9, 1.15, -1.6],
      lookAt: [-2.0, 1.4, -1.6],
      radius: 2.2,
    },
    {
      id: 'vip-swing-1',
      type: 'seat',
      name: 'VIP 흔들의자 #1',
      pos: [-6.8, 0, -4.5],
      sitPos: [-6.7, 1.2, -4.5],
      lookAt: [0, 1.4, -2.0],
      radius: 2.4,
    },
    {
      id: 'vip-swing-2',
      type: 'seat',
      name: 'VIP 흔들의자 #2',
      pos: [-6.8, 0, 1.5],
      sitPos: [-6.7, 1.2, 1.5],
      lookAt: [0, 1.4, -1.0],
      radius: 2.4,
    },
    {
      id: 'vip-back-left',
      type: 'seat',
      name: 'VIP 1인 가죽 소파 (좌)',
      pos: [-3.4, 0, -7.2],
      sitPos: [-3.4, 1.15, -7.0],
      lookAt: [0, 1.4, 0],
      radius: 2.3,
    },
    {
      id: 'vip-back-right',
      type: 'seat',
      name: 'VIP 1인 가죽 소파 (우)',
      pos: [3.4, 0, -7.2],
      sitPos: [3.4, 1.15, -7.0],
      lookAt: [0, 1.4, 0],
      radius: 2.3,
    },
  ],

  lights: [
    { type: 'point', color: 0xffd58a, intensity: 85, distance: 26, pos: [0, 5.0, -2.0], castShadow: true },
    { type: 'point', color: 0xfbbf24, intensity: 55, distance: 20, pos: [6.4, 4.8, -3.2] },
    { type: 'point', color: 0xffe4b5, intensity: 45, distance: 18, pos: [-6.5, 4.5, -1.5] },
  ],

  buildInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -2.0, w: 8.0, d: 6.4, color: 0x33202a, borderColor: 0xfde047 });
    addFloorZoneCarpet(group, { x: 6.4, z: -3.2, w: 4.8, d: 5.8, color: 0x261d17, borderColor: 0xd4af37 });
    addZoneDivider(group, -4.3, 1.6, -2.5, 1.6);
    addZoneDivider(group, 2.5, 1.6, 4.3, 1.6);

    const sign = createZoneSign('AUREUM VIP LOUNGE', 'PRIVATE CONCIERGE & RELAX', '#fde047', 4.8, 1.2);
    sign.position.set(0, 4.3, -8.75);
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
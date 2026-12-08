import {
  addFloorZoneCarpet,
  addPortalDoor,
  addWallPillar,
  addZoneDivider,
  createZoneSign,
} from '../common/roomHelpers';

export const entranceRoom = {
  id: 'entrance-room',
  bannerName: 'AUREUM GRAND CASINO · ENTRANCE',
  size: { width: 10, height: 6.5, depth: 22 },
  theme: {
    floorColor: 0x161114,
    wallColor: 0x120e11,
    ceilingColor: 0x0a080a,
    accentColor: 0xd4af37,
  },
  spawnPos: [0, 1.7, 8.8],
  spawnLookAt: [0, 2.0, -10.0],

  // 로비에서 다시 입구 통로로 나왔을 때 문 앞 스폰
  returnSpawns: {
    'lobby-room': { pos: [0, 1.7, -8.2], lookAt: [0, 1.7, 6.0] },
  },

  models: [
    // 입구 양옆 환영 컨시어지 스태프
    { file: '노트든 서있는 여직원.glb', pos: [-2.6, 0, -5.2], rotY: 0.4, targetHeight: 1.68, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [2.6, 0, -5.2], rotY: -0.4, targetHeight: 1.75, snapBottomY: 0 },

    // 통로 천장 샹들리에 2기
    { file: '천장 샹들리에.glb', pos: [0, 6.5, 3.0], rotY: 0, targetHeight: 2.3, snapTopY: 6.5, noCastShadow: true },
    { file: '천장 샹들리에.glb', pos: [0, 6.5, -4.5], rotY: Math.PI / 4, targetHeight: 2.3, snapTopY: 6.5, noCastShadow: true },

    // 메인 로비 입장 문 양옆 VIP 가드
    { file: '입구 가드.glb', pos: [-3.1, 0, -9.2], rotY: 0.25, targetHeight: 1.85, snapBottomY: 0, noCastShadow: true },
    { file: '입구 가드.glb', pos: [3.1, 0, -9.2], rotY: -0.25, targetHeight: 1.85, snapBottomY: 0, noCastShadow: true },
  ],

  interactables: [
    { id: 'lobby-room', type: 'portal', name: '메인 로비 입장', pos: [0, 0, -10.0], radius: 2.8 },
  ],

  seats: [],

  lights: [
    { type: 'point', color: 0xffddaa, intensity: 70, distance: 20, pos: [0, 4.6, 4.0], castShadow: true },
    { type: 'point', color: 0xffd58a, intensity: 75, distance: 20, pos: [0, 4.6, -4.5] },
    { type: 'point', color: 0xfde047, intensity: 45, distance: 14, pos: [0, 3.8, -9.2] },
  ],

  buildInterior(group) {
    // 입구부터 로비 문까지 이어지는 롱 레드카펫
    addFloorZoneCarpet(group, { x: 0, z: 0, w: 4.2, d: 20.4, color: 0x6b111b, borderColor: 0xd4af37 });

    // 양옆 레드카펫 벨벳 차단봉
    addZoneDivider(group, -2.4, 5.5, -2.4, -2.5);
    addZoneDivider(group, 2.4, 5.5, 2.4, -2.5);

    // 양쪽 벽면 장식 기둥
    [-6.0, 0, 6.0].forEach((z) => {
      addWallPillar(group, -4.75, z, 6.5);
      addWallPillar(group, 4.75, z, 6.5);
    });

    // 정면 상단 웰컴 간판
    const sign = createZoneSign('WELCOME TO AUREUM', 'ROYAL GRAND CASINO', '#f5d78e', 5.2, 1.25);
    sign.position.set(0, 4.8, -10.72);
    group.add(sign);

    // 메인 로비로 들어가는 대형 포탈 문
    addPortalDoor(group, {
      pos: [0, 0, -10.82],
      rotY: 0,
      title: 'MAIN LOBBY',
      subtitle: '카지노 메인 로비 입장',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    });
  },
};
import * as THREE from 'three';
import {
  addFloorZoneCarpet,
  addPortalDoor,
  addZoneDivider,
  createZoneSign,
} from '../common/roomHelpers';

export const vipLoungeRoom = {
  id: 'vip-lounge-room',
  bannerName: 'VIP LOUNGE · 프라이빗 VIP 라운지',
  size: { width: 24, height: 7.5, depth: 22 },
  theme: {
    floorColor: 0x1e1b24,
    wallColor: 0x161219,
    ceilingColor: 0x0e0b10,
    accentColor: 0xfde047,
  },
  spawnPos: [0, 1.7, 8.2],
  spawnLookAt: [0, 1.6, -2.0],

  models: [
    // 1. 중앙 대형 라운지 소파 (기존 소파 세트 대체, 폭 약 3.8m)
    {
      file: '라운지소파.glb',
      pos: [0.6, 0, -1.2],
      rotY: -Math.PI / 2, // 좌측 공연장을 바라보는 방향 (반대면 Math.PI / 2로 조정)
      targetHeight: 0.95,
      snapBottomY: 0,
      noCastShadow: true,
    },

    // 2. 좌측 벽 작은 공연장 존
    {
      file: '공연장.glb',
      pos: [-8.6, 0, -1.2],
      rotY: Math.PI / 2, // 중앙 소파를 바라보는 방향
      targetHeight: 3.6,
      snapBottomY: 0,
      noCastShadow: true,
    },

    // 3. 뒷벽 중앙 와인바 캐비넷 (앞쪽 바 카운터·스툴 유지)
    {
      file: '와인바캐비넷.glb',
      pos: [0, 0, -10.4],
      rotY: 0,
      targetHeight: 2.6,
      snapBottomY: 0,
      noCastShadow: true,
    },

    // 4. 우측 프라이빗 당구 & 리프레시먼트 존
    { file: '당구대.glb', pos: [7.8, 0, -2.8], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
    { file: '당구 큐대.glb', pos: [11.0, 0, -2.8], rotY: -Math.PI / 2, targetHeight: 1.55, snapBottomY: 0 },
    { file: '자판기.glb', pos: [10.6, 0, 3.6], rotY: -Math.PI / 2, targetHeight: 1.95, snapBottomY: 0, noCastShadow: true },
    { file: '쓰레기통.glb', pos: [10.4, 0, 5.4], rotY: -Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },

    // 5. 뒷벽 양옆 1인용 소파 & 흔들의자
    { file: '1인용 소파.glb', pos: [-6.0, 0, -8.8], rotY: 0.4, targetHeight: 0.92, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [6.0, 0, -8.8], rotY: -0.4, targetHeight: 0.92, snapBottomY: 0 },
    { file: '동그란 흔들의자.glb', pos: [-8.4, 0, 5.2], rotY: 0.8, targetHeight: 1.9, snapBottomY: 0 },

    // 6. 전담 컨시어지 스태프
    { file: '서있는 남자 웨이터.glb', pos: [3.8, 0, 2.8], rotY: -0.6, targetHeight: 1.75, snapBottomY: 0 },
    { file: '노트든 서있는 여직원.glb', pos: [-3.8, 0, 2.8], rotY: 0.6, targetHeight: 1.68, snapBottomY: 0 },

    // 7. 천장 샹들리에 2기
    { file: '천장 샹들리에.glb', pos: [0.6, 7.5, -1.2], rotY: 0, targetHeight: 2.6, snapTopY: 7.5, noCastShadow: true },
    { file: '천장 샹들리에.glb', pos: [7.8, 7.5, -2.8], rotY: Math.PI / 4, targetHeight: 2.3, snapTopY: 7.5, noCastShadow: true },
  ],

  interactables: [
    { id: 'lobby-room', type: 'portal', name: '메인 로비로 나가기', pos: [0, 0, 8.2], radius: 2.6 },
    { id: 'vip-billiards', type: 'billiards', name: 'VIP 당구대 치기', pos: [6.4, 0, -3.2], radius: 3.2 },
    { id: 'vip-vending', type: 'vending', name: 'VIP 음료 자판기 이용', pos: [8.8, 0, 2.8], radius: 2.4 },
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
      pos: [-5.4, 0, -7.2],
      sitPos: [-5.4, 1.15, -7.0],
      lookAt: [0, 1.4, 0],
      radius: 2.3,
    },
    {
      id: 'vip-back-right',
      type: 'seat',
      name: 'VIP 1인 가죽 소파 (우)',
      pos: [5.4, 0, -7.2],
      sitPos: [5.4, 1.15, -7.0],
      lookAt: [0, 1.4, 0],
      radius: 2.3,
    },
    {
      id: 'vip-bar-stool-1',
      type: 'seat',
      name: 'VIP 와인바 좌석 #1',
      pos: [-1.6, 0, -5.0],
      sitPos: [-1.6, 1.35, -5.0],
      lookAt: [0, 1.5, -8.5],
      radius: 2.0,
    },
    {
      id: 'vip-bar-stool-2',
      type: 'seat',
      name: 'VIP 와인바 좌석 #2',
      pos: [0, 0, -5.0],
      sitPos: [0, 1.35, -5.0],
      lookAt: [0, 1.5, -8.5],
      radius: 2.0,
    },
    {
      id: 'vip-bar-stool-3',
      type: 'seat',
      name: 'VIP 와인바 좌석 #3',
      pos: [1.6, 0, -5.0],
      sitPos: [1.6, 1.35, -5.0],
      lookAt: [0, 1.5, -8.5],
      radius: 2.0,
    },
  ],

  lights: [
    { type: 'point', color: 0xffd58a, intensity: 85, distance: 26, pos: [0, 5.0, -2.0], castShadow: true },
    { type: 'point', color: 0xfbbf24, intensity: 55, distance: 20, pos: [6.4, 4.8, -3.2] },
    { type: 'point', color: 0xffe4b5, intensity: 45, distance: 18, pos: [-6.5, 4.5, -1.5] },
    { type: 'point', color: 0xffc870, intensity: 40, distance: 12, pos: [0, 3.4, -7.2] },
  ],

  buildInterior(group) {
    addFloorZoneCarpet(group, { x: 0, z: -2.0, w: 8.0, d: 6.4, color: 0x33202a, borderColor: 0xfde047 });
    addFloorZoneCarpet(group, { x: 6.4, z: -3.2, w: 4.8, d: 5.8, color: 0x261d17, borderColor: 0xd4af37 });
    addZoneDivider(group, -4.3, 1.6, -2.5, 1.6);
    addZoneDivider(group, 2.5, 1.6, 4.3, 1.6);

    // === VIP 와인바 카운터 & 바 스툴 ===
    const barGroup = new THREE.Group();

    const counterBody = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.02, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1a1418, roughness: 0.55, metalness: 0.2 })
    );
    counterBody.position.set(0, 0.51, -6.0);
    counterBody.castShadow = true;
    counterBody.receiveShadow = true;
    barGroup.add(counterBody);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.9, 0.08, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.2, metalness: 0.4 })
    );
    counterTop.position.set(0, 1.06, -6.0);
    barGroup.add(counterTop);

    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(5.62, 0.04, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    ledStrip.position.set(0, 0.96, -5.62);
    barGroup.add(ledStrip);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x4a1525, roughness: 0.8 });
    [-1.6, 0, 1.6].forEach((x) => {
      const stool = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 16), goldMat);
      base.position.y = 0.025;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 12), goldMat);
      stem.position.y = 0.38;
      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.1, 16), velvetMat);
      cushion.position.y = 0.76;
      stool.add(base, stem, cushion);
      stool.position.set(x, 0, -5.0);
      barGroup.add(stool);
    });

    group.add(barGroup);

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
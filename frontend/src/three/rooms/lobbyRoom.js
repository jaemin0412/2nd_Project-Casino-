import * as THREE from 'three';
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

  // 각 방에서 로비로 돌아왔을 때 해당 문/계단 앞에 자연스럽게 스폰
  returnSpawns: {
    'entrance-room': { pos: [0, 1.7, 9.8], lookAt: [0, 2.0, -6.0] },
    'vip-lounge-room': { pos: [10.4, 1.7, 1.8], lookAt: [0, 1.7, -1.0] },
    'baccarat-room': { pos: [-7.2, 1.7, -9.8], lookAt: [0, 1.7, 2.0] },
    'roulette-room': { pos: [0, 1.7, -9.8], lookAt: [0, 1.7, 4.0] },
    'poker-room': { pos: [7.2, 1.7, -9.8], lookAt: [0, 1.7, 2.0] },
    'slot-room': { pos: [-9.8, 1.7, -1.0], lookAt: [2.0, 1.7, -1.0] },
    'blackjack-room': { pos: [9.8, 1.7, -1.0], lookAt: [-2.0, 1.7, -1.0] },
  },

  // 계단을 걸어 올라가면 점진적으로 암전 후 2층 VIP 라운지로 자동 이동
  stairPortals: [
    {
      targetRoomId: 'vip-lounge-room',
      minX: 8.6,
      maxX: 12.4,
      startZ: 4.8,   // 이 지점부터 화면이 서서히 어두워짐 (opacity 0 -> 1)
      triggerZ: 9.8, // 이 지점을 넘으면 VIP 라운지로 자동 이동
      minY: 0.35,    // 바닥이 아닌 계단 위에 올라섰을 때만 발동
    },
  ],

  models: [
    // 중앙 메인 분수대
    { file: '분수대.glb', pos: [0, 0, -0.5], rotY: 0, targetHeight: 2.6, snapBottomY: 0 },

    // 좌측 하단 당구 존
    { file: '당구대.glb', pos: [-8.0, 0, 8.8], rotY: 0, targetHeight: 0.85, snapBottomY: 0 },
    { file: '당구 큐대.glb', pos: [-11.8, 0, 10.6], rotY: Math.PI / 2, targetHeight: 1.55, snapBottomY: 0 },
    { file: '당구 큐대.glb', pos: [-8.0, 0, 12.2], rotY: Math.PI, targetHeight: 1.55, snapBottomY: 0 },

    // 대기 벤치 & 휴식 소파
    { file: '벤치의자.glb', pos: [-5.2, 0, 5.8], rotY: Math.PI - 0.35, targetHeight: 0.9, snapBottomY: 0 },
    { file: '벤치의자.glb', pos: [4.6, 0, 5.8], rotY: Math.PI + 0.35, targetHeight: 0.9, snapBottomY: 0 },
    { file: '1인용 소파.glb', pos: [-10.8, 0, 4.2], rotY: Math.PI / 2, targetHeight: 0.92, snapBottomY: 0 },

    // 로비 환영 컨시어지 스태프
    { file: '노트든 서있는 여직원.glb', pos: [-3.4, 0, 3.2], rotY: 0.5, targetHeight: 1.68, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [3.4, 0, 3.2], rotY: -0.5, targetHeight: 1.75, snapBottomY: 0 },
    { file: '서있는 남자 웨이터.glb', pos: [8.2, 0, 3.4], rotY: -0.7, targetHeight: 1.75, snapBottomY: 0 },

    // 편의시설 (자판기 + 쓰레기통)
    { file: '자판기.glb', pos: [-11.6, 0, -6.8], rotY: Math.PI / 2, targetHeight: 1.95, snapBottomY: 0, noCastShadow: true },
    { file: '쓰레기통.glb', pos: [-11.5, 0, -5.0], rotY: Math.PI / 2, targetHeight: 0.82, snapBottomY: 0 },
    { file: '쓰레기통.glb', pos: [6.8, 0, 11.4], rotY: Math.PI, targetHeight: 0.82, snapBottomY: 0 },

    // 천장 대형 샹들리에 2기
    { file: '천장 샹들리에.glb', pos: [0, 8.2, 3.2], rotY: 0, targetHeight: 3.1, snapTopY: 8.2, noCastShadow: true },
    { file: '천장 샹들리에.glb', pos: [0, 8.2, -5.2], rotY: Math.PI / 4, targetHeight: 3.1, snapTopY: 8.2, noCastShadow: true },

    // 2층 VIP 라운지 계단 입구 전담 가드
    { file: '입구 가드.glb', pos: [8.4, 0, 3.2], rotY: -0.8, targetHeight: 1.85, snapBottomY: 0, noCastShadow: true },
  ],

  interactables: [
    // 정면 3개 게임 (바카라 · 룰렛 · 포커)
    { id: 'baccarat-room', type: 'portal', name: '바카라 전용실', pos: [-7.2, 0, -12.0], radius: 2.8 },
    { id: 'roulette-room', type: 'portal', name: '룰렛 전용실', pos: [0, 0, -12.0], radius: 2.8 },
    { id: 'poker-room', type: 'portal', name: '포커 전용실', pos: [7.2, 0, -12.0], radius: 2.8 },

    // 좌측 벽 (슬롯) · 우측 벽 (블랙잭)
    { id: 'slot-room', type: 'portal', name: '슬롯 아케이드', pos: [-12.0, 0, -1.0], radius: 2.8 },
    { id: 'blackjack-room', type: 'portal', name: '블랙잭 전용실', pos: [12.0, 0, -1.0], radius: 2.8 },

    // 입구 통로 복귀 포탈
    { id: 'entrance-room', type: 'portal', name: '카지노 입구 통로', pos: [0, 0, 12.0], radius: 2.8 },

    // 자판기 & 당구대 상호작용
    { id: 'lobby-vending', type: 'vending', name: '로비 자판기 이용', pos: [-11.6, 0, -6.8], radius: 2.4 },
    { id: 'lobby-billiards', type: 'billiards', name: '로비 당구대 치기', pos: [-8.0, 0, 8.8], radius: 3.2 },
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
      pos: [4.6, 0, 5.8],
      sitPos: [4.5, 1.15, 5.6],
      lookAt: [0, 1.6, -4.0],
      radius: 2.5,
    },
    {
      id: 'lobby-sofa-1',
      type: 'seat',
      name: '로비 휴식 소파',
      pos: [-10.8, 0, 4.2],
      sitPos: [-10.6, 1.15, 4.2],
      lookAt: [0, 1.5, 0],
      radius: 2.4,
    },
  ],

  lights: [
    { type: 'point', color: 0xffddaa, intensity: 95, distance: 32, pos: [0, 5.4, 3.2], castShadow: true },
    { type: 'point', color: 0xffddaa, intensity: 95, distance: 32, pos: [0, 5.4, -5.2] },
    { type: 'point', color: 0xc084fc, intensity: 45, distance: 18, pos: [-10.0, 3.8, -1.0] },
    { type: 'point', color: 0x34d399, intensity: 40, distance: 16, pos: [0, 3.8, -10.0] },
    { type: 'point', color: 0x60a5fa, intensity: 45, distance: 18, pos: [10.0, 3.8, -1.0] },
    { type: 'point', color: 0xfde047, intensity: 55, distance: 16, pos: [10.4, 4.6, 7.2] },
  ],

  buildInterior(group, walkableMeshes) {
    // 중앙 레드 카펫 & 분수대 카펫
    addFloorZoneCarpet(group, { x: 0, z: 0, w: 6.4, d: 21.0, color: 0x5c1118 });
    addFloorZoneCarpet(group, { x: 0, z: -0.5, w: 7.4, d: 6.2, color: 0x3b1218, borderColor: 0xf5d78e });
    addZoneDivider(group, -4.0, 2.8, -2.2, 2.8);
    addZoneDivider(group, 2.2, 2.8, 4.0, 2.8);

    // 벽면 장식 기둥
    [-4.0, 4.0].forEach((x) => addWallPillar(group, x, -12.75, 8.2));
    [-5.5, 3.5].forEach((z) => addWallPillar(group, -12.75, z, 8.2));
    [-5.5, 3.0].forEach((z) => addWallPillar(group, 12.75, z, 8.2));

    // 정면 상단 웰컴 간판
    const welcomeSign = createZoneSign('AUREUM GRAND CASINO', 'SELECT A ROOM TO PLAY', '#f5d78e', 5.4, 1.3);
    welcomeSign.position.set(0, 6.2, -12.7);
    group.add(welcomeSign);

    // === 2층 VIP 라운지 전용 계단 (우측 하단 x=10.4, z=3.4 -> 11.4) ===
    const stairGroup = new THREE.Group();
    const stepCount = 16;
    const stairWidth = 3.0;
    const stepDepth = 0.5;
    const stepHeight = 0.22;
    const startX = 10.4;
    const startZ = 3.4;

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0x1e1820, roughness: 0.4, metalness: 0.2 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0x6b111b, roughness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.25 });

    for (let i = 0; i < stepCount; i++) {
      const h = (i + 1) * stepHeight;
      const z = startZ + i * stepDepth + stepDepth / 2;

      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, h, stepDepth), marbleMat);
      stepMesh.position.set(startX, h / 2, z);
      stepMesh.receiveShadow = true;
      stairGroup.add(stepMesh);

      const runner = new THREE.Mesh(new THREE.BoxGeometry(stairWidth - 0.6, 0.03, stepDepth + 0.01), carpetMat);
      runner.position.set(startX, h + 0.015, z);
      stairGroup.add(runner);

      const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, 0.03, 0.04), goldMat);
      goldEdge.position.set(startX, h + 0.015, z - stepDepth / 2 + 0.02);
      stairGroup.add(goldEdge);
    }

    // 계단 끝단(2층 진입부) 어두운 아치 프레임
    const topZ = startZ + stepCount * stepDepth;
    const topH = stepCount * stepHeight;
    const darkPortalWall = new THREE.Mesh(
      new THREE.PlaneGeometry(stairWidth + 0.4, 3.6),
      new THREE.MeshBasicMaterial({ color: 0x050508 })
    );
    darkPortalWall.position.set(startX, topH + 1.4, topZ + 0.05);
    darkPortalWall.rotation.y = Math.PI;
    stairGroup.add(darkPortalWall);

    // 계단 좌측 골드 난간
    const totalLen = stepCount * stepDepth;
    const slopeLen = Math.hypot(totalLen, topH);
    const slopeAngle = Math.atan2(topH, totalLen);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, slopeLen), goldMat);
    rail.position.set(startX - stairWidth / 2 + 0.05, topH / 2 + 0.95, startZ + totalLen / 2);
    rail.rotation.x = -slopeAngle;
    stairGroup.add(rail);

    // 계단 입구 상단 2F VIP 안내 간판
    const vipStairSign = createZoneSign('2F VIP LOUNGE', 'WALK UP THE STAIRS', '#fde047', 3.4, 0.9);
    vipStairSign.position.set(startX, 3.8, startZ - 0.1);
    vipStairSign.rotation.y = Math.PI;
    stairGroup.add(vipStairSign);

    // 부드러운 보행을 위한 투명 경사면 (walkableMeshes에 등록)
    const rampGeo = new THREE.PlaneGeometry(stairWidth, slopeLen);
    const rampMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    const rampMesh = new THREE.Mesh(rampGeo, rampMat);
    rampMesh.position.set(startX, topH / 2, startZ + totalLen / 2);
    rampMesh.rotation.x = -Math.PI / 2 - slopeAngle;
    stairGroup.add(rampMesh);
    if (walkableMeshes) walkableMeshes.push(rampMesh);

    group.add(stairGroup);

    // === 정면 3개 포탈 문 (바카라 · 룰렛 · 포커) ===
    addPortalDoor(group, {
      pos: [-7.2, 0, -12.82],
      rotY: 0,
      title: 'BACCARAT ROOM',
      subtitle: 'HIGH ROLLER TABLE',
      accentColor: '#fda4af',
      accentHex: 0xf43f5e,
    });
    addPortalDoor(group, {
      pos: [0, 0, -12.82],
      rotY: 0,
      title: 'ROULETTE ROOM',
      subtitle: 'EUROPEAN SINGLE ZERO',
      accentColor: '#6ee7b7',
      accentHex: 0x34d399,
    });
    addPortalDoor(group, {
      pos: [7.2, 0, -12.82],
      rotY: 0,
      title: 'POKER ROOM',
      subtitle: 'TEXAS HOLDEM VIP',
      accentColor: '#fcd34d',
      accentHex: 0xf59e0b,
    });

    // === 좌측 벽 (슬롯) · 우측 벽 (블랙잭) ===
    addPortalDoor(group, {
      pos: [-12.82, 0, -1.0],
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

    // === 남쪽 벽 (입구 통로 복귀 문) ===
    addPortalDoor(group, {
      pos: [0, 0, 12.82],
      rotY: Math.PI,
      title: 'ENTRANCE',
      subtitle: '카지노 입구 통로로 이동',
      accentColor: '#f5d78e',
      accentHex: 0xd4af37,
    });
  },
};
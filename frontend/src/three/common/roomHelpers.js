import * as THREE from 'three';

/**
 * 3D 네온 구역 간판 생성
 */
export const createZoneSign = (title, subtitle, accentColor = '#f5d78e', width = 3.8, height = 1.05) => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(10, 12, 18, 0.94)';
  ctx.fillRect(8, 8, 496, 124);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 120);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 54);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(subtitle, 256, 100);

  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
};

/**
 * 바닥 카펫 + 골드 몰딩 테두리
 */
export const addFloorZoneCarpet = (group, { x, z, w, d, color, borderColor = 0xd4af37, y = 0 }) => {
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.02, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.78 })
  );
  carpet.position.set(x, y + 0.01, z);
  carpet.receiveShadow = true;
  group.add(carpet);

  const borderMat = new THREE.MeshStandardMaterial({
    color: borderColor,
    metalness: 0.75,
    roughness: 0.25,
  });
  const t = 0.09;
  const h = 0.03;

  const topB = new THREE.Mesh(new THREE.BoxGeometry(w + t, h, t), borderMat);
  topB.position.set(x, y + 0.015, z - d / 2);
  const botB = new THREE.Mesh(new THREE.BoxGeometry(w + t, h, t), borderMat);
  botB.position.set(x, y + 0.015, z + d / 2);
  const leftB = new THREE.Mesh(new THREE.BoxGeometry(t, h, d + t), borderMat);
  leftB.position.set(x - w / 2, y + 0.015, z);
  const rightB = new THREE.Mesh(new THREE.BoxGeometry(t, h, d + t), borderMat);
  rightB.position.set(x + w / 2, y + 0.015, z);

  group.add(topB, botB, leftB, rightB);
};

/**
 * 벨벳 파티션 펜스
 */
export const addZoneDivider = (group, x1, z1, x2, z2, y = 0) => {
  const postMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.2 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8b1e24, roughness: 0.6 });

  [
    [x1, z1],
    [x2, z2],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.88, 12), postMat);
    post.position.set(px, y + 0.44, pz);
    post.castShadow = true;
    group.add(post);
  });

  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 8), ropeMat);
  rope.position.set((x1 + x2) / 2, y + 0.74, (z1 + z2) / 2);
  rope.rotation.z = Math.PI / 2;
  rope.rotation.y = -Math.atan2(dz, dx);
  group.add(rope);
};

/**
 * 벽면 장식 기둥(필라스터)
 */
export const addWallPillar = (group, x, z, height = 6.5) => {
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x221b20, roughness: 0.5, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.22 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, height, 0.55), pillarMat);
  body.position.set(x, height / 2, z);
  group.add(body);

  [0.2, height * 0.5, height - 0.2].forEach((ringY) => {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), goldMat);
    ring.position.set(x, ringY, z);
    group.add(ring);
  });
};

/**
 * 포탈 출입문 + 상단 네온 간판 + 바닥 유도 발광 매트
 */
export const addPortalDoor = (
  group,
  { pos, rotY = 0, title, subtitle = 'PRESS E TO ENTER', accentColor = '#f5d78e', accentHex = 0xd4af37 }
) => {
  const doorGroup = new THREE.Group();
  doorGroup.position.set(pos[0], pos[1] || 0, pos[2]);
  doorGroup.rotation.y = rotY;

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.82,
    roughness: 0.22,
  });
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x1a1216,
    roughness: 0.55,
    metalness: 0.25,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.28,
  });

  // 좌·우·상단 문틀
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.28), frameMat);
  leftPost.position.set(-1.25, 1.6, 0);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.28), frameMat);
  rightPost.position.set(1.25, 1.6, 0);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.24, 0.32), frameMat);
  topBar.position.set(0, 3.22, 0);
  doorGroup.add(leftPost, rightPost, topBar);

  // 양개형 도어 패널 + 중앙 틈새 발광
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.08, 3.05, 0.12), panelMat);
  leftDoor.position.set(-0.56, 1.525, -0.02);
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(1.08, 3.05, 0.12), panelMat);
  rightDoor.position.set(0.56, 1.525, -0.02);
  doorGroup.add(leftDoor, rightDoor);

  // 골드 손잡이 2개
  [-0.14, 0.14].forEach((hx) => {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10), frameMat);
    handle.position.set(hx, 1.35, 0.08);
    doorGroup.add(handle);
  });

  // 문 안쪽 은은한 포탈 글로우 + 바닥 진입 매트
  const aura = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 3.05), glowMat);
  aura.position.set(0, 1.525, 0.055);
  doorGroup.add(aura);

  const floorPad = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.2),
    new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.22 })
  );
  floorPad.rotation.x = -Math.PI / 2;
  floorPad.position.set(0, 0.025, 0.72);
  doorGroup.add(floorPad);

  // 상단 네온 간판
  const sign = createZoneSign(title, subtitle, accentColor, 3.1, 0.85);
  sign.position.set(0, 3.92, 0.08);
  doorGroup.add(sign);

  group.add(doorGroup);
  return doorGroup;
};

/**
 * 방 기본 외곽 구조 (바닥, 천장, 4면 벽, 상·하단 골드 몰딩, 코너 기둥) 자동 생성
 */
export const buildRoomShell = (
  group,
  walkableMeshes,
  {
    width = 16,
    height = 6.5,
    depth = 16,
    floorColor = 0x2a090d,
    wallColor = 0x171316,
    ceilingColor = 0x100d10,
    accentColor = 0xd4af37,
    rearOpening,
  }
) => {
  const floorMat = new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.84 });
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: ceilingColor, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.75,
    roughness: 0.25,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, depth), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  group.add(floor);
  walkableMeshes.push(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, depth), ceilingMat);
  ceiling.position.set(0, height + 0.1, 0);
  group.add(ceiling);

  const halfW = width / 2;
  const halfD = depth / 2;

  const rearWall = rearOpening
    ? [
        ...[-1, 1].map(side => ({
          size: [(width - rearOpening.width) / 2, height, .4],
          pos: [side * (width + rearOpening.width) / 4, height / 2, halfD + .2],
        })),
        {
          size: [rearOpening.width, height - rearOpening.height, .4],
          pos: [0, (height + rearOpening.height) / 2, halfD + .2],
        },
      ]
    : [{ size: [width, height, .4], pos: [0, height / 2, halfD + .2] }];

  [
    { size: [width, height, 0.4], pos: [0, height / 2, -halfD - 0.2] },
    ...rearWall,
    { size: [0.4, height, depth], pos: [-halfW - 0.2, height / 2, 0] },
    { size: [0.4, height, depth], pos: [halfW + 0.2, height / 2, 0] },
  ].forEach(({ size, pos }) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(...size), wallMat);
    wall.position.set(...pos);
    wall.receiveShadow = true;
    group.add(wall);
  });

  // 벽면 중단·상단 골드 몰딩
  [height * 0.52, height - 0.22].forEach((mY) => {
    [
      { size: [width, 0.12, 0.08], pos: [0, mY, -halfD + 0.04] },
      { size: [width, 0.12, 0.08], pos: [0, mY, halfD - 0.04] },
      { size: [0.08, 0.12, depth], pos: [-halfW + 0.04, mY, 0] },
      { size: [0.08, 0.12, depth], pos: [halfW - 0.04, mY, 0] },
    ].forEach(({ size, pos }) => {
      const molding = new THREE.Mesh(new THREE.BoxGeometry(...size), goldMat);
      molding.position.set(...pos);
      group.add(molding);
    });
  });

  // 4개 모서리 기둥
  [
    [-halfW + 0.25, -halfD + 0.25],
    [halfW - 0.25, -halfD + 0.25],
    [-halfW + 0.25, halfD - 0.25],
    [halfW - 0.25, halfD - 0.25],
  ].forEach(([px, pz]) => addWallPillar(group, px, pz, height));
};

/**
 * 방 교체 시 캐시된 GLB 리소스는 보존하고, 절차적 방 메쉬만 안전하게 메모리 해제
 */
export const disposeRoomGroup = (group) => {
  if (!group) return;
  const disposeNode = (obj) => {
    if (obj.userData?.isCachedModel) return;
    if (obj.children?.length) {
      for (const child of obj.children) disposeNode(child);
    }
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  };
  disposeNode(group);
};
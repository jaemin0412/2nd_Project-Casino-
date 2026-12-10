import * as THREE from 'three';
import { addPortalDoor } from '../../common/roomHelpers';

function createPoolTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#176b69';
  ctx.fillRect(0, 0, 512, 512);

  // 모자이크 타일 패턴
  const step = 32;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = 95 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(22, ${shade}, ${shade - 4})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  return tex;
}

function createWoodCeilingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c3d24';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,215,160,0.06)';
    ctx.fillRect(0, y, 512, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 6);
  return tex;
}

function createSunbed(x, z, rotY = Math.PI / 2) {
  const bed = new THREE.Group();
  bed.position.set(x, 0, z);
  bed.rotation.y = rotY;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b472a, roughness: 0.65 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.85 });
  const towelMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.9 });

  // 나무 프레임 & 다리
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 2.05), woodMat);
  frame.position.y = 0.28;
  bed.add(frame);

  [[-0.36, -0.85], [0.36, -0.85], [-0.36, 0.85], [0.36, 0.85]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), woodMat);
    leg.position.set(lx, 0.12, lz);
    bed.add(leg);
  });

  // 화이트 매트리스 & 기울어진 등받이
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 1.35), cushionMat);
  mattress.position.set(0, 0.41, 0.3);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.7), cushionMat);
  backrest.position.set(0, 0.57, -0.62);
  backrest.rotation.x = 0.45;
  bed.add(mattress, backrest);

  // 돌돌 만 수건
  const towel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 12), towelMat);
  towel.rotation.z = Math.PI / 2;
  towel.position.set(0, 0.54, 0.68);
  bed.add(towel);

  return bed;
}

function createPottedPlant(x, z) {
  const plant = new THREE.Group();
  plant.position.set(x, 0, z);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.28, 0.62, 16),
    new THREE.MeshStandardMaterial({ color: 0x2b241f, roughness: 0.4, metalness: 0.2 })
  );
  pot.position.y = 0.31;
  plant.add(pot);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1f4d2e, roughness: 0.7 });
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 6), leafMat);
    leaf.position.set(Math.cos(angle) * 0.22, 0.98, Math.sin(angle) * 0.22);
    leaf.rotation.z = -Math.cos(angle) * 0.42;
    leaf.rotation.x = Math.sin(angle) * 0.42;
    plant.add(leaf);
  }
  return plant;
}

export function buildVipPoolInterior(group) {
  const poolGroup = new THREE.Group();
  poolGroup.name = 'vip-indoor-pool';

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc8bba6, roughness: 0.48, metalness: 0.08 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x3b352e, roughness: 0.5 });

  // 1. 중앙 수영장 수조 (폭 10m x 길이 18m)
  const poolW = 10.0;
  const poolD = 18.0;

  // 수조 바닥 타일 (수면 아래 깊이 -0.45)
  const poolFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(poolW, poolD),
    new THREE.MeshStandardMaterial({ map: createPoolTileTexture(), roughness: 0.3 })
  );
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.set(0.8, 0.02, -1.0);
  poolGroup.add(poolFloor);

  // 수조 테두리 대리석 턱
  const rimH = 0.08;
  const rimThickness = 0.45;
  const topRim = new THREE.Mesh(new THREE.BoxGeometry(poolW + rimThickness * 2, rimH, rimThickness), stoneMat);
  topRim.position.set(0.8, rimH / 2, -1.0 - poolD / 2 - rimThickness / 2);
  const bottomRim = topRim.clone();
  bottomRim.position.z = -1.0 + poolD / 2 + rimThickness / 2;
  const leftRim = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, rimH, poolD), stoneMat);
  leftRim.position.set(0.8 - poolW / 2 - rimThickness / 2, rimH / 2, -1.0);
  const rightRim = leftRim.clone();
  rightRim.position.x = 0.8 + poolW / 2 + rimThickness / 2;
  poolGroup.add(topRim, bottomRim, leftRim, rightRim);

  // 2. 실시간 일렁이는 에메랄드빛 수면
  const waterGeo = new THREE.PlaneGeometry(poolW, poolD, 24, 36);
  waterGeo.rotateX(-Math.PI / 2);
  const baseY = new Float32Array(waterGeo.attributes.position.count);
  for (let i = 0; i < baseY.length; i++) {
    baseY[i] = waterGeo.attributes.position.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0d4f4c,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.72,
    roughness: 0.12,
    metalness: 0.35,
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0.8, 0.07, -1.0);
  waterMesh.onBeforeRender = () => {
    const t = performance.now() * 0.0018;
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const wave = Math.sin(x * 0.8 + t) * 0.025 + Math.cos(z * 0.7 + t * 1.2) * 0.025;
      pos.setY(i, baseY[i] + wave);
    }
    pos.needsUpdate = true;
  };
  poolGroup.add(waterMesh);

  // 3. 우물천장 우드 패널 + 골드 간접 LED 테두리
  const ceilingWood = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 19.6),
    new THREE.MeshStandardMaterial({ map: createWoodCeilingTexture(), roughness: 0.6 })
  );
  ceilingWood.rotation.x = Math.PI / 2;
  ceilingWood.position.set(0.8, 6.45, -1.0);
  poolGroup.add(ceilingWood);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
  const ledNorth = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.08, 0.12), ledMat);
  ledNorth.position.set(0.8, 6.38, -10.8);
  const ledSouth = ledNorth.clone();
  ledSouth.position.z = 8.8;
  const ledWest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 19.6), ledMat);
  ledWest.position.set(-5.0, 6.38, -1.0);
  const ledEast = ledWest.clone();
  ledEast.position.x = 6.6;
  poolGroup.add(ledNorth, ledSouth, ledWest, ledEast);

  // 4. 대형 원형 대리석 기둥 6개 (참고 사진 스타일)
  const pillarPositions = [
    [-5.2, -9.5], [-5.2, -1.0], [-5.2, 7.5],
    [6.8, -9.5], [6.8, -1.0], [6.8, 7.5],
  ];
  pillarPositions.forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 6.5, 24), stoneMat);
    pillar.position.set(px, 3.25, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.7, 0.25, 24), darkTrimMat);
    baseRing.position.set(px, 0.125, pz);
    poolGroup.add(pillar, baseRing);
  });

  // 5. 좌측 데크 선베드 4개 & 대형 화분
  [-6.8, -3.2, 0.4, 4.0].forEach((z) => {
    poolGroup.add(createSunbed(-8.2, z, Math.PI / 2));
  });
  poolGroup.add(createPottedPlant(-8.8, -9.2));
  poolGroup.add(createPottedPlant(-8.8, 6.8));
  poolGroup.add(createPottedPlant(8.6, -9.2));
  poolGroup.add(createPottedPlant(8.6, 6.8));

  // 6. 좌측 벽면 은은한 벽등(스콘스) 4개
  const sconceMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
  [-7.5, -3.0, 1.5, 6.0].forEach((z) => {
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.18), sconceMat);
    sconce.position.set(-10.85, 2.8, z);
    poolGroup.add(sconce);
  });

  // 7. VIP 라운지로 돌아가는 출구 포탈 (앞벽 중앙)
  addPortalDoor(poolGroup, {
    pos: [0, 0, 11.82],
    rotY: Math.PI,
    title: 'BACK TO VIP LOUNGE',
    subtitle: 'VIP 라운지로 돌아가기',
    accentColor: '#fde047',
    accentHex: 0xd4af37,
  });

  group.add(poolGroup);
}
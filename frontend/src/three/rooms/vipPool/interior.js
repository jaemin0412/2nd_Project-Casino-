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

function addDjStageNeonSign(group) {
  const neonGroup = new THREE.Group();
  neonGroup.position.set(0, 4.3, -16.2); // DJ 부스 상단/후면 위치

  // 1. 네온 아치/프레임 라인 (시안 + 마젠타 앰버 포인트)
  const frameGeo = new THREE.BoxGeometry(7.6, 0.12, 0.12);
  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x00e5ff,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const pinkNeonMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xff2a85,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const topBar = new THREE.Mesh(frameGeo, cyanNeonMat);
  topBar.position.set(0, 1.4, 0);
  const bottomBar = new THREE.Mesh(frameGeo, pinkNeonMat);
  bottomBar.position.set(0, -1.4, 0);

  neonGroup.add(topBar, bottomBar);

  // 2. "VIP POOL" 네온 사인 캔버스 텍스처
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#ff2a85';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('VIP POOL CLUB', canvas.width / 2, canvas.height / 2);

  const signTex = new THREE.CanvasTexture(canvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.7), signMat);
  signMesh.position.set(0, 0, 0.08);
  neonGroup.add(signMesh);

  // 3. DJ 부스 & 백댄서 비추는 포인트 라이트 보강
  const stageLightLeft = new THREE.PointLight(0x00e5ff, 18, 22, 1.5);
  stageLightLeft.position.set(-4.5, 4.2, -13.5);

  const stageLightRight = new THREE.PointLight(0xff2a85, 18, 22, 1.5);
  stageLightRight.position.set(4.5, 4.2, -13.5);

  const ambientBoost = new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 0.85);

  group.add(neonGroup, stageLightLeft, stageLightRight, ambientBoost);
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

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e222d, roughness: 0.35, metalness: 0.25 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x0f1117, roughness: 0.4, metalness: 0.3 });

  const poolW = 14.0;
  const poolD = 22.0;
  const poolX = 0;
  const poolZ = -1.5;

  // 수조 바닥 타일
  const poolFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(poolW, poolD),
    new THREE.MeshStandardMaterial({ map: createPoolTileTexture(), roughness: 0.3 })
  );
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.set(poolX, 0.02, poolZ);
  poolGroup.add(poolFloor);

  // 수조 테두리 대리석 턱
  const rimH = 0.08;
  const rimThickness = 0.5;
  const topRim = new THREE.Mesh(new THREE.BoxGeometry(poolW + rimThickness * 2, rimH, rimThickness), stoneMat);
  topRim.position.set(poolX, rimH / 2, poolZ - poolD / 2 - rimThickness / 2);
  const bottomRim = topRim.clone();
  bottomRim.position.z = poolZ + poolD / 2 + rimThickness / 2;
  const leftRim = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, rimH, poolD), stoneMat);
  leftRim.position.set(poolX - poolW / 2 - rimThickness / 2, rimH / 2, poolZ);
  const rightRim = leftRim.clone();
  rightRim.position.x = poolX + poolW / 2 + rimThickness / 2;
  poolGroup.add(topRim, bottomRim, leftRim, rightRim);

  const poolNeonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const neonTop = new THREE.Mesh(new THREE.BoxGeometry(poolW + 0.1, 0.04, 0.06), poolNeonMat);
  neonTop.position.set(poolX, rimH + 0.02, poolZ - poolD / 2);
  const neonBottom = neonTop.clone();
  neonBottom.position.z = poolZ + poolD / 2;
  const neonLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, poolD), poolNeonMat);
  neonLeft.position.set(poolX - poolW / 2, rimH + 0.02, poolZ);
  const neonRight = neonLeft.clone();
  neonRight.position.x = poolX + poolW / 2;
  poolGroup.add(neonTop, neonBottom, neonLeft, neonRight);

  // 2. 실시간 일렁이는 에메랄드빛 수면
  const waterGeo = new THREE.PlaneGeometry(poolW, poolD, 24, 36);
  waterGeo.rotateX(-Math.PI / 2);
  const baseY = new Float32Array(waterGeo.attributes.position.count);
  for (let i = 0; i < baseY.length; i++) {
    baseY[i] = waterGeo.attributes.position.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
  color: 0x0b3b59,
  emissive: 0x062038,
  emissiveIntensity: 0.35,
  transparent: true,
  opacity: 0.78,
  roughness: 0.08,
  metalness: 0.55,
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, 0.07, -1.5);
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
    new THREE.PlaneGeometry(16.0, 24.0),
    new THREE.MeshStandardMaterial({ map: createWoodCeilingTexture(), roughness: 0.6 })
  );
  ceilingWood.rotation.x = Math.PI / 2;
  ceilingWood.position.set(poolX, 7.45, poolZ);
  poolGroup.add(ceilingWood);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
  const leftSconceMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const rightSconceMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
  [-10.0, -4.0, 2.0, 8.0].forEach((z) => {
    const leftSconce = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.16), leftSconceMat);
    leftSconce.position.set(-14.85, 3.2, z);
    const rightSconce = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.16), rightSconceMat);
    rightSconce.position.set(14.85, 3.2, z);
    poolGroup.add(leftSconce, rightSconce);
  });

  const ledNorth = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.08, 0.14), ledMat);
  ledNorth.position.set(poolX, 7.38, poolZ - 12.0);
  const ledSouth = ledNorth.clone();
  ledSouth.position.z = poolZ + 12.0;
  const ledWest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 24.0), ledMat);
  ledWest.position.set(poolX - 8.0, 7.38, poolZ);
  const ledEast = ledWest.clone();
  ledEast.position.x = poolX + 8.0;
  poolGroup.add(ledNorth, ledSouth, ledWest, ledEast);

  // 6. 좌·우 벽면 벽등
  const sconceMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
  [-10.0, -4.0, 2.0, 8.0].forEach((z) => {
    const leftSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.2), sconceMat);
    leftSconce.position.set(-14.85, 3.2, z);
    const rightSconce = leftSconce.clone();
    rightSconce.position.x = 14.85;
    poolGroup.add(leftSconce, rightSconce);
  });

  // 7. VIP 라운지로 돌아가는 출구 포탈 (앞벽 중앙)
  addPortalDoor(poolGroup, {
    pos: [0, 0, 18.5],
    rotY: Math.PI,
    title: 'BACK TO VIP LOUNGE',
    subtitle: 'VIP 라운지로 돌아가기',
    accentColor: '#fde047',
    accentHex: 0xd4af37,
  });

  group.add(poolGroup);
}
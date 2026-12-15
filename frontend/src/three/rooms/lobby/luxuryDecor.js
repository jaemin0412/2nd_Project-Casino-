import * as THREE from 'three';

/**
 * 1. 화려한 카지노 패턴 카펫 텍스처 (버건디 + 골드 소용돌이/다이아몬드 패턴)
 */
function createCasinoCarpetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 딥 버건디 베이스
  ctx.fillStyle = '#2b0b14';
  ctx.fillRect(0, 0, 512, 512);

  // 대각선 다크 레드 다이아몬드 격자
  ctx.strokeStyle = 'rgba(136, 19, 39, 0.7)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(256, 0); ctx.lineTo(512, 256); ctx.lineTo(256, 512); ctx.lineTo(0, 256); ctx.closePath();
  ctx.stroke();

  // 중앙 & 코너 골드 장식 메달리온
  const drawMedallion = (cx, cy, r) => {
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    // 8방향 꽃잎 포인트
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawMedallion(256, 256, 95);
  drawMedallion(0, 0, 70);
  drawMedallion(512, 0, 70);
  drawMedallion(0, 512, 70);
  drawMedallion(512, 512, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

/**
 * 2. 기둥 래핑 배너 텍스처 ("CASH-NO MAIN EVENT")
 */
function createPillarBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141118';
  ctx.fillRect(0, 0, 512, 512);

  // 상하단 골드 띠
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(0, 16, 512, 12);
  ctx.fillRect(0, 484, 512, 12);

  // 레드 포인트 띠
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 36, 512, 24);
  ctx.fillRect(0, 452, 512, 24);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CASH-NO', 256, 215);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('MAIN EVENT', 256, 280);

  ctx.fillStyle = '#fca5a5';
  ctx.font = '24px sans-serif';
  ctx.fillText('GRAND CASINO HALL', 256, 335);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 메인 로비 럭셔리 인테리어 오버레이 빌드
 * @param {THREE.Group} group - 로비 룸 그룹
 * @param {Object} size - 로비 방 크기 { width, height, depth } (기본 32 x 8.5 x 28 기준)
 */
export function buildLobbyLuxuryDecor(group, size = { width: 32, height: 8.5, depth: 28 }) {
  const decorGroup = new THREE.Group();
  decorGroup.name = 'lobby-luxury-decor';

  const { width, height, depth } = size;

  // 1. 카지노 패턴 카펫 바닥
  const carpetMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({
      map: createCasinoCarpetTexture(),
      roughness: 0.82,
      metalness: 0.05,
    })
  );
  carpetMesh.rotation.x = -Math.PI / 2;
  carpetMesh.position.y = 0.008;
  carpetMesh.receiveShadow = true;
  decorGroup.add(carpetMesh);

  // 2. 메탈릭 대형 기둥 4기 + CASH-NO MAIN EVENT 배너
  const chromeGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd8c39e,
    metalness: 0.88,
    roughness: 0.16,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1c1714, metalness: 0.5, roughness: 0.4 });
  const bannerMat = new THREE.MeshStandardMaterial({ map: createPillarBannerTexture(), roughness: 0.4 });
  const ringLedMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  const pillarCoords = [
    [-width * 0.28, -depth * 0.24],
    [width * 0.28, -depth * 0.24],
    [-width * 0.28, depth * 0.24],
    [width * 0.28, depth * 0.24],
  ];

  pillarCoords.forEach(([px, pz]) => {
    const pillar = new THREE.Group();
    pillar.position.set(px, 0, pz);

    // 본체 기둥 (거울/골드 메탈)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, height, 28), chromeGoldMat);
    shaft.position.y = height / 2;
    shaft.castShadow = true;
    pillar.add(shaft);

    // 중간 배너 래핑
    const banner = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 2.4, 28, 1, true), bannerMat);
    banner.position.y = height * 0.52;
    pillar.add(banner);

    // 하단 받침 & 상단 조명 링
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.45, 28), baseMat);
    base.position.y = 0.225;
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 10, 28), ringLedMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = height - 0.35;
    pillar.add(base, topRing);

    decorGroup.add(pillar);
  });

  // 3. 우드 슬랫 천장 빔 & 간접 LED 스트립
  const woodBeamMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.65 });
  const beamCount = 7;
  for (let i = 0; i < beamCount; i++) {
    const z = -depth * 0.4 + (i / (beamCount - 1)) * (depth * 0.8);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.28, 0.45), woodBeamMat);
    beam.position.set(0, height - 0.2, z);
    decorGroup.add(beam);

    // 빔 아래 간접 LED 라인
    const led = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.04, 0.08), ringLedMat);
    led.position.set(0, height - 0.36, z);
    decorGroup.add(led);
  }

  // 4. 중앙 천장 대형 사각 간접조명 링 (샹들리에 주변 포인트)
  const ringW = width * 0.44;
  const ringD = depth * 0.42;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf3e8d2, roughness: 0.35 });

  const northBar = new THREE.Mesh(new THREE.BoxGeometry(ringW, 0.25, 0.35), frameMat);
  northBar.position.set(0, height - 0.45, -ringD / 2);
  const southBar = northBar.clone();
  southBar.position.z = ringD / 2;
  const westBar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, ringD), frameMat);
  westBar.position.set(-ringW / 2, height - 0.45, 0);
  const eastBar = westBar.clone();
  eastBar.position.x = ringW / 2;

  decorGroup.add(northBar, southBar, westBar, eastBar);

  group.add(decorGroup);
}
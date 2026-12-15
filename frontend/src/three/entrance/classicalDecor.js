import * as THREE from 'three';

/**
 * 1. 석조 광장 바닥 타일 텍스처
 */
function createStonePlazaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#252326';
  ctx.fillRect(0, 0, 512, 512);

  // 벽돌/석재 블록 패턴
  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c++) {
      const shade = 34 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 1}, ${shade + 2})`;
      ctx.fillRect(c * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 8);
  return tex;
}

/**
 * 2. 기둥 사이 대형 세로 현수막 텍스처
 */
function createVerticalBannerTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 딥 네이비~버건디 그라데이션
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#141829');
  bg.addColorStop(0.5, '#3b0d18');
  bg.addColorStop(1, '#141829');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  // 골드 외곽 테두리
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 488);

  // 상단 다이아몬드 문양
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(128, 56);
  ctx.lineTo(156, 88);
  ctx.lineTo(128, 120);
  ctx.lineTo(100, 88);
  ctx.closePath();
  ctx.fill();

  // 메인 텍스트
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CASH-NO', 128, 220);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(title, 128, 278);

  ctx.fillStyle = '#f5d78e';
  ctx.font = '20px sans-serif';
  ctx.fillText(subtitle, 128, 330);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 3. 밤하늘 천장 텍스처 (개방된 야간 광장 느낌)
 */
function createNightSkyCeilingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(512, 512, 80, 512, 512, 680);
  grad.addColorStop(0, '#12244a');
  grad.addColorStop(0.6, '#0a142d');
  grad.addColorStop(1, '#050917');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // 미세한 별빛
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(255, 250, 230, ${0.25 + Math.random() * 0.65})`;
    const r = Math.random() * 1.8;
    ctx.beginPath();
    ctx.arc(Math.random() * 1024, Math.random() * 1024, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 클래식 석조 기둥 + 하단 골드 업라이트 생성
 */
function createClassicalColumn(x, z, height, stoneMat, trimMat, glowMat) {
  const col = new THREE.Group();
  col.position.set(x, 0, z);

  // 사각 기단
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.15), trimMat);
  plinth.position.y = 0.275;
  col.add(plinth);

  // 원형 기둥 본체
  const shaftH = height - 1.15;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, shaftH, 20), stoneMat);
  shaft.position.y = 0.55 + shaftH / 2;
  shaft.castShadow = true;
  col.add(shaft);

  // 상단 주두(캐피탈)
  const capital = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.45, 1.18), trimMat);
  capital.position.y = height - 0.35;
  col.add(capital);

  // 하단 따뜻한 업라이트 발광 링
  const uplight = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.08, 20), glowMat);
  uplight.position.y = 0.58;
  col.add(uplight);

  return col;
}

/**
 * 입구 화단 + 석재 플랜터 생성
 */
function createStonePlanter(x, z, trimMat) {
  const planter = new THREE.Group();
  planter.position.set(x, 0, z);

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 2.2), trimMat);
  box.position.y = 0.26;
  planter.add(box);

  const bushMat = new THREE.MeshStandardMaterial({ color: 0x1e462a, roughness: 0.85 });
  [-0.55, 0, 0.55].forEach((bz) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), bushMat);
    bush.position.set(0, 0.68, bz);
    planter.add(bush);
  });

  return planter;
}

/**
 * 카지노 입구 통로 / 클래식 외관 리뉴얼 빌드
 * @param {THREE.Group} group - 입구 룸 그룹
 * @param {Object} size - 입구 방 크기 { width, height, depth }
 */
export function buildEntranceClassicalDecor(group, size = { width: 16, height: 8.2, depth: 22 }) {
  const decor = new THREE.Group();
  decor.name = 'entrance-classical-decor';

  const { width, height, depth } = size;
  const halfW = width / 2;
  const halfD = depth / 2;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbcae96, roughness: 0.65, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x8f826d, roughness: 0.72, metalness: 0.1 });
  const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e });

  // 1. 석조 광장 바닥 + 중앙 레드카펫 러너
  const plazaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ map: createStonePlazaTexture(), roughness: 0.78 })
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.y = 0.008;
  plazaFloor.receiveShadow = true;
  decor.add(plazaFloor);

  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, depth - 1.5),
    new THREE.MeshStandardMaterial({ color: 0x6b111b, roughness: 0.85 })
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.y = 0.015;
  decor.add(runner);

  // 레드카펫 양옆 골드 라인
  [-1.85, 1.85].forEach((lx) => {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, depth - 1.5),
      new THREE.MeshBasicMaterial({ color: 0xd4af37 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(lx, 0.018, 0);
    decor.add(line);
  });

  // 2. 밤하늘 천장 (야간 외관 분위기)
  const nightSky = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: createNightSkyCeilingTexture() })
  );
  nightSky.rotation.x = Math.PI / 2;
  nightSky.position.y = height - 0.05;
  decor.add(nightSky);

  // 3. 정면(로비 진입 방향, -Z) 클래식 파사드 (삼각 박공 지붕 + 4대 기둥 + 현수막 3개)
  const facadeZ = -halfD + 0.9;
  const colHeight = height - 1.7;

  // 정면 4개 대형 클래식 기둥
  const facadeColsX = [-5.4, -2.0, 2.0, 5.4];
  facadeColsX.forEach((cx) => {
    decor.add(createClassicalColumn(cx, facadeZ, colHeight, stoneMat, trimMat, warmGlowMat));
  });

  // 상단 수평 처마(엔타블러처) + 골드 간접조명 띠
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.55, 1.25), stoneMat);
  entablature.position.set(0, colHeight + 0.25, facadeZ);
  decor.add(entablature);

  const facadeLed = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, 0.1), warmGlowMat);
  facadeLed.position.set(0, colHeight - 0.05, facadeZ + 0.62);
  decor.add(facadeLed);

  // 삼각 박공 지붕(페디먼트)
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-6.3, 0);
  pedShape.lineTo(6.3, 0);
  pedShape.lineTo(0, 1.45);
  pedShape.closePath();

  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.9, bevelEnabled: false });
  const pediment = new THREE.Mesh(pedGeo, stoneMat);
  pediment.position.set(0, colHeight + 0.52, facadeZ - 0.45);
  decor.add(pediment);

  // 기둥 사이 세로 현수막 3개 (참고 사진 스타일)
  const banners = [
    { x: -3.7, title: 'GRAND HALL', sub: '24H OPEN' },
    { x: 0, title: 'ROYAL CASINO', sub: 'WELCOME' },
    { x: 3.7, title: 'VIP LOUNGE', sub: 'PRIVATE' },
  ];
  banners.forEach(({ x, title, sub }) => {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 3.1),
      new THREE.MeshBasicMaterial({ map: createVerticalBannerTexture(title, sub), side: THREE.DoubleSide })
    );
    banner.position.set(x, colHeight - 1.7, facadeZ + 0.12);
    decor.add(banner);
  });

  // 4. 좌·우 통로 열주 기둥 & 화단 플랜터
  const sideZ = [-halfD * 0.42, 0, halfD * 0.42];
  sideZ.forEach((z) => {
    decor.add(createClassicalColumn(-halfW + 1.0, z, height - 0.4, stoneMat, trimMat, warmGlowMat));
    decor.add(createClassicalColumn(halfW - 1.0, z, height - 0.4, stoneMat, trimMat, warmGlowMat));
  });

  // 입구 양옆 석재 화단
  decor.add(createStonePlanter(-halfW + 2.1, halfD * 0.22, trimMat));
  decor.add(createStonePlanter(halfW - 2.1, halfD * 0.22, trimMat));
  decor.add(createStonePlanter(-halfW + 2.1, -halfD * 0.22, trimMat));
  decor.add(createStonePlanter(halfW - 2.1, -halfD * 0.22, trimMat));

  group.add(decor);
}
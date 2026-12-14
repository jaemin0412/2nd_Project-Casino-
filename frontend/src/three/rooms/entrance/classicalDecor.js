import * as THREE from 'three';

function createStonePlazaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#252326';
  ctx.fillRect(0, 0, 512, 512);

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
  tex.repeat.set(6, 11);
  return tex;
}

function createVerticalBannerTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#141829');
  bg.addColorStop(0.5, '#3b0d18');
  bg.addColorStop(1, '#141829');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 232, 488);

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(128, 56);
  ctx.lineTo(156, 88);
  ctx.lineTo(128, 120);
  ctx.lineTo(100, 88);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AUREUM', 128, 220);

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

function createPhotoWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#140c10';
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 992, 480);

  // 반복되는 프레스 포토월 로고 패턴
  ctx.textAlign = 'center';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 135 + col * 250 + (row % 2) * 35;
      const y = 105 + row * 110;
      ctx.fillStyle = 'rgba(212, 175, 55, 0.85)';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('◆ AUREUM', x, y);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '14px sans-serif';
      ctx.fillText('GRAND CASINO', x, y + 22);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = `rgba(255, 250, 230, ${0.25 + Math.random() * 0.65})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 1024, Math.random() * 1024, Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClassicalColumn(x, z, height, stoneMat, trimMat, glowMat) {
  const col = new THREE.Group();
  col.position.set(x, 0, z);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.5, 1.05), trimMat);
  plinth.position.y = 0.25;
  col.add(plinth);

  const shaftH = height - 1.0;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.43, shaftH, 20), stoneMat);
  shaft.position.y = 0.5 + shaftH / 2;
  shaft.castShadow = true;
  col.add(shaft);

  const capital = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.4, 1.08), trimMat);
  capital.position.y = height - 0.25;
  col.add(capital);

  const uplight = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 20), glowMat);
  uplight.position.y = 0.53;
  col.add(uplight);

  return col;
}

/**
 * 야간 파이어 볼(화로) 석조 기둥 (Bloom 후처리와 결합해 따뜻하게 빛남)
 */
function createFireBowlPillar(x, z, stoneMat, trimMat) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.35, 0.92), stoneMat);
  base.position.y = 0.675;
  group.add(base);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.32, 0.28, 16), trimMat);
  bowl.position.y = 1.49;
  group.add(bowl);

  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.62, 12),
    new THREE.MeshBasicMaterial({ color: 0xff7b29 })
  );
  flameOuter.position.y = 1.92;
  group.add(flameOuter);

  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.4, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  flameInner.position.y = 1.86;
  group.add(flameInner);

  return group;
}

/**
 * 좌측 레드카펫 프레스 포토월
 */
function createPhotoWall(x, z) {
  const wall = new THREE.Group();
  wall.position.set(x, 0, z);
  wall.rotation.y = Math.PI / 2;

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.8, 0.16),
    new THREE.MeshStandardMaterial({ map: createPhotoWallTexture(), roughness: 0.45 })
  );
  board.position.y = 1.55;
  wall.add(board);

  // 상단 골드 조명 바
  const lightBar = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.08, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xfff0c2 })
  );
  lightBar.position.set(0, 3.05, 0.22);
  wall.add(lightBar);

  return wall;
}

/**
 * 우측 웰컴 체크인 리셉션 데스크
 */
function createWelcomeDesk(x, z) {
  const desk = new THREE.Group();
  desk.position.set(x, 0, z);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.22, 4.0),
    new THREE.MeshStandardMaterial({ color: 0x1a1518, roughness: 0.35, metalness: 0.25 })
  );
  body.position.y = 0.61;
  desk.add(body);

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.11, 4.18),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.7 })
  );
  top.position.y = 1.27;
  desk.add(top);

  const frontLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.08, 3.8),
    new THREE.MeshBasicMaterial({ color: 0xffdf9e })
  );
  frontLed.position.set(-0.68, 0.18, 0);
  desk.add(frontLed);

  return desk;
}

export function buildEntranceClassicalDecor(group, size = { width: 16, height: 7.5, depth: 30 }) {
  const decor = new THREE.Group();
  decor.name = 'entrance-classical-decor';

  const { width, height, depth } = size;
  const halfW = width / 2;
  const halfD = depth / 2;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbcae96, roughness: 0.65, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x8f826d, roughness: 0.72, metalness: 0.1 });
  const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e });

  // 1. 석조 광장 바닥
  const plazaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ map: createStonePlazaTexture(), roughness: 0.78 })
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.y = 0.008;
  plazaFloor.receiveShadow = true;
  decor.add(plazaFloor);

  // 2. 밤하늘 천장
  const nightSky = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: createNightSkyCeilingTexture() })
  );
  nightSky.rotation.x = Math.PI / 2;
  nightSky.position.y = height - 0.05;
  decor.add(nightSky);

  // 3. 정면(-Z) 클래식 파사드 (간판과 포탈 문이 가려지지 않게 ±2.9 / ±6.2 배치)
  const facadeZ = -halfD + 0.85;
  const colHeight = height - 1.55;

  [-6.2, -2.9, 2.9, 6.2].forEach((cx) => {
    decor.add(createClassicalColumn(cx, facadeZ, colHeight, stoneMat, trimMat, warmGlowMat));
  });

  const entablature = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.45, 1.1), stoneMat);
  entablature.position.set(0, colHeight + 0.22, facadeZ);
  decor.add(entablature);

  const facadeLed = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.08, 0.08), warmGlowMat);
  facadeLed.position.set(0, colHeight - 0.03, facadeZ + 0.56);
  decor.add(facadeLed);

  const pedShape = new THREE.Shape();
  pedShape.moveTo(-7.0, 0);
  pedShape.lineTo(7.0, 0);
  pedShape.lineTo(0, 1.05);
  pedShape.closePath();

  const pediment = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pedShape, { depth: 0.8, bevelEnabled: false }),
    stoneMat
  );
  pediment.position.set(0, colHeight + 0.44, facadeZ - 0.4);
  decor.add(pediment);

  // 좌·우 세로 현수막
  [
    { x: -4.55, title: 'GRAND HALL', sub: '24H OPEN' },
    { x: 4.55, title: 'VIP LOUNGE', sub: 'PRIVATE' },
  ].forEach(({ x, title, sub }) => {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 2.9),
      new THREE.MeshBasicMaterial({ map: createVerticalBannerTexture(title, sub), side: THREE.DoubleSide })
    );
    banner.position.set(x, 3.4, facadeZ + 0.12);
    decor.add(banner);
  });

  // 4. 좌·우 통로 열주 기둥 (좌측 포토월 앞 z = -3.0 기둥 제외)
  [-9.0, -3.0, 3.0, 9.0].forEach((z) => {
    if (z !== -3.0) {
      decor.add(createClassicalColumn(-halfW + 0.75, z, height - 0.3, stoneMat, trimMat, warmGlowMat));
    }
    decor.add(createClassicalColumn(halfW - 0.75, z, height - 0.3, stoneMat, trimMat, warmGlowMat));
  });

  // 5. 화로(파이어 볼) 석조 기둥 6기 (레드카펫 양옆 야간 연출)
  [10.5, 2.5, -5.5].forEach((z) => {
    decor.add(createFireBowlPillar(-3.2, z, stoneMat, trimMat));
    decor.add(createFireBowlPillar(3.2, z, stoneMat, trimMat));
  });

  // 6. 좌측 레드카펫 포토월 & 우측 웰컴 체크인 데스크
  decor.add(createPhotoWall(-halfW + 0.35, -1.5));
  decor.add(createWelcomeDesk(5.4, -1.5));

  // 7. 발렛파킹 존 골드 바닥 테두리 (초입 좌·우 차량 구역)
  [-5.5, 5.5].forEach((vx) => {
    const valetPad = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x18161a, roughness: 0.4, metalness: 0.3 })
    );
    valetPad.rotation.x = -Math.PI / 2;
    valetPad.position.set(vx, 0.014, 7.6);
    decor.add(valetPad);
  });

  group.add(decor);
}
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
  tex.repeat.set(4, 9);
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

/**
 * 3. 밤하늘 천장 텍스처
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
 * 클래식 석조 기둥 + 하단 골드 업라이트 생성 (폭 10m 규격 슬림형)
 */
function createClassicalColumn(x, z, height, stoneMat, trimMat, glowMat) {
  const col = new THREE.Group();
  col.position.set(x, 0, z);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.45, 0.86), trimMat);
  plinth.position.y = 0.225;
  col.add(plinth);

  const shaftH = height - 0.85;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, shaftH, 20), stoneMat);
  shaft.position.y = 0.45 + shaftH / 2;
  shaft.castShadow = true;
  col.add(shaft);

  const capital = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), trimMat);
  capital.position.y = height - 0.22;
  col.add(capital);

  const uplight = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.07, 20), glowMat);
  uplight.position.y = 0.48;
  col.add(uplight);

  return col;
}

/**
 * 입구 벽면 밀착 석재 화단
 */
function createStonePlanter(x, z, trimMat) {
  const planter = new THREE.Group();
  planter.position.set(x, 0, z);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.46, 1.7), trimMat);
  box.position.y = 0.23;
  planter.add(box);

  const bushMat = new THREE.MeshStandardMaterial({ color: 0x1e462a, roughness: 0.85 });
  [-0.45, 0, 0.45].forEach((bz) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), bushMat);
    bush.position.set(0, 0.58, bz);
    planter.add(bush);
  });

  return planter;
}

/**
 * 카지노 입구 통로 / 클래식 외관 리뉴얼 빌드 (10 x 6.5 x 22 기준)
 */
export function buildEntranceClassicalDecor(group, size = { width: 10, height: 6.5, depth: 22 }) {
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
    new THREE.PlaneGeometry(3.2, depth - 1.2),
    new THREE.MeshStandardMaterial({ color: 0x6b111b, roughness: 0.85 })
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.y = 0.015;
  decor.add(runner);

  [-1.65, 1.65].forEach((lx) => {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.09, depth - 1.2),
      new THREE.MeshBasicMaterial({ color: 0xd4af37 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(lx, 0.018, 0);
    decor.add(line);
  });

  // 2. 밤하늘 천장
  const nightSky = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: createNightSkyCeilingTexture() })
  );
  nightSky.rotation.x = Math.PI / 2;
  nightSky.position.y = height - 0.05;
  decor.add(nightSky);

  // 3. 정면(-Z) 클래식 파사드 (포탈 문 폭 2.7m를 피해서 4대 기둥 배치)
  const facadeZ = -halfD + 0.75;
  const colHeight = height - 1.45; // 5.05m

  [-4.35, -2.55, 2.55, 4.35].forEach((cx) => {
    decor.add(createClassicalColumn(cx, facadeZ, colHeight, stoneMat, trimMat, warmGlowMat));
  });

  // 상단 수평 처마(엔타블러처) + 골드 간접조명 띠
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.4, 0.95), stoneMat);
  entablature.position.set(0, colHeight + 0.2, facadeZ);
  decor.add(entablature);

  const facadeLed = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.07, 0.08), warmGlowMat);
  facadeLed.position.set(0, colHeight - 0.03, facadeZ + 0.48);
  decor.add(facadeLed);

  // 삼각 박공 지붕(페디먼트) - 천장(6.5m) 아래에 딱 맞게 설계
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-4.7, 0);
  pedShape.lineTo(4.7, 0);
  pedShape.lineTo(0, 0.98);
  pedShape.closePath();

  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 0.72, bevelEnabled: false });
  const pediment = new THREE.Mesh(pedGeo, stoneMat);
  pediment.position.set(0, colHeight + 0.4, facadeZ - 0.36);
  decor.add(pediment);

  // 좌·우 기둥 사이 세로 현수막 2개 (중앙 포탈 문은 가리지 않음)
  const banners = [
    { x: -3.45, title: 'GRAND HALL', sub: '24H OPEN' },
    { x: 3.45, title: 'VIP LOUNGE', sub: 'PRIVATE' },
  ];
  banners.forEach(({ x, title, sub }) => {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 2.45),
      new THREE.MeshBasicMaterial({ map: createVerticalBannerTexture(title, sub), side: THREE.DoubleSide })
    );
    banner.position.set(x, 3.05, facadeZ + 0.1);
    decor.add(banner);
  });

  // 4. 좌·우 통로 열주 기둥 (벽면 밀착 x: ±4.35)
  [-6.5, 0, 6.5].forEach((z) => {
    decor.add(createClassicalColumn(-halfW + 0.65, z, height - 0.3, stoneMat, trimMat, warmGlowMat));
    decor.add(createClassicalColumn(halfW - 0.65, z, height - 0.3, stoneMat, trimMat, warmGlowMat));
  });

  // 기둥 사이 석재 화단 (통로 중앙을 방해하지 않게 벽면 배치)
  [-3.25, 3.25].forEach((z) => {
    decor.add(createStonePlanter(-halfW + 0.72, z, trimMat));
    decor.add(createStonePlanter(halfW - 0.72, z, trimMat));
  });

  group.add(decor);
}
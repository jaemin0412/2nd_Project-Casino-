import * as THREE from 'three';
import { addFloorZoneCarpet, addZoneDivider, createZoneSign } from '../../common/roomHelpers';
import { buildVipLoungeBar } from './bar.js';
import { buildVipLoungePortals } from './portals.js';
import { buildVipLoungeStage } from './stage.js';
import { buildVipRankingScreen } from './rankingScreen.js';
import { buildVipWindowView } from './windowView.js';
import { buildCarShowcase } from './carShowcase.js';

function buildDarkMarbleFloor(group) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#18151d';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 512, Math.random() * 512);
    ctx.quadraticCurveTo(256, Math.random() * 512, Math.random() * 512, Math.random() * 512);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.14)';
  ctx.lineWidth = 3;
  [0, 256].forEach((x) => {
    [0, 256].forEach((y) => ctx.strokeRect(x, y, 256, 256));
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 18);

  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(43.6, 35.6),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.24, metalness: 0.25 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.005;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
}

// 벽난로 3기(x: -21.2, z: 5.5, 8.5, 11.5) 불꽃 메시 + 깜빡이는 불빛 이펙트 복구
function addFireplaceFireEffects(group) {
  const fireGroup = new THREE.Group();
  fireGroup.name = 'vip-fireplace-fire-effects';

  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0xff6a00,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const fireUnits = [5.5, 8.5, 11.5].map((fz, idx) => {
    const unit = new THREE.Group();
    unit.position.set(-20.45, 0.65, fz);

    const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 14), outerMat);
    outerFlame.position.y = 0.42;

    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 12), coreMat);
    innerFlame.position.y = 0.28;

    const fireLight = new THREE.PointLight(0xff7b1c, 16, 10, 1.6);
    fireLight.position.set(0.5, 0.9, 0);

    unit.add(outerFlame, innerFlame, fireLight);
    fireGroup.add(unit);
    return { outerFlame, innerFlame, fireLight, phase: idx * 1.7 };
  });

  let lastTime = performance.now() * 0.001;
  fireGroup.onBeforeRender = () => {
    const now = performance.now() * 0.001;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;

    fireUnits.forEach(({ outerFlame, innerFlame, fireLight, phase }) => {
      const flicker = Math.sin(now * 11 + phase) * 0.14 + Math.cos(now * 17 + phase) * 0.08;
      outerFlame.scale.set(1 + flicker * 0.5, 1 + flicker, 1 + flicker * 0.5);
      innerFlame.scale.set(1 - flicker * 0.3, 1 + flicker * 0.8, 1 - flicker * 0.3);
      fireLight.intensity = 15 + flicker * 22;
    });
  };

  group.add(fireGroup);
}

function addVipLoungeExpansionStructures(group) {
  const expGroup = new THREE.Group();
  expGroup.name = 'vip-lounge-expansion-structures';

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.78 });
  const darkMarbleMat = new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.3, metalness: 0.4 });
  const warmNeonMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const wallAccentMat = new THREE.MeshStandardMaterial({
    color: 0x1c1824,
    roughness: 0.35,
    metalness: 0.5,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.6,
    roughness: 0.15,
  });

  // 1. 확장 홀 대리석 + 골드 기둥 6기
  [
    [-12.5, -14.0], [10.0, -14.0],
    [-12.5, 0.0],   [10.0, 0.0],
    [-12.5, 14.0],  [10.0, 14.0],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 8.2, 16), darkMarbleMat);
    col.position.set(px, 4.1, pz);
    const ringTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 16), goldMat);
    ringTop.position.set(px, 7.9, pz);
    const ringBot = ringTop.clone();
    ringBot.position.y = 0.2;
    expGroup.add(col, ringTop, ringBot);
  });

  // 2. 좌측/우측/전후방 벽면 골드 월 패널 & 발광 스트립 (어두운 여백 벽면 장식)
  const addWallPanel = (x, y, z, w, h, rotY = 0) => {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(x, y, z);
    panelGroup.rotation.y = rotY;

    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), wallAccentMat);
    const borderTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.08, 0.12), goldMat);
    borderTop.position.y = h / 2 + 0.04;
    const borderBot = borderTop.clone();
    borderBot.position.y = -h / 2 - 0.04;
    const glowLine = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.03, 0.1), warmNeonMat);
    glowLine.position.y = 0;

    panelGroup.add(back, borderTop, borderBot, glowLine);
    expGroup.add(panelGroup);
  };

  // 좌측 벽(x: -21.88) 장식 패널
  addWallPanel(-21.88, 3.6, -8.8, 4.2, 2.2, Math.PI / 2);
  addWallPanel(-21.88, 3.6, 1.8, 4.2, 2.2, Math.PI / 2);

  // 우측 벽(x: 21.88) 랭킹 스크린 양옆 서브 패널
  addWallPanel(21.88, 4.2, -14.2, 3.2, 2.0, -Math.PI / 2);
  addWallPanel(21.88, 4.2, -4.5, 3.2, 2.0, -Math.PI / 2);

  // 3. 피아노 연주자 존(x: -15.2, z: -8.8) 전용 다크 골드 러그
  const pianoRug = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 1.85, 36),
    warmNeonMat
  );
  pianoRug.rotation.x = -Math.PI / 2;
  pianoRug.position.set(-15.2, 0.012, -8.8);
  const pianoBaseDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.75, 36),
    new THREE.MeshStandardMaterial({ color: 0x26141d, roughness: 0.75, metalness: 0.15 })
  );
  pianoBaseDisc.rotation.x = -Math.PI / 2;
  pianoBaseDisc.position.set(-15.2, 0.01, -8.8);
  expGroup.add(pianoBaseDisc, pianoRug);

  // 4. 중앙 홀 입구 전방 원형 골드 웰컴 분수대 (pos: [0, 0, 8.5])
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0, 8.5);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.55, 24), darkMarbleMat);
  basin.position.y = 0.28;
  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.09, 12, 32), goldMat);
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.56;
  const waterPool = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.08, 24), waterMat);
  waterPool.position.y = 0.48;
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.35, 20), goldMat);
  tier1.position.y = 0.95;
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.3, 16), goldMat);
  tier2.position.y = 1.55;
  fountainGroup.add(basin, basinRim, waterPool, tier1, tier2);
  expGroup.add(fountainGroup);

  // 5. 천장 골드 네온 빔 라인
  [-9.5, 0, 9.5].forEach((bx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 32.0), warmNeonMat);
    beam.position.set(bx, 8.38, 0);
    expGroup.add(beam);
  });

  group.add(expGroup);
}

export function buildVipLoungeInterior(group) {
  buildDarkMarbleFloor(group);

  // 1. 중앙 듀얼 라운지 카펫
  addFloorZoneCarpet(group, { x: 0.2, z: -1.5, w: 9.2, d: 7.2, color: 0x33202a, borderColor: 0xfde047 });
  // 2. 좌측 확장 공연장 카펫
  addFloorZoneCarpet(group, { x: -17.0, z: -1.5, w: 6.4, d: 8.4, color: 0x3a101d, borderColor: 0xfde047 });
  // 3. 우측 당구대 존 카펫
  addFloorZoneCarpet(group, { x: 14.2, z: -2.5, w: 10.5, d: 7.2, color: 0x261d17, borderColor: 0xd4af37 });

  // 입구 동선 벨벳 차단봉
  addZoneDivider(group, -6.5, 11.0, -2.8, 11.0);
  addZoneDivider(group, 2.8, 11.0, 6.5, 11.0);

  // VIP 와인바 & 메인 간판 (뒷벽 z: -17.85 기준 정렬)
  buildVipLoungeBar(group);
  const sign = createZoneSign('AUREUM VIP LOUNGE', 'PRIVATE CONCIERGE & LIVE STAGE', '#fde047', 5.4, 1.3);
  sign.position.set(0, 5.8, -17.85);
  group.add(sign);

  // 포탈, 공연장 연출, 벽난로 불 효과, 확장 구조물, 랭킹 보드, 야경 뷰, 차량 쇼케이스
  buildVipLoungePortals(group);
  buildVipLoungeStage(group);
  addFireplaceFireEffects(group);
  addVipLoungeExpansionStructures(group);
  buildVipRankingScreen(group);
  buildVipWindowView(group);
  buildCarShowcase(group, [14.5, 0, 10.5]);
}
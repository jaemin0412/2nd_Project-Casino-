import * as THREE from 'three';

export function buildVipLoungeBar(group) {
  const barGroup = new THREE.Group();
  barGroup.name = 'vip-lounge-bar-renovated';

  // 1. 와인 진열장·냉장고 뒤 골드 백라이트 발광 패널 (z: -13.86)
  const backWallW = 12.2;
  const backWallH = 4.2;

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 512;
  glowCanvas.height = 256;
  const gCtx = glowCanvas.getContext('2d');
  const grad = gCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#4a3210');
  grad.addColorStop(0.5, '#d49b38');
  grad.addColorStop(1, '#3b240a');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 512, 256);

  // 선반 간접등 느낌의 가로 골드 라인
  gCtx.fillStyle = 'rgba(255, 236, 170, 0.7)';
  [45, 95, 145, 195].forEach((y) => gCtx.fillRect(0, y, 512, 5));

  const backGlowTex = new THREE.CanvasTexture(glowCanvas);
  backGlowTex.colorSpace = THREE.SRGBColorSpace;

  const backGlowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(backWallW, backWallH),
    new THREE.MeshBasicMaterial({ map: backGlowTex })
  );
  backGlowMesh.position.set(0, 2.2, -13.86);
  barGroup.add(backGlowMesh);

  // 골드 백라이트 외곽 프레임
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 });
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(backWallW + 0.2, 0.12, 0.18), frameMat);
  topFrame.position.set(0, 4.32, -13.8);
  barGroup.add(topFrame);

  // 2. 바 중앙에서 천장으로 뻗는 곡선 LED 리브 아치 (7줄)
  const ribOffsets = [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4];
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e });
  const darkRibMat = new THREE.MeshStandardMaterial({ color: 0x161218, metalness: 0.6, roughness: 0.35 });

  ribOffsets.forEach((ox, idx) => {
    const spread = ox * 1.9;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox * 0.45, 1.1, -13.2),
      new THREE.Vector3(ox * 0.65, 3.6, -12.9),
      new THREE.Vector3(ox * 1.15, 6.2, -11.6),
      new THREE.Vector3(spread, 7.65, -8.8),
      new THREE.Vector3(spread * 1.15, 7.85, -6.2),
    ]);

    // 어두운 구조 리브
    const bodyGeo = new THREE.TubeGeometry(curve, 32, 0.075, 8, false);
    const bodyMesh = new THREE.Mesh(bodyGeo, darkRibMat);
    barGroup.add(bodyMesh);

    // 앞쪽 발광 LED 튜브
    const ledCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox * 0.45, 1.1, -13.12),
      new THREE.Vector3(ox * 0.65, 3.6, -12.82),
      new THREE.Vector3(ox * 1.15, 6.12, -11.54),
      new THREE.Vector3(spread, 7.56, -8.8),
      new THREE.Vector3(spread * 1.15, 7.76, -6.2),
    ]);
    const ledGeo = new THREE.TubeGeometry(ledCurve, 32, 0.028, 6, false);
    // 중앙 3줄은 따뜻한 골드, 외곽은 로즈 골드 포인트
    const mat = idx === 0 || idx === ribOffsets.length - 1
      ? new THREE.MeshBasicMaterial({ color: 0xffb3c6 })
      : ledMat;
    barGroup.add(new THREE.Mesh(ledGeo, mat));
  });

  // 3. 바 카운터 본체 & 글로시 블랙 마블 상판 (z: -11.0)
  const counterBody = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 1.02, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x1c1412, roughness: 0.45, metalness: 0.3 })
  );
  counterBody.position.set(0, 0.51, -11.0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  barGroup.add(counterBody);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(6.9, 0.09, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x0d0d12, roughness: 0.12, metalness: 0.55 })
  );
  counterTop.position.set(0, 1.06, -11.0);
  barGroup.add(counterTop);

  // 상단·하단 이중 골드 LED 간접조명 바
  const upperLed = new THREE.Mesh(
    new THREE.BoxGeometry(6.62, 0.035, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  upperLed.position.set(0, 0.97, -10.59);
  barGroup.add(upperLed);

  const lowerLed = new THREE.Mesh(
    new THREE.BoxGeometry(6.62, 0.03, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  lowerLed.position.set(0, 0.08, -10.59);
  barGroup.add(lowerLed);

  // 골드 풋레일
  const footRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 6.4, 12),
    frameMat
  );
  footRail.rotation.z = Math.PI / 2;
  footRail.position.set(0, 0.22, -10.42);
  barGroup.add(footRail);

  // 4. 사각 골드 프레임 바 스툴 5석 (z: -10.0)
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x22161a, roughness: 0.5, metalness: 0.1 });
  [-2.4, -1.2, 0, 1.2, 2.4].forEach((x) => {
    const stool = new THREE.Group();

    // 사각 베이스 프레임
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.42), frameMat);
    base.position.y = 0.015;
    stool.add(base);

    // 4개 다리
    [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.74, 0.03), frameMat);
      leg.position.set(lx, 0.37, lz);
      stool.add(leg);
    });

    // 좌판 & 낮은 등받이
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.42), leatherMat);
    seat.position.y = 0.76;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.06), leatherMat);
    back.position.set(0, 0.9, 0.19);
    stool.add(seat, back);

    stool.position.set(x, 0, -10.0);
    barGroup.add(stool);
  });

  group.add(barGroup);
}
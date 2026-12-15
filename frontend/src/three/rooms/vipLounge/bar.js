import * as THREE from 'three';

export function buildVipLoungeBar(group) {
  const barGroup = new THREE.Group();
  barGroup.name = 'vip-lounge-bar-renovated';

  // 뒷벽(방 depth 36 기준 z = -18.0)에 밀착시키는 기준 Z 좌표
  const backPanelZ = -17.65;
  const counterZ = -14.6;
  const stoolZ = -13.45;

  // 1. 와인 진열장·냉장고 뒤 골드 백라이트 발광 패널 (뒷벽 밀착)
  const backWallW = 13.6;
  const backWallH = 4.4;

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

  gCtx.fillStyle = 'rgba(255, 236, 170, 0.7)';
  [45, 95, 145, 195].forEach((y) => gCtx.fillRect(0, y, 512, 5));

  const backGlowTex = new THREE.CanvasTexture(glowCanvas);
  backGlowTex.colorSpace = THREE.SRGBColorSpace;

  const backGlowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(backWallW, backWallH),
    new THREE.MeshBasicMaterial({ map: backGlowTex })
  );
  backGlowMesh.position.set(0, 2.2, backPanelZ);
  barGroup.add(backGlowMesh);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 });
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(backWallW + 0.2, 0.12, 0.18), frameMat);
  topFrame.position.set(0, 4.42, backPanelZ + 0.05);
  barGroup.add(topFrame);

  // 2. 천장으로 뻗던 곡선 네온 막대기(LED 리브) 제거됨

  // 3. 바 카운터 본체 & 마블 상판 (뒷벽 쪽으로 밀착)
  const counterBody = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.02, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x1c1412, roughness: 0.45, metalness: 0.3 })
  );
  counterBody.position.set(0, 0.51, counterZ);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  barGroup.add(counterBody);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(7.1, 0.09, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x0d0d12, roughness: 0.12, metalness: 0.55 })
  );
  counterTop.position.set(0, 1.06, counterZ);
  barGroup.add(counterTop);

  const upperLed = new THREE.Mesh(
    new THREE.BoxGeometry(6.82, 0.035, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  upperLed.position.set(0, 0.97, counterZ + 0.41);
  barGroup.add(upperLed);

  const lowerLed = new THREE.Mesh(
    new THREE.BoxGeometry(6.82, 0.03, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  lowerLed.position.set(0, 0.08, counterZ + 0.41);
  barGroup.add(lowerLed);

  const footRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 6.6, 12),
    frameMat
  );
  footRail.rotation.z = Math.PI / 2;
  footRail.position.set(0, 0.22, counterZ + 0.58);
  barGroup.add(footRail);

  // 4. 바 카운터 앞쪽 사각 골드 프레임 스툴 5석 (카운터 이동에 맞춰 z 정렬)
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x22161a, roughness: 0.5, metalness: 0.1 });
  [-2.7, -1.35, 0, 1.35, 2.7].forEach((x) => {
    const stool = new THREE.Group();

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.42), frameMat);
    base.position.y = 0.015;
    stool.add(base);

    [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.74, 0.03), frameMat);
      leg.position.set(lx, 0.37, lz);
      stool.add(leg);
    });

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.42), leatherMat);
    seat.position.y = 0.76;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.06), leatherMat);
    back.position.set(0, 0.9, 0.19);
    stool.add(seat, back);

    stool.position.set(x, 0, stoolZ);
    barGroup.add(stool);
  });

  group.add(barGroup);
}
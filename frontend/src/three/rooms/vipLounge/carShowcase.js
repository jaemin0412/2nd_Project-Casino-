import * as THREE from 'three';

/**
 * VIP 라운지 하이퍼카 전용 원형 턴테이블 + LED 언더글로우 + 상단 스포트라이트
 * @param {THREE.Group} group - VIP 라운지 그룹
 * @param {Array<number>} pos - 전시용 차량의 [x, y, z] 좌표
 */
export function buildCarShowcase(group, pos = [9.2, 0, 9.2]) {
  const showcase = new THREE.Group();
  showcase.name = 'vip-car-showcase';
  showcase.position.set(pos[0], 0, pos[2]);

  // 1. 다크 글로시 마블 원형 단상 (바닥 높이 0.16m)
  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x111218,
    roughness: 0.14,
    metalness: 0.65,
  });
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.16, 48), podiumMat);
  podium.position.y = 0.08;
  podium.receiveShadow = true;
  showcase.add(podium);

  // 2. 단상 외곽 로즈골드/골드 발광 LED 링 (Bloom 후처리와 결합해 은은하게 빛남)
  const ledRingMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
  const upperRing = new THREE.Mesh(new THREE.TorusGeometry(2.76, 0.032, 12, 64), ledRingMat);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 0.165;
  showcase.add(upperRing);

  const lowerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.96, 0.025, 12, 64),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = 0.02;
  showcase.add(lowerRing);

  // 3. 단상 중앙 은은한 반사 원판
  const centerPlate = new THREE.Mesh(
    new THREE.CircleGeometry(2.55, 48),
    new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.08, metalness: 0.85 })
  );
  centerPlate.rotation.x = -Math.PI / 2;
  centerPlate.position.y = 0.162;
  centerPlate.receiveShadow = true;
  showcase.add(centerPlate);

  // 4. 천장 전용 스포트라이트 (차량 차체에 반사광 강조)
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0.6, 0);
  showcase.add(spotTarget);

  const spotLight = new THREE.SpotLight(0xfff1d6, 95, 14, Math.PI / 4.2, 0.55, 1.4);
  spotLight.position.set(0, 6.2, 0);
  spotLight.target = spotTarget;
  showcase.add(spotLight);

  // 5. 하이퍼카 제원 안내 스탠드 (단상 전방 좌측)
  const specCanvas = document.createElement('canvas');
  specCanvas.width = 512;
  specCanvas.height = 256;
  const sCtx = specCanvas.getContext('2d');

  sCtx.fillStyle = 'rgba(12, 14, 20, 0.94)';
  sCtx.fillRect(0, 0, 512, 256);
  sCtx.strokeStyle = '#d4af37';
  sCtx.lineWidth = 6;
  sCtx.strokeRect(8, 8, 496, 240);

  sCtx.fillStyle = '#fde047';
  sCtx.font = 'bold 26px sans-serif';
  sCtx.textAlign = 'center';
  sCtx.fillText('AUREUM EDITION HYPERCAR', 256, 56);

  sCtx.fillStyle = '#e2e8f0';
  sCtx.font = '600 20px sans-serif';
  sCtx.fillText('V12 6.5L NATURALLY ASPIRATED · 780 HP', 256, 114);
  sCtx.fillText('0-100 KM/H : 2.8s  |  TOP SPEED : 355 KM/H', 256, 158);

  sCtx.fillStyle = '#f5d78e';
  sCtx.font = 'bold 18px sans-serif';
  sCtx.fillText('VIP SEASON #1 PRIZE · PRESS E FOR INFO', 256, 212);

  const specTex = new THREE.CanvasTexture(specCanvas);
  specTex.colorSpace = THREE.SRGBColorSpace;

  const standGroup = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.95, 12), poleMat);
  pole.position.y = 0.475;
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 16), poleMat);
  basePlate.position.y = 0.02;

  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.58),
    new THREE.MeshBasicMaterial({ map: specTex, side: THREE.DoubleSide })
  );
  board.position.set(0, 1.05, 0);
  board.rotation.x = -0.35;

  standGroup.add(pole, basePlate, board);
  standGroup.position.set(-2.45, 0, -2.05);
  standGroup.rotation.y = Math.PI * 0.72;
  showcase.add(standGroup);

  group.add(showcase);
}
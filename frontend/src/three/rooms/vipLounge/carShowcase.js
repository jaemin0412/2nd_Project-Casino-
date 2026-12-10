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

  group.add(showcase);
}
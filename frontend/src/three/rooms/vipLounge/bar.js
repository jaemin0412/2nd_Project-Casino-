import * as THREE from 'three';

export function buildVipLoungeBar(group) {
  const barGroup = new THREE.Group();

  // 바 카운터 본체 (z: -11.0)
  const counterBody = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.02, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x1a1418, roughness: 0.55, metalness: 0.2 })
  );
  counterBody.position.set(0, 0.51, -11.0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  barGroup.add(counterBody);

  // 바 카운터 상판 (y: 1.10)
  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(5.9, 0.08, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.2, metalness: 0.4 })
  );
  counterTop.position.set(0, 1.06, -11.0);
  barGroup.add(counterTop);

  // 골드 LED 간접조명 바
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(5.62, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  ledStrip.position.set(0, 0.96, -10.62);
  barGroup.add(ledStrip);

  // 바 스툴 3석
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x4a1525, roughness: 0.8 });
  [-1.6, 0, 1.6].forEach((x) => {
    const stool = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 16), goldMat);
    base.position.y = 0.025;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 12), goldMat);
    stem.position.y = 0.38;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.1, 16), velvetMat);
    cushion.position.y = 0.76;
    stool.add(base, stem, cushion);
    stool.position.set(x, 0, -10.0);
    barGroup.add(stool);
  });

  group.add(barGroup);
}
import * as THREE from 'three';
import { createZoneSign } from '../../common/roomHelpers';

export function buildLobbyStairs(group, walkableMeshes) {
  const stairGroup = new THREE.Group();
    const stepCount = 16;
    const stairWidth = 3.0;
    const stepDepth = 0.5;
    const stepHeight = 0.22;
    const startX = 11.5;
    const startZ = 5.0;

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0x1e1820, roughness: 0.4, metalness: 0.2 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0x6b111b, roughness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.25 });

    for (let i = 0; i < stepCount; i++) {
      const h = (i + 1) * stepHeight;
      const z = startZ + i * stepDepth + stepDepth / 2;

      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, h, stepDepth), marbleMat);
      stepMesh.position.set(startX, h / 2, z);
      stepMesh.receiveShadow = true;
      stairGroup.add(stepMesh);

      const runner = new THREE.Mesh(new THREE.BoxGeometry(stairWidth - 0.6, 0.03, stepDepth + 0.01), carpetMat);
      runner.position.set(startX, h + 0.015, z);
      stairGroup.add(runner);

      const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, 0.03, 0.04), goldMat);
      goldEdge.position.set(startX, h + 0.015, z - stepDepth / 2 + 0.02);
      stairGroup.add(goldEdge);
    }

    // 계단 끝단(2층 진입부) 어두운 아치 프레임
    const topZ = startZ + stepCount * stepDepth;
    const topH = stepCount * stepHeight;
    const darkPortalWall = new THREE.Mesh(
      new THREE.PlaneGeometry(stairWidth + 0.1, 3.6),
      new THREE.MeshBasicMaterial({ color: 0x050508 })
    );
    darkPortalWall.position.set(startX, topH + 1.8, topZ - 0.05);
    darkPortalWall.rotation.y = Math.PI;
    stairGroup.add(darkPortalWall);

    // 계단 좌측 골드 난간
    const totalLen = stepCount * stepDepth;
    const slopeLen = Math.hypot(totalLen, topH);
    const slopeAngle = Math.atan2(topH, totalLen);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, slopeLen), goldMat);
    rail.position.set(startX - stairWidth / 2 + 0.05, topH / 2 + 0.95, startZ + totalLen / 2);
    rail.rotation.x = -slopeAngle;
    stairGroup.add(rail);

    // 계단 입구 상단 2F VIP 안내 간판
    const vipStairSign = createZoneSign('2F VIP LOUNGE', 'WALK UP THE STAIRS', '#fde047', 3.4, 0.9);
    vipStairSign.position.set(startX, 3.8, startZ - 0.1);
    vipStairSign.rotation.y = Math.PI;
    stairGroup.add(vipStairSign);

    // 부드러운 보행을 위한 투명 경사면 (walkableMeshes에 등록)
    const rampGeo = new THREE.PlaneGeometry(stairWidth, slopeLen);
    const rampMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    const rampMesh = new THREE.Mesh(rampGeo, rampMat);
    rampMesh.position.set(startX, topH / 2, startZ + totalLen / 2);
    rampMesh.rotation.x = -Math.PI / 2 - slopeAngle;
    stairGroup.add(rampMesh);
    if (walkableMeshes) walkableMeshes.push(rampMesh);

    // 계단 좌측 면 충돌 차단벽 (바닥에서 측면 진입 방지 + 계단 위 난간 추락 방지)
    const sideCollider = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, topH + 1.2, totalLen - 0.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    sideCollider.position.set(
      startX - stairWidth / 2 - 0.04,
      (topH + 1.2) / 2,
      startZ + totalLen / 2 + 0.1
    );
    sideCollider.userData.forceCollider = true;
    stairGroup.add(sideCollider);

    group.add(stairGroup);

}

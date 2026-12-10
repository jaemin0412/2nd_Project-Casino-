import * as THREE from 'three';

/**
 * 로드된 NPC 그룹에 자동 움직임(idle / patrol) 부여
 * @param {THREE.Object3D} modelGroup - 로드된 GLB 루트 그룹
 * @param {Object} animConfig - { type: 'idle' | 'patrol', points?: [[x,z], ...], speed?: number }
 */
export function attachNpcMotion(modelGroup, animConfig) {
  if (!modelGroup || !animConfig) return;

  // onBeforeRender는 Mesh에서만 호출되므로 내부 첫 번째 Mesh에 훅을 건다
  let anchorMesh = null;
  modelGroup.traverse((child) => {
    if (!anchorMesh && child.isMesh) anchorMesh = child;
  });
  if (!anchorMesh) return;

  const baseY = modelGroup.position.y;
  const baseRotY = modelGroup.rotation.y;
  const phase = Math.random() * Math.PI * 2; // NPC마다 움직임 박자 다르게

  let lastTime = performance.now() * 0.001;
  let wpIndex = 0;

  const prevOnBeforeRender = anchorMesh.onBeforeRender;
  anchorMesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (prevOnBeforeRender) prevOnBeforeRender.call(this, renderer, scene, camera, geometry, material, group);

    const now = performance.now() * 0.001;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;

    if (animConfig.type === 'idle') {
      // 제자리 숨쉬기(미세 상하) + 천천히 좌우 둘러보기
      modelGroup.position.y = baseY + Math.sin(now * 2.2 + phase) * 0.018;
      modelGroup.rotation.y = baseRotY + Math.sin(now * 0.7 + phase) * 0.18;
    } else if (animConfig.type === 'patrol' && animConfig.points?.length >= 2) {
      const speed = animConfig.speed ?? 1.1;
      const target = animConfig.points[wpIndex];
      const dx = target[0] - modelGroup.position.x;
      const dz = target[1] - modelGroup.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.15) {
        wpIndex = (wpIndex + 1) % animConfig.points.length;
      } else {
        const step = Math.min(speed * dt, dist);
        modelGroup.position.x += (dx / dist) * step;
        modelGroup.position.z += (dz / dist) * step;

        // 이동 방향으로 부드럽게 회전
        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - modelGroup.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        modelGroup.rotation.y += diff * Math.min(dt * 5, 1);

        // 걸을 때 자연스러운 상하 바운스
        modelGroup.position.y = baseY + Math.abs(Math.sin(now * 6.5 + phase)) * 0.045;
      }
    } else if (animConfig.type === 'spin') {
      // 전시용 차량 등 턴테이블 천천히 회전
      const speed = animConfig.speed ?? 0.28;
      modelGroup.rotation.y += speed * dt;
    }

    
  };
}

// 기존 CasinoScene.vue 호환용 (에러 방지)
export function collectRoomNpcs() {
  return [];
}

export function updateRoomNpcs() {}
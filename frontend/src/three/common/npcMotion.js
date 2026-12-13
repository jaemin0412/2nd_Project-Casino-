import * as THREE from 'three';

export function attachNpcMotion(modelGroup, animConfig) {
  if (!modelGroup || !animConfig) return;

  let anchorMesh = null;
  modelGroup.traverse((child) => {
    if (!anchorMesh && child.isMesh) anchorMesh = child;
  });
  if (!anchorMesh) return;

  const baseY = modelGroup.position.y;
  const baseRotY = modelGroup.rotation.y;
  const phase = Math.random() * Math.PI * 2;

  let mixer = null;
  let motionAction = null;
  if (modelGroup.animations?.length > 0) {
    const rawClip = modelGroup.animations.find((c) => c.tracks?.length > 0);
    if (rawClip) {
      const clip = rawClip.clone();
      // 루트 본 위치 트랙 제거 (월드 좌표 이동과 겹쳐 끝 지점/루프에서 순간이동하는 현상 방지)
      clip.tracks = clip.tracks.filter(
        (tr) => !tr.name.endsWith('.position') || !/(hips|armature)/i.test(tr.name)
      );
      mixer = new THREE.AnimationMixer(modelGroup);
      motionAction = mixer.clipAction(clip);
      motionAction.setLoop(THREE.LoopRepeat, Infinity);
      motionAction.play();
    }
  }

  let lastTime = performance.now() * 0.001;
  let wpIndex = 0;

  const prevOnBeforeRender = anchorMesh.onBeforeRender;
  anchorMesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (prevOnBeforeRender) prevOnBeforeRender.call(this, renderer, scene, camera, geometry, material, group);

    const now = performance.now() * 0.001;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;

    if (animConfig.type === 'idle') {
      modelGroup.position.y = baseY + Math.sin(now * 2.2 + phase) * 0.018;
      modelGroup.rotation.y = baseRotY + Math.sin(now * 0.7 + phase) * 0.18;
      if (motionAction) motionAction.paused = true;
    } else if (animConfig.type === 'patrol' && animConfig.points?.length >= 2) {
      if (motionAction) motionAction.paused = false;

      const speed = animConfig.speed ?? 0.9;
      const target = animConfig.points[wpIndex];
      const dx = target[0] - modelGroup.position.x;
      const dz = target[1] - modelGroup.position.z;
      const dist = Math.hypot(dx, dz);

      // 중앙 분수대 및 대형 진열대(향수/쥬얼리/레더) 원형 충돌 회피
        const obstacles = [
          { x: -3.4, z: 8.5, r: 1.75 },   // 좌측 가죽 진열대
          { x: 3.4, z: 8.5, r: 1.75 },    // 우측 향수 진열대
          { x: -4.6, z: 16.4, r: 1.65 },  // 문 앞 쥬얼리 진열대 1
          { x: 4.6, z: 16.4, r: 1.65 },   // 문 앞 쥬얼리 진열대 2
        ];

        for (const obs of obstacles) {
          const dx = modelGroup.position.x - obs.x;
          const dz = modelGroup.position.z - obs.z;
          const dist = Math.hypot(dx, dz);
          if (dist < obs.r) {
            const angle = dist > 0.0001 ? Math.atan2(dz, dx) : Math.PI / 2;
            modelGroup.position.x = obs.x + Math.cos(angle) * obs.r;
            modelGroup.position.z = obs.z + Math.sin(angle) * obs.r;
          }
        }

        // 와인바 카운터 & 바 스툴 구역 침범 방지
        if (
          modelGroup.position.x > -4.4 &&
          modelGroup.position.x < 4.4 &&
          modelGroup.position.z > -14.5 &&
          modelGroup.position.z < -10.3
        ) {
          modelGroup.position.z = -10.15;
        }

      // 전시용차 [10.4, 8.8] 구역 침범 방지 (안전 반경 밖으로 밀어냄)
        const carX = 10.4;
        const carZ = 8.8;
        const minCarRadius = 2.9;
        const cdx = modelGroup.position.x - carX;
        const cdz = modelGroup.position.z - carZ;
        const cDist = Math.hypot(cdx, cdz);
        if (cDist < minCarRadius) {
          const pushAngle = cDist > 0.0001 ? Math.atan2(cdz, cdx) : Math.PI;
          modelGroup.position.x = carX + Math.cos(pushAngle) * minCarRadius;
          modelGroup.position.z = carZ + Math.sin(pushAngle) * minCarRadius;
        }

      if (dist < 0.15) {
        wpIndex = (wpIndex + 1) % animConfig.points.length;
      } else {
        const step = Math.min(speed * dt, dist);
        modelGroup.position.x += (dx / dist) * step;
        modelGroup.position.z += (dz / dist) * step;

        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - modelGroup.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        modelGroup.rotation.y += diff * Math.min(dt * 5, 1);

        // 내장 애니메이션이 없을 때만 상하 바운스 보조
        if (!motionAction) {
          modelGroup.position.y = baseY + Math.abs(Math.sin(now * 6.5 + phase)) * 0.045;
        }
      }
    } else if (animConfig.type === 'spin') {
      const speed = animConfig.speed ?? 0.28;
      modelGroup.rotation.y += speed * dt;
    }

    if (mixer) {
      mixer.update(dt);
    }
  };
}

export function collectRoomNpcs() {
  return [];
}

export function updateRoomNpcs() {}
import * as THREE from 'three';

function pushBoxXZ(pos, minX, maxX, minZ, maxZ, radius) {
  const eMinX = minX - radius;
  const eMaxX = maxX + radius;
  const eMinZ = minZ - radius;
  const eMaxZ = maxZ + radius;

  if (pos.x > eMinX && pos.x < eMaxX && pos.z > eMinZ && pos.z < eMaxZ) {
    const dLeft = pos.x - eMinX;
    const dRight = eMaxX - pos.x;
    const dTop = pos.z - eMinZ;
    const dBottom = eMaxZ - pos.z;
    const minOverlap = Math.min(dLeft, dRight, dTop, dBottom);

    if (minOverlap === dLeft) pos.x = eMinX;
    else if (minOverlap === dRight) pos.x = eMaxX;
    else if (minOverlap === dTop) pos.z = eMinZ;
    else pos.z = eMaxZ;
  }
}

function pushCircleXZ(pos, cx, cz, obsR, radius) {
  const minD = obsR + radius;
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const dist = Math.hypot(dx, dz);

  if (dist < minD) {
    const angle = dist > 0.0001 ? Math.atan2(dz, dx) : 0;
    pos.x = cx + Math.cos(angle) * minD;
    pos.z = cz + Math.sin(angle) * minD;
  }
}

function clampNpcToRoomObstacles(pos, roomId, radius = 0.42) {
  // entrance-room 구조물 충돌 영역 (classicalDecor.js / interior.js / models.js 기준)
  if (!roomId || roomId === 'entrance-room') {
    // 1. 외곽 벽
    pos.x = Math.max(-7.1 + radius, Math.min(7.1 - radius, pos.x));
    pos.z = Math.max(-13.6 + radius, Math.min(14.3 - radius, pos.z));

    // 2. 발렛 슈퍼카 2대 ([-5.5, 7.6], [5.5, 7.6])
    pushBoxXZ(pos, -7.1, -3.9, 5.1, 10.1, radius);
    pushBoxXZ(pos, 3.9, 7.1, 5.1, 10.1, radius);

    // 3. 우측 웰컴 체크인 데스크 ([5.4, -1.5], 1.48 x 4.18)
    pushBoxXZ(pos, 4.65, 6.15, -3.6, 0.6, radius);

    // 4. 레드카펫 벨벳 차단봉 (x = ±2.5, z: -9.5 ~ 9.5)
    pushBoxXZ(pos, -2.62, -2.38, -9.5, 9.5, radius);
    pushBoxXZ(pos, 2.38, 2.62, -9.5, 9.5, radius);

    // 5. 화로 기둥 6기 (x = ±3.2, z = 10.5, 2.5, -5.5)
    [10.5, 2.5, -5.5].forEach((z) => {
      pushCircleXZ(pos, -3.2, z, 0.58, radius);
      pushCircleXZ(pos, 3.2, z, 0.58, radius);
    });

    // 6. 통로 열주 기둥 (좌측 z = -3.0 제외)
    [-9.0, -3.0, 3.0, 9.0].forEach((z) => {
      if (z !== -3.0) pushCircleXZ(pos, -7.25, z, 0.6, radius);
      pushCircleXZ(pos, 7.25, z, 0.6, radius);
    });
  }
}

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
    const rawClip =
      (animConfig.clipName &&
        modelGroup.animations.find(
          (c) => c.name === animConfig.clipName && c.tracks?.length > 0
        )) ||
      modelGroup.animations.find((c) => c.tracks?.length > 0);

    if (rawClip) {
      const clip = rawClip.clone();
      clip.tracks = clip.tracks.filter(
        (tr) => !tr.name.endsWith('.position') || !/(hips|armature)/i.test(tr.name)
      );
      mixer = new THREE.AnimationMixer(modelGroup);
      motionAction = mixer.clipAction(clip);
      motionAction.setLoop(THREE.LoopRepeat, Infinity);
      motionAction.enabled = true;
      motionAction.paused = false;
      motionAction.play();
    }
  }

  let lastTime = performance.now() * 0.001;
  let wpIndex = 0;

  const patrolPoints = Array.isArray(animConfig.points)
    ? animConfig.points
    : Array.isArray(animConfig.waypoints)
      ? animConfig.waypoints
      : null;

  const isPatrol =
    (animConfig.type === 'patrol' || animConfig.type === 'walk') &&
    patrolPoints &&
    patrolPoints.length >= 2;

  const prevOnBeforeRender = anchorMesh.onBeforeRender;
  anchorMesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    if (prevOnBeforeRender) {
      prevOnBeforeRender.call(this, renderer, scene, camera, geometry, material, group);
    }

    const now = performance.now() * 0.001;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;

    if (motionAction) {
      motionAction.paused = false;
    }

    if (isPatrol) {
      const speed = animConfig.speed ?? 1.0;
      const target = patrolPoints[wpIndex];
      const dx = target[0] - modelGroup.position.x;
      const dz = target[1] - modelGroup.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.18) {
        wpIndex = (wpIndex + 1) % patrolPoints.length;
      } else {
        const step = Math.min(speed * dt, dist);
        const prevX = modelGroup.position.x;
        const prevZ = modelGroup.position.z;

        modelGroup.position.x += (dx / dist) * step;
        modelGroup.position.z += (dz / dist) * step;

        const roomId = modelGroup.parent?.name || scene?.name || 'entrance-room';
        clampNpcToRoomObstacles(modelGroup.position, roomId, 0.42);

        const actualDx = modelGroup.position.x - prevX;
        const actualDz = modelGroup.position.z - prevZ;
        const moveAngleDx = Math.hypot(actualDx, actualDz) > 0.0001 ? actualDx : dx;
        const moveAngleDz = Math.hypot(actualDx, actualDz) > 0.0001 ? actualDz : dz;

        const targetAngle = Math.atan2(moveAngleDx, moveAngleDz);
        let diff = targetAngle - modelGroup.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        modelGroup.rotation.y += diff * Math.min(dt * 6, 1);
      }
      modelGroup.position.y = baseY;
    } else if (animConfig.type === 'spin') {
      const speed = animConfig.speed ?? 0.28;
      modelGroup.rotation.y += speed * dt;
      modelGroup.position.y = baseY;
    } else {
      modelGroup.position.y = baseY + Math.sin(now * 2.0 + phase) * 0.012;
      modelGroup.rotation.y = baseRotY + Math.sin(now * 0.65 + phase) * 0.12;
    }

    if (mixer && dt > 0) {
      mixer.update(dt);
    }
  };
}

export function collectRoomNpcs() {
  return [];
}

export function updateRoomNpcs() {}
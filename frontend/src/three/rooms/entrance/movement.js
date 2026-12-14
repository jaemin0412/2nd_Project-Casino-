export const entranceMovement = {
  spawnPos: [0, 1.7, 12.8],
  spawnLookAt: [0, 2.0, -14.0],
  returnSpawns: {
    'lobby-room': { pos: [0, 1.7, -12.0], lookAt: [0, 1.7, 6.0] },
  },
  resolveCollision: resolveEntranceCollision,
};

// 사각 박스(AABB) 충돌 보정
function pushOutBox(pos, minX, maxX, minZ, maxZ, radius) {
  const eMinX = minX - radius;
  const eMaxX = maxX + radius;
  const eMinZ = minZ - radius;
  const eMaxZ = maxZ + radius;

  if (pos.x > eMinX && pos.x < eMaxX && pos.z > eMinZ && pos.z < eMaxZ) {
    const overlapLeft = pos.x - eMinX;
    const overlapRight = eMaxX - pos.x;
    const overlapTop = pos.z - eMinZ;
    const overlapBottom = eMaxZ - pos.z;

    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
    if (minOverlap === overlapLeft) pos.x = eMinX;
    else if (minOverlap === overlapRight) pos.x = eMaxX;
    else if (minOverlap === overlapTop) pos.z = eMinZ;
    else pos.z = eMaxZ;
  }
}

// 원형 기둥(Cylinder/Circle) 충돌 보정
function pushOutCircle(pos, cx, cz, obsRadius, radius) {
  const minDist = obsRadius + radius;
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const dist = Math.hypot(dx, dz);

  if (dist < minDist) {
    const angle = dist > 0.0001 ? Math.atan2(dz, dx) : 0;
    pos.x = cx + Math.cos(angle) * minDist;
    pos.z = cz + Math.sin(angle) * minDist;
  }
}

/**
 * entrance-room 구조물 충돌 방지 (플레이어 & NPC 공용)
 * @param {{ x: number, z: number }} pos - 이동된 현재 좌표 객체 (THREE.Vector3 등)
 * @param {number} radius - 캐릭터 충돌 반지름 (기본 0.45)
 */
export function resolveEntranceCollision(pos, radius = 0.45) {
  // 1. 외곽 벽 경계 클램프 (방 크기 16 x 30)
  pos.x = Math.max(-7.1 + radius, Math.min(7.1 - radius, pos.x));
  pos.z = Math.max(-13.6 + radius, Math.min(14.3 - radius, pos.z));

  // 2. 발렛파킹 슈퍼카 2대 ([-5.5, 7.6], [5.5, 7.6])
  pushOutBox(pos, -7.1, -3.9, 5.1, 10.1, radius);
  pushOutBox(pos, 3.9, 7.1, 5.1, 10.1, radius);

  // 3. 우측 웰컴 체크인 리셉션 데스크 ([5.4, -1.5], 크기 1.48 x 4.18)
  pushOutBox(pos, 4.65, 6.15, -3.6, 0.6, radius);

  // 4. 레드카펫 벨벳 파티션 펜스 2줄 (x = ±2.5, z: -9.5 ~ 9.5)
  pushOutBox(pos, -2.62, -2.38, -9.5, 9.5, radius);
  pushOutBox(pos, 2.38, 2.62, -9.5, 9.5, radius);

  // 5. 화로(파이어 볼) 석조 기둥 6기 (x = ±3.2, z = 10.5, 2.5, -5.5)
  [10.5, 2.5, -5.5].forEach((z) => {
    pushOutCircle(pos, -3.2, z, 0.58, radius);
    pushOutCircle(pos, 3.2, z, 0.58, radius);
  });

  // 6. 통로 열주 기둥 (좌측 z = -3.0 제외)
  [-9.0, -3.0, 3.0, 9.0].forEach((z) => {
    if (z !== -3.0) {
      pushOutCircle(pos, -7.25, z, 0.6, radius);
    }
    pushOutCircle(pos, 7.25, z, 0.6, radius);
  });

  // 7. 정면 파사드 기둥 4기
  [-6.2, -2.9, 2.9, 6.2].forEach((cx) => {
    pushOutCircle(pos, cx, -14.15, 0.6, radius);
  });

  return pos;
}
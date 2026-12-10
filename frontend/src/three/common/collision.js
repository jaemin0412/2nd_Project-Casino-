import * as THREE from 'three';

const PLAYER_RADIUS = 0.42;

/**
 * 방 안의 정적 사물(기둥, 차량, 가구)과 동적 NPC 충돌체를 자동 수집
 */
export function collectRoomColliders(roomGroup, walkableMeshes = [], roomConfig = {}) {
  const staticBoxes = [];
  const dynamicNpcs = [];

  const walkableSet = new Set(walkableMeshes);
  const roomW = roomConfig.size?.width ?? 32;
  const roomD = roomConfig.size?.depth ?? 28;
  const portals = (roomConfig.interactables || []).filter((z) => z.type === 'portal');

  roomGroup.updateMatrixWorld(true);

  const isNearPortal = (cx, cz) =>
    portals.some((p) => Math.hypot(cx - p.pos[0], cz - p.pos[2]) < 1.8);

  const addMeshBox = (box) => {
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // 바닥/카펫/천장/간판/외벽 제외
    if (box.max.y < 0.28 || box.min.y > 1.85) return;
    if (size.x > roomW * 0.72 || size.z > roomD * 0.72) return;
    if (size.x < 0.14 || size.z < 0.14) return;
    if (isNearPortal(center.x, center.z)) return;

    staticBoxes.push({
      minX: box.min.x,
      maxX: box.max.x,
      minZ: box.min.z,
      maxZ: box.max.z,
    });
  };

  const visit = (obj) => {
    if (!obj.visible) return;

    // 1. 로드된 GLB 모델 처리 (차량, 가구, NPC 등)
    if (obj.userData?.isCachedModel) {
      if (obj.userData.isNpc) {
        dynamicNpcs.push({ object: obj, radius: 0.42 });
        return;
      }

      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      // 바닥 장식(낮음)이나 천장 샹들리에(높음)는 충돌 제외
      if (box.max.y < 0.28 || box.min.y > 1.85) return;
      if (size.x < 0.15 && size.z < 0.15) return;

      // 살짝 안쪽으로 줄여 자연스럽게 가까이 다가갈 수 있게 보정
      const pad = 0.08;
      staticBoxes.push({
        minX: box.min.x + pad,
        maxX: box.max.x - pad,
        minZ: box.min.z + pad,
        maxZ: box.max.z - pad,
      });
      return;
    }

    // 2. 절차적 메쉬 처리 (기둥, 바 카운터, 화단, 선베드 등)
    if (obj.isMesh && !walkableSet.has(obj)) {
      if (obj.isInstancedMesh) {
        // 같은 메쉬를 공유해도 각 인스턴스의 충돌 범위는 따로 계산합니다.
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        const matrix = new THREE.Matrix4();
        const box = new THREE.Box3();
        for (let index = 0; index < obj.count; index++) {
          obj.getMatrixAt(index, matrix);
          matrix.premultiply(obj.matrixWorld);
          box.copy(obj.geometry.boundingBox).applyMatrix4(matrix);
          addMeshBox(box);
        }
      } else {
        addMeshBox(new THREE.Box3().setFromObject(obj));
      }
      return;
    }

    for (const child of obj.children) {
      visit(child);
    }
  };

  visit(roomGroup);
  return { staticBoxes, dynamicNpcs };
}

/**
 * 플레이어(카메라) 위치를 충돌체 바깥으로 부드럽게 밀어냄 (슬라이딩 이동)
 */
export function resolvePlayerCollision(position, colliders) {
  if (!colliders) return;
  const { staticBoxes, dynamicNpcs } = colliders;

  // 1. 정적 사물 (AABB vs 원형 플레이어)
  for (let i = 0; i < staticBoxes.length; i++) {
    const b = staticBoxes[i];
    const closestX = THREE.MathUtils.clamp(position.x, b.minX, b.maxX);
    const closestZ = THREE.MathUtils.clamp(position.z, b.minZ, b.maxZ);

    const dx = position.x - closestX;
    const dz = position.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const overlap = PLAYER_RADIUS - dist;
        position.x += (dx / dist) * overlap;
        position.z += (dz / dist) * overlap;
      } else {
        // 박스 내부에 완전히 들어갔을 때 가장 가까운 면으로 탈출
        const leftPen = position.x - b.minX;
        const rightPen = b.maxX - position.x;
        const topPen = position.z - b.minZ;
        const botPen = b.maxZ - position.z;
        const minPen = Math.min(leftPen, rightPen, topPen, botPen);
        if (minPen === leftPen) position.x = b.minX - PLAYER_RADIUS;
        else if (minPen === rightPen) position.x = b.maxX + PLAYER_RADIUS;
        else if (minPen === topPen) position.z = b.minZ - PLAYER_RADIUS;
        else position.z = b.maxZ + PLAYER_RADIUS;
      }
    }
  }

  // 2. 동적 NPC (원형 vs 원형)
  for (let i = 0; i < dynamicNpcs.length; i++) {
    const npc = dynamicNpcs[i];
    const minDist = PLAYER_RADIUS + npc.radius;
    const dx = position.x - npc.object.position.x;
    const dz = position.z - npc.object.position.z;
    const distSq = dx * dx + dz * dz;

    if (distSq < minDist * minDist && distSq > 0.00001) {
      const dist = Math.sqrt(distSq);
      const overlap = minDist - dist;
      position.x += (dx / dist) * overlap;
      position.z += (dz / dist) * overlap;
    }
  }
}

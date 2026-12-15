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
  const stairPortals = roomConfig.stairPortals || [];

  roomGroup.updateMatrixWorld(true);

  const elevatedWalkableBoxes = [];
  for (const wm of walkableMeshes) {
    const wBox = new THREE.Box3().setFromObject(wm);
    if (wBox.max.y > 0.15) {
      elevatedWalkableBoxes.push({
        minX: wBox.min.x - 0.25,
        maxX: wBox.max.x + 0.25,
        minZ: wBox.min.z - 0.35,
        maxZ: wBox.max.z + 0.35,
      });
    }
  }

  const isNearPortal = (cx, cz) =>
    portals.some((p) => Math.hypot(cx - p.pos[0], cz - p.pos[2]) < 1.8);

  const isInStairZone = (cx, cz) => {
    for (const eb of elevatedWalkableBoxes) {
      if (cx >= eb.minX && cx <= eb.maxX && cz >= eb.minZ && cz <= eb.maxZ) {
        return true;
      }
    }
    for (const sp of stairPortals) {
      const minZ = Math.min(sp.startZ, sp.triggerZ) - 2.0;
      const maxZ = Math.max(sp.startZ, sp.triggerZ) + 2.0;
      if (cx >= sp.minX - 0.3 && cx <= sp.maxX + 0.3 && cz >= minZ && cz <= maxZ) {
        return true;
      }
    }
    return false;
  };

  const visit = (obj) => {
    if (obj.userData?.ignoreCollision) return;
    if (!obj.visible && !obj.userData?.forceCollider) return;

    if (obj.isMesh && obj.userData?.forceCollider) {
      const box = new THREE.Box3().setFromObject(obj);
      staticBoxes.push({
        minX: box.min.x,
        maxX: box.max.x,
        minZ: box.min.z,
        maxZ: box.max.z,
      });
      return;
    }

    // InstancedMesh 묶음: 개별 인스턴스(의자, 테이블, 소품 등)별 월드 박스 생성
    if (obj.isInstancedMesh && obj.geometry) {
      if (!obj.geometry.boundingBox) {
        obj.geometry.computeBoundingBox();
      }
      const localBox = obj.geometry.boundingBox;
      if (!localBox || localBox.isEmpty()) return;

      const instanceMatrix = new THREE.Matrix4();
      const worldMatrix = new THREE.Matrix4();
      const worldBox = new THREE.Box3();
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();

      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, instanceMatrix);
        worldMatrix.multiplyMatrices(obj.matrixWorld, instanceMatrix);
        worldBox.copy(localBox).applyMatrix4(worldMatrix);
        worldBox.getSize(size);
        worldBox.getCenter(center);

        // 바닥·평면성 장식만 제외하고 의자·바스툴 등 가구는 포함
        if (worldBox.max.y < 0.2) continue;
        if (size.y < 0.2) continue;
        if (size.x > roomW * 0.75 || size.z > roomD * 0.75) continue;
        if (size.x < 0.12 && size.z < 0.12) continue;
        if (isNearPortal(center.x, center.z)) continue;
        if (isInStairZone(center.x, center.z)) continue;

        const pad = 0.04;
        staticBoxes.push({
          minY: worldBox.min.y,
          maxY: worldBox.max.y,
          minX: worldBox.min.x - pad,
          maxX: worldBox.max.x + pad,
          minZ: worldBox.min.z - pad,
          maxZ: worldBox.max.z + pad,
        });
      }
      return;
    }

    // 1. 로드된 GLB 모델 처리 (차량, 가구, NPC 등)
    if (obj.userData?.isCachedModel) {
      if (obj.userData.isNpc) {
        const bodyBox = new THREE.Box3().setFromObject(obj);
        dynamicNpcs.push({
          object: obj,
          radius: 0.42,
          minYOffset: bodyBox.min.y - obj.position.y,
          maxYOffset: bodyBox.max.y - obj.position.y,
        });
        return;
      }

      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());

      if (box.max.y < 0.28) return;
      if (size.x < 0.15 && size.z < 0.15) return;

      const pad = 0.04;
      staticBoxes.push({
        minY: box.min.y,
        maxY: box.max.y,
        minX: box.min.x - pad,
        maxX: box.max.x + pad,
        minZ: box.min.z - pad,
        maxZ: box.max.z + pad,
      });
      return;
    }

    // 2. 절차적 메쉬 처리 (기둥, 바 카운터, 화단, 선베드 등)
    if (obj.isMesh && !walkableSet.has(obj)) {
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      if (box.max.y < 0.28) return;
      if (size.y < 0.35) return;
      if (size.x > roomW * 0.72 || size.z > roomD * 0.72) return;
      if (size.x < 0.14 || size.z < 0.14) return;
      if (isNearPortal(center.x, center.z)) return;
      if (isInStairZone(center.x, center.z)) return;

      staticBoxes.push({
        minY: box.min.y,
        maxY: box.max.y,
        minX: box.min.x,
        maxX: box.max.x,
        minZ: box.min.z,
        maxZ: box.max.z,
      });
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

  for (let i = 0; i < staticBoxes.length; i++) {
    const b = staticBoxes[i];
    if (
      Number.isFinite(b.minY) &&
      (position.y + 0.1 <= b.minY || position.y - 1.7 >= b.maxY - 0.03)
    )
      continue;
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

  for (let i = 0; i < dynamicNpcs.length; i++) {
    const npc = dynamicNpcs[i];
    if (
      Number.isFinite(npc.minYOffset) &&
      (position.y + 0.1 <= npc.object.position.y + npc.minYOffset ||
        position.y - 1.7 >= npc.object.position.y + npc.maxYOffset - 0.03)
    )
      continue;
    const minDist = PLAYER_RADIUS + npc.radius;
    const dx = position.x - npc.object.position.x;
    const dz = position.z - npc.object.position.z;
    const distSq = dx * dx + dz * dz;

    if (distSq <= 0.00001) {
      position.x = npc.object.position.x + minDist;
      continue;
    }
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      const overlap = minDist - dist;
      position.x += (dx / dist) * overlap;
      position.z += (dz / dist) * overlap;
    }
  }
}

/** Sweep long movements in short steps so a slow frame cannot skip a thin obstacle. */
export function resolvePlayerMotion(position, previous, colliders, size) {
  const desiredX = position.x,
    desiredZ = position.z,
    dx = desiredX - previous.x,
    dz = desiredZ - previous.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
  position.x = previous.x;
  position.z = previous.z;
  for (let i = 0; i < steps; i++) {
    position.x += dx / steps;
    position.z += dz / steps;
    for (let pass = 0; pass < 3; pass++) resolvePlayerCollision(position, colliders);
    if (size) {
      position.x = THREE.MathUtils.clamp(position.x, -size.width / 2 + 0.6, size.width / 2 - 0.6);
      position.z = THREE.MathUtils.clamp(position.z, -size.depth / 2 + 0.6, size.depth / 2 - 0.6);
    }
  }
}
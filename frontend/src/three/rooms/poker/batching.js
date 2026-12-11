import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
/** Collision bounds are collected before this draw-call reduction. Keep animated/named meshes. */
export function batchPokerDecor(group) {
  const root = group.getObjectByName('poker-static-interior');
  if (!root) return;
  root.updateMatrixWorld(true);
  const buckets = new Map(),
    inverse = new T.Matrix4().copy(root.matrixWorld).invert();
  function visit(o) {
    if (
      (o.userData.ignoreCollision && o.name === 'poker-secret-bookcase') ||
      o.userData.isCachedModel
    )
      return;
    if (o.isMesh && !o.name && !o.userData.forceCollider && !Array.isArray(o.material)) {
      const key = o.material.uuid + ':' + Object.keys(o.geometry.attributes).sort().join(',');
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(o);
    }
    for (const child of o.children) visit(child);
  }
  visit(root);
  let removed = 0;
  for (const list of buckets.values()) {
    if (list.length < 3) continue;
    const geometries = list.map((o) => {
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      return geo;
    });
    const geo = mergeGeometries(geometries, false);
    geometries.forEach((g) => g.dispose());
    if (!geo) continue;
    const mesh = new T.Mesh(geo, list[0].material);
    mesh.name = 'poker-batched-decoration';
    root.add(mesh);
    for (const o of list) {
      o.removeFromParent();
      o.geometry.dispose();
      removed++;
    }
  }
  root.userData.batchedMeshes = removed;
}

import * as THREE from 'three';
import { entranceFlameModels } from './fireBowlLayout.js';

export function createFireBowlRuntime({ group }) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const flames = group.children.filter((object) =>
    object.isInstancedMesh && object.userData.sourceModelFile === 'fire.glb' &&
    object.count === entranceFlameModels.length,
  );
  if (!flames.length) return null;

  const batches = flames.map((mesh) => {
    const base = entranceFlameModels.map((_, index) => {
      const matrix = new THREE.Matrix4();
      mesh.getMatrixAt(index, matrix);
      return matrix;
    });
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (mesh.boundingSphere) mesh.boundingSphere.radius += .09;
    return { mesh, base };
  });
  const stretch = new THREE.Matrix4();
  const matrix = new THREE.Matrix4();
  let time = 0;
  let elapsed = 0;

  return {
    update(dt) {
      time += dt;
      elapsed += dt;
      if (elapsed < 1 / 24) return;
      elapsed %= 1 / 24;
      entranceFlameModels.forEach(({ pos: [x, y, z] }, index) => {
        const phase = index * 1.47;
        const vertical = 1 + .065 * Math.sin(time * 4.1 + phase)
          + .025 * Math.sin(time * 7.3 + phase * 1.6);
        const width = 1 + .036 * Math.sin(time * 3.7 + phase + .6);
        stretch.makeScale(width, vertical, width);
        stretch.setPosition(x * (1 - width), y * (1 - vertical), z * (1 - width));
        for (const { mesh, base } of batches) {
          matrix.multiplyMatrices(stretch, base[index]);
          mesh.setMatrixAt(index, matrix);
        }
      });
      for (const { mesh } of batches) mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const { mesh, base } of batches) {
        base.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      }
    },
  };
}

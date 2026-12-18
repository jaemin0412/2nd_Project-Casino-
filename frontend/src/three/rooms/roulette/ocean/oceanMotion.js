import * as THREE from 'three';

const sourceAxes = {
  shark: { along: 'x', bend: 'z', tail: 1, strength: .13 },
  anglerfish: { along: 'z', bend: 'x', tail: -1, strength: .11 },
  squid: { along: 'x', bend: 'y', tail: -1, strength: .10 },
};

// Two relative morph targets produce a travelling wave while preserving the original
// mesh, UVs, fixed head, and body proportions. No skeletal rig is required.
export function prepareSwimMorphs(model, species) {
  if (species === 'submarine' || !['shark', 'anglerfish', 'squid', 'manta', 'jellyfish'].includes(species)) return;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const length = Math.max(size.x, size.y, size.z);
  const center = bounds.getCenter(new THREE.Vector3());
  const point = new THREE.Vector3();
  const shiftA = new THREE.Vector3(), shiftB = new THREE.Vector3();
  model.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
    const geometry = mesh.geometry;
    const position = geometry.attributes.position;
    const a = new Float32Array(position.count * 3), b = new Float32Array(position.count * 3);
    const toLocal = new THREE.Matrix3().setFromMatrix4(mesh.matrixWorld).invert();
    for (let index = 0; index < position.count; index++) {
      point.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
      shiftA.set(0, 0, 0); shiftB.set(0, 0, 0);
      if (species === 'manta') {
        const fin = Math.abs(point.x - center.x) / Math.max(.001, size.x / 2);
        const strength = Math.pow(Math.min(1, fin), 1.75) * length * .18;
        shiftA.z = strength;
        shiftB.z = strength * .4 * Math.sin(fin * 4);
      } else if (species === 'jellyfish') {
        const depth = THREE.MathUtils.clamp((bounds.max.y - point.y) / Math.max(.001, size.y), 0, 1);
        const strength = depth * depth * length * .13;
        shiftA.x = strength * Math.sin(depth * 4);
        shiftB.x = strength * Math.cos(depth * 4);
        shiftA.z = strength * .6 * Math.cos(depth * 3);
        shiftB.z = -strength * .6 * Math.sin(depth * 3);
      } else {
        const config = sourceAxes[species];
        const position = (point[config.along] - bounds.min[config.along]) / Math.max(.001, size[config.along]);
        const tail = config.tail === 1 ? position : 1 - position;
        const weight = THREE.MathUtils.smoothstep(tail, .22, 1);
        const strength = weight * weight * length * config.strength;
        shiftA[config.bend] = strength * Math.cos(tail * 4);
        shiftB[config.bend] = strength * Math.sin(tail * 4);
        if (species === 'squid') {
          shiftA.z = strength * .45 * Math.sin(tail * 5);
          shiftB.z = strength * .45 * Math.cos(tail * 5);
        }
      }
      shiftA.applyMatrix3(toLocal).toArray(a, index * 3);
      shiftB.applyMatrix3(toLocal).toArray(b, index * 3);
    }
    geometry.morphTargetsRelative = true;
    geometry.morphAttributes.position = [
      new THREE.BufferAttribute(a, 3),
      new THREE.BufferAttribute(b, 3),
    ];
    mesh.updateMorphTargets();
  });
}
export function applySwimPose(meshes, time, species, strength = 1) {
  const frequency = species === 'manta' ? 1.45 : species === 'jellyfish' ? 1.25 : species === 'squid' ? 2.0 : 3.4;
  const wave = time * frequency;
  for (const mesh of meshes) {
    mesh.morphTargetInfluences[0] = Math.sin(wave) * strength;
    mesh.morphTargetInfluences[1] = Math.cos(wave) * strength;
  }
}

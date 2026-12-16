import * as THREE from 'three';

export function splitClassicSlotLevers(root) {
  const cabinet = root.getObjectByName('handel_Mat_0');
  const source = cabinet?.geometry;
  if (!source?.index) return;
  const positions = source.attributes.position;
  const parents = Array.from({ length: positions.count }, (_, i) => i);
  const point = new THREE.Vector3();
  const sharedPositions = new Map();

  function component(vertex) {
    while (parents[vertex] !== vertex) {
      parents[vertex] = parents[parents[vertex]];
      vertex = parents[vertex];
    }
    return vertex;
  }

  for (let index = 0; index < positions.count; index++) {
    point.fromBufferAttribute(positions, index);
    const key = point.toArray().join(',');
    if (sharedPositions.has(key)) parents[component(index)] = component(sharedPositions.get(key));
    else sharedPositions.set(key, index);
  }

  const indices = source.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    parents[component(indices[i + 1])] = component(indices[i]);
    parents[component(indices[i + 2])] = component(indices[i]);
  }
  const parts = new Map();
  for (let i = 0; i < positions.count; i++) {
    const id = component(i);
    if (!parts.has(id)) parts.set(id, { vertices: 0, bounds: new THREE.Box3(), triangles: [] });
    const part = parts.get(id);
    part.vertices++;
    part.bounds.expandByPoint(point.fromBufferAttribute(positions, i));
  }
  for (let i = 0; i < indices.length; i += 3) {
    parts.get(component(indices[i])).triangles.push(indices[i], indices[i + 1], indices[i + 2]);
  }

  // The supplied twin cabinet stores both knobs and shafts inside one indexed mesh.
  const knobs = [...parts.values()].filter((part) => part.vertices === 924);
  const shafts = [...parts.values()].filter((part) => part.vertices === 520);
  if (knobs.length !== 2 || shafts.length !== 2) return;
  function centerX(part) { return (part.bounds.min.x + part.bounds.max.x) / 2; }
  knobs.sort((a, b) => centerX(a) - centerX(b));
  shafts.sort((a, b) => centerX(a) - centerX(b));
  const removed = new Set([...knobs, ...shafts]);
  const cabinetIndices = [...parts.values()].filter((part) => !removed.has(part)).flatMap((part) => part.triangles);
  cabinet.geometry = source.clone();
  cabinet.geometry.setIndex(cabinetIndices);
  knobs.forEach((knob, index) => {
    const shaft = shafts[index];
    const geometry = source.clone();
    geometry.setIndex([...knob.triangles, ...shaft.triangles]);
    geometry.boundingBox = knob.bounds.clone().union(shaft.bounds);
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
    const lever = new THREE.Mesh(geometry, cabinet.material);
    lever.name = 'slot-classic-lever-' + (index + 1);
    cabinet.add(lever);
  });
  source.dispose();
}

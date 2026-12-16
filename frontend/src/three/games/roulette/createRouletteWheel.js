import * as THREE from 'three';

const TAU = Math.PI * 2;

function lathe(parent, material, profile) {
  const points = profile.map(([radius, y]) => new THREE.Vector2(radius, y));
  parent.add(new THREE.Mesh(new THREE.LatheGeometry(points, 128), material));
}

function brassRing(parent, material, radius, thickness, y) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 12, 160), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  parent.add(mesh);
}

function texture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function createLabels(sectors) {
  return texture(2048, (ctx) => {
    const center = 1024;
    const step = TAU / sectors.length;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 71px Georgia, serif';
    ctx.lineWidth = 4;

    sectors.forEach(({ num, fill }, index) => {
      const angle = step * index;
      ctx.beginPath();
      ctx.arc(center, center, 982, angle - step / 2, angle + step / 2);
      ctx.arc(center, center, 864, angle + step / 2, angle - step / 2, true);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#d9ac64';
      ctx.stroke();

      ctx.save();
      ctx.translate(center + Math.cos(angle) * 924, center + Math.sin(angle) * 924);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = '#fff3dc';
      ctx.fillText(String(num), 0, 2, 116);
      ctx.restore();
    });
  });
}

function createPocketGeometry(start, end) {
  const vertices = [];
  const indices = [];
  for (let segment = 0; segment <= 6; segment++) {
    const a = THREE.MathUtils.lerp(start, end, segment / 6);
    for (const [radius, y] of [[1.25, -0.11], [1.51, -0.19], [1.77, -0.075]]) {
      vertices.push(Math.cos(a) * radius, y, Math.sin(a) * radius);
    }
    if (segment > 0) {
      const v = (segment - 1) * 3;
      indices.push(v, v + 3, v + 1, v + 1, v + 3, v + 4);
      indices.push(v + 1, v + 4, v + 2, v + 2, v + 4, v + 5);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createRouletteWoodMaterial() {
  const map = texture(512, (ctx) => {
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, '#3b2316');
    base.addColorStop(0.48, '#62402a');
    base.addColorStop(1, '#3b2316');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const grain = Math.sin(y * 0.28) * 0.10 + Math.sin(y * 0.074) * 0.09;
      ctx.strokeStyle = grain > 0 ? `rgba(173, 115, 63, ${grain})` : `rgba(26, 13, 8, ${-grain})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(135, y + 9, 348, y - 13, 512, y);
      ctx.stroke();
    }
  });
  return new THREE.MeshPhysicalMaterial({
    map, roughness: 0.47, clearcoat: 0.36, clearcoatRoughness: 0.43,
  });
}

export function createRouletteWheel(sectors) {
  const wheel = new THREE.Group();
  const rotor = new THREE.Group();
  wheel.add(rotor);

  const wood = createRouletteWoodMaterial();
  const brass = new THREE.MeshStandardMaterial({
    color: 0xe4b668, metalness: 0.86, roughness: 0.25,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x292521, metalness: 0.58, roughness: 0.38,
  });

  // 바깥 몸체와 구슬이 먼저 도는 경사면은 고정됩니다.
  lathe(wheel, wood, [
    [0, -0.46], [2.40, -0.46], [2.55, -0.39], [2.66, -0.25],
    [2.68, 0.12], [2.62, 0.23], [2.58, 0.25], [2.47, 0.25],
    [2.42, 0.20], [2.29, 0.105], [2.09, 0.04], [2.03, -0.02],
  ]);
  brassRing(wheel, brass, 2.64, 0.019, 0.185);
  brassRing(wheel, brass, 2.47, 0.022, 0.237);
  brassRing(wheel, brass, 2.07, 0.029, 0.057);
  brassRing(wheel, darkMetal, 2.62, 0.027, -0.27);

  // 번호판, 포켓, 칸막이는 같은 부모에 넣어 함께 회전시킵니다.
  lathe(rotor, darkMetal, [[0, -0.33], [2.04, -0.33], [2.04, 0.016], [1.77, 0.016]]);
  const labels = new THREE.Mesh(
    new THREE.PlaneGeometry(4.22, 4.22),
    new THREE.MeshBasicMaterial({ map: createLabels(sectors), transparent: true, alphaTest: 0.5 }),
  );
  labels.rotation.x = -Math.PI / 2;
  labels.position.y = 0.046;
  rotor.add(labels);

  const pocketMaterials = new Map();
  const divider = new THREE.BoxGeometry(0.55, 0.115, 0.024);
  const step = TAU / sectors.length;
  sectors.forEach(({ fill }, index) => {
    const angle = index * step;
    if (!pocketMaterials.has(fill)) {
      pocketMaterials.set(fill, new THREE.MeshStandardMaterial({
        color: fill, roughness: 0.42, metalness: 0.31,
      }));
    }
    const pocket = createPocketGeometry(angle - step / 2, angle + step / 2);
    rotor.add(new THREE.Mesh(pocket, pocketMaterials.get(fill)));

    const edge = angle + step / 2;
    const separator = new THREE.Mesh(divider, brass);
    separator.rotation.y = -edge;
    separator.position.set(Math.cos(edge) * 1.51, -0.062, Math.sin(edge) * 1.51);
    rotor.add(separator);
  });
  brassRing(rotor, brass, 1.79, 0.019, 0.018);
  brassRing(rotor, brass, 1.25, 0.019, -0.071);

  lathe(rotor, brass, [
    [0, -0.14], [1.25, -0.14], [1.23, -0.04], [0.97, 0.012],
    [0.67, 0.075], [0.32, 0.19], [0.21, 0.31], [0.14, 0.49], [0, 0.51],
  ]);
  const spindleHandle = new THREE.CylinderGeometry(0.038, 0.062, 0.93, 24);
  for (const angle of [Math.PI / 4, -Math.PI / 4]) {
    const handle = new THREE.Mesh(spindleHandle, brass);
    handle.rotation.set(Math.PI / 2, angle, 0, 'YXZ');
    handle.position.y = 0.42;
    rotor.add(handle);
  }

  return { wheel, rotor };
}

export function disposeRouletteScene(scene) {
  const geometries = new Set();
  const materials = new Set();
  scene.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.skeleton) object.skeleton.dispose();
    for (const material of [].concat(object.material || [])) materials.add(material);
  });
  for (const geometry of geometries) geometry.dispose();
  const textures = new Set();
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value?.isTexture) textures.add(value);
    }
    material.dispose();
  }
  for (const map of textures) map.dispose();
}

import * as THREE from 'three';
import { createLuxuryProduct } from './luxuryProducts.js';

const ROWS = [.65, 1.7, 2.75, 3.8];
// Both cabinets use the same five products. Each row is one product and color collection.
const assortment = [
  [0, 0, 1, 2],
  [4, 4, 3, 3],
];
const palettes = [
  [0x582619, 0x241f24, 0x6b3927, 0x86634d, 0x552b3d],
  [0xffead2, 0xc5a197, 0x96b5a6, 0xc7b6dc, 0xf6d3aa],
  [0xc5a268, 0xe3d8c5, 0xc89882, 0xa89c83, 0xdaaa83],
  [0x37261e, 0x927e66, 0x2d4949, 0x705244, 0x3d354d],
  [0xa85f2b, 0x8b3433, 0x626d39, 0x3b566f, 0x46344b],
];
const materialNames = ['leather', 'silk', 'gold', 'ceramic', 'glass'];

export function addBlackjackShelfStock(room, shiftZ, materials) {
  const stock = new THREE.Group();
  stock.name = 'blackjack-shelf-stock';
  stock.userData.ignoreCollision = true;
  room.add(stock);

  const templates = new Map();
  function productVariant(index, variant) {
    const key = index + '/' + variant;
    if (!templates.has(key)) {
      const baseKey = index + '/base';
      if (!templates.has(baseKey)) templates.set(baseKey, createLuxuryProduct(index, materials));
      const model = templates.get(baseKey).clone(true);
      const name = materialNames[index];
      const finish = materials[name].clone();
      finish.color.setHex(palettes[index][variant]);
      model.traverse(obj => {
        if (obj.material === materials[name]) obj.material = finish;
      });
      templates.set(key, model);
    }
    return templates.get(key).clone(true);
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const shade = ctx.createRadialGradient(48,48,4,48,48,46);
  shade.addColorStop(0,'rgba(0,0,0,.4)');
  shade.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0,0,96,96);
  const shadowMap = new THREE.CanvasTexture(canvas);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false });
  const shadowGeo = new THREE.PlaneGeometry(.58,.44);
  const plateRest = new THREE.CylinderGeometry(.012,.017,.115,16);
  const scarfSupportGeo = new THREE.BoxGeometry(.46,.055,.14);
  const stands = {
    2: new THREE.CylinderGeometry(.12,.13,.085,32),
    3: new THREE.CylinderGeometry(.245,.245,.045,32),
  };

  const items = [];
  for (const [sideIndex, rows] of assortment.entries()) {
    const centerX = sideIndex === 0 ? -7.55 : 7.55;
    for (const [row, index] of rows.entries()) {
      const line = new THREE.Group();
      line.name = 'shelf-row-' + sideIndex + '-' + row;
      line.position.set(centerX, ROWS[row] + .035, -11.24 + shiftZ);
      stock.add(line);
      for (let n = 0; n < 5; n++) {
        const model = productVariant(index, n);
        const size = index === 0 ? 1.12 : index === 1 ? .84 : index === 2 ? 1.15 : .94;
        model.scale.setScalar(size);
        model.rotation.y = (n-2)*.045;
        if (index === 3) model.rotation.x = .68;
        if (index === 1) model.rotation.x = .36;
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const x = (n - 2) * .65;
        const standHeight = index === 2 ? .085 : stands[index] ? .045 : 0;
        model.position.set(x, -bounds.min.y + standHeight, 0);
        line.add(model);
        items.push(model);
        if (stands[index]) {
          const stand = new THREE.Mesh(stands[index], materials.display);
          stand.position.set(x,standHeight / 2,0);
          line.add(stand);
          if (index === 3) {
            for (const side of [-1,1]) {
              const peg = new THREE.Mesh(plateRest, materials.display);
              peg.position.set(x + side * .115,.075,.15);
              peg.rotation.x = -.2;
              line.add(peg);
            }
          }
        }
        if (index === 1) {
          const support = new THREE.Mesh(scarfSupportGeo, materials.display);
          support.position.set(x,.0275,-.09);
          line.add(support);
        }
        const shadow = new THREE.Mesh(shadowGeo,shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.set(x,.002,0);
        line.add(shadow);
      }
      const light = new THREE.SpotLight(0xffead0, 10, 3.8, .98, .85, 2);
      light.position.set(0,.85,.9);
      light.target.position.set(0,.15,0);
      line.add(light,light.target);
    }
  }
  // Meshes remain grouped as independent products, but repeated geometry is drawn in batches.
  stock.updateMatrixWorld(true);
  const inverse = stock.matrixWorld.clone().invert();
  const batches = new Map();
  const transform = new THREE.Matrix4();
  for (const item of items) {
    item.traverse(mesh => {
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const key = mesh.geometry.uuid + mesh.material.uuid;
      if (!batches.has(key)) batches.set(key, { geometry: mesh.geometry, material: mesh.material, matrices: [] });
      const { matrices } = batches.get(key);
      const base = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, transform);
          matrices.push(base.clone().multiply(transform));
        }
      } else {
        matrices.push(base);
      }
    });
    item.visible = false;
  }
  const rendered = new THREE.Group();
  rendered.name = 'shelf-product-batches';
  stock.add(rendered);
  for (const { geometry, material, matrices } of batches.values()) {
    const batch = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
    rendered.add(batch);
  }
}


import * as T from 'three';
import { createLuxuryProduct } from './luxuryProducts.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function addGallerySpot(group, position, aim, intensity, color) {
  const light = new T.SpotLight(color, intensity, 6, Math.PI / 5, 0.8, 2);
  light.position.set(...position);
  light.target.position.set(...aim);
  group.add(light, light.target);
  const housing = new T.Mesh(
    new T.CylinderGeometry(0.1, 0.13, 0.19, 12),
    new T.MeshStandardMaterial({ color: 0x806135, metalness: 0.6 }),
  );
  housing.position.copy(light.position);
  housing.quaternion.setFromUnitVectors(
    new T.Vector3(0, -1, 0),
    light.target.position.clone().sub(light.position).normalize(),
  );
  const lens = new T.Mesh(
    new T.CircleGeometry(0.097, 16),
    new T.MeshBasicMaterial({ color: 0xffe4ad }),
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.y = -0.1;
  housing.add(lens);
  group.add(housing);
}

export function addProductDisplay(room, titles, shiftZ, materials) {
  const gold = new T.MeshStandardMaterial({ color: 0xd9a84f, metalness: 0.66, roughness: 0.32 });
  const wood = new T.MeshStandardMaterial({ color: 0x31211c, roughness: .55 });
  const rounded = new RoundedBoxGeometry(1, 1, 1, 3, .12);
  const cylinder = new T.CylinderGeometry(1, 1, 1, 32);

  function piece(group, geometry, material, position, scale) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    group.add(mesh);
    return mesh;
  }

  titles.forEach((title, index) => {
    const booth = new T.Group();
    booth.name = 'blackjack-product-' + index;
    booth.position.set(-9.65, 0, -8.9 + index * 2.05 + shiftZ);
    booth.rotation.y = Math.PI / 2 + (index % 2 ? -0.15 : 0.15);
    room.add(booth);
    piece(booth, cylinder, wood, [0, .12, 0], [.73, .24, .70]);
    piece(booth, cylinder, gold, [0, .25, 0], [.72, .03, .69]);
    const product = new T.Group();
    product.name = 'showcase-product';
    booth.add(product);
    const item = createLuxuryProduct(index, materials);
    product.add(item);
    // Preserve the model-to-hand anchor coordinates used by the existing poses.
    if (index === 0) {
      item.scale.setScalar(.68);
      item.position.set(-.26,.695,.38);
    } else if (index === 1) {
      item.scale.setScalar(.66);
      item.rotation.set(.95,0,.22);
      item.position.set(0,1.52,.10);
    } else if (index === 2) {
      item.scale.setScalar(.75);
      item.position.set(-.116,1.90,.064);
      item.rotation.y=-.35;
    } else if (index === 3) {
      item.position.set(0,1.24,.48);
    } else {
      item.position.set(0,1.35,.42);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    const finish = ctx.createLinearGradient(0,0,768,180);
    finish.addColorStop(0,'#211310');
    finish.addColorStop(.5,'#462b23');
    finish.addColorStop(1,'#211310');
    ctx.fillStyle = finish;
    ctx.fillRect(0,0,768,180);
    ctx.strokeStyle = '#d9b77b';
    ctx.lineWidth = 3;
    ctx.strokeRect(7,7,754,166);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(15,15,738,150);
    ctx.fillStyle = '#d9b77b';
    ctx.textAlign = 'center';
    ctx.font = '28px Georgia, serif';
    ctx.fillText('a G U C C I m',384,63);
    ctx.fillStyle = '#fff1ce';
    ctx.font = '40px "Batang", "Noto Serif KR", Georgia, serif';
    ctx.fillText(title,384,130,684);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const label = new T.Mesh(new T.PlaneGeometry(1.38,.323),new T.MeshBasicMaterial({map,toneMapped:false}));
    label.position.set(0,.31,.73);
    piece(booth, rounded, gold, [0,.31,.71], [1.43,.36,.045]);
    label.position.z = .737;
    booth.add(label);
    addGallerySpot(booth,[.14,2.8,1.22],[0,1.4,0],15,0xfff1dc);
  });
}

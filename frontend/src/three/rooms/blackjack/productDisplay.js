import * as T from 'three';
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

export function addProductDisplay(room, titles, shiftZ = 0) {
  const gold = new T.MeshStandardMaterial({ color: 0xd9a84f, metalness: 0.66, roughness: 0.32 });
  const leather = new T.MeshStandardMaterial({ color: 0x6a231d, roughness: 0.56 });
  const silk = new T.MeshStandardMaterial({ color: 0xab243e, roughness: 0.32 });
  const ceramic = new T.MeshStandardMaterial({ color: 0xe7c68d, roughness: 0.27 });
  const wood = new T.MeshStandardMaterial({ color: 0x31211c, roughness: 0.55 });
  const sphere = new T.SphereGeometry(1, 16, 12);
  const cube = new T.BoxGeometry(1, 1, 1);
  const rounded = new RoundedBoxGeometry(1, 1, 1, 3, 0.12);
  const ceramicProfile = [[0,0],[.20,0],[.27,.012],[.31,.04],[.31,.06],[.295,.065],
    [.27,.037],[.22,.023],[0,.023]];
  const trayGeometry = new T.LatheGeometry(ceramicProfile.map(([r,y]) => new T.Vector2(r,y)),32);
  const glass = new T.MeshPhysicalMaterial({ color: 0x793416, roughness: .22, clearcoat: 1, metalness: .12 });
  const cylinder = new T.CylinderGeometry(1, 1, 1, 24);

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
    if (index === 0) {
      piece(product, rounded, leather, [-.26,.79,.38], [.32,.24,.145]);
      const flap = piece(product, rounded, leather, [-.26,.85,.445], [.318,.14,.035]);
      flap.material = leather.clone();
      flap.material.color.setHex(0x7f3527);
      for (const x of [-.396,-.124]) {
        piece(product, sphere, gold, [x,.91,.422], [.016,.021,.012]);
        for (let i=0;i<7;i++) piece(product, cube, gold, [x,.704+i*.018,.454], [.005,.008,.003]);
      }
      const handle = new T.Mesh(new T.TorusGeometry(.088,.011,8,20,Math.PI), leather);
      handle.position.set(-.26,.94,.39);
      product.add(handle);
      piece(product, sphere, gold, [-.26,.81,.445], [.035,.021,.009]);
    } else if (index === 1) {
      piece(product, sphere, silk, [0,1.66,.035], [.15,.059,.13]);
      for (let i=0;i<5;i++) {
        const fold = piece(product, sphere, silk, [-.14+i*.021,1.40+i*.01,.151+i*.004], [.025,.24-i*.014,.021]);
        fold.rotation.z = -.19 - i*.035;
      }
      piece(product, cube, gold, [-.14,1.24,.16], [.11,.022,.009]).rotation.z = -.25;
    } else if (index === 2) {
      for (const y of [1.91,1.95,1.99]) {
        const cuff = new T.Mesh(new T.TorusGeometry(.044,.009,8,18,Math.PI*1.55), gold);
        cuff.position.set(-.116,y,.064);
        cuff.rotation.y = -.35;
        product.add(cuff);
      }
    } else if (index === 3) {
      piece(product, trayGeometry, ceramic, [0,1.24,.48], [1,1,.67]);
      const rim = new T.Mesh(new T.TorusGeometry(.28,.013,8,28), gold);
      rim.position.set(0,1.284,.48);
      rim.rotation.x = -Math.PI/2;
      rim.scale.y = .68;
      product.add(rim);
    } else {
      piece(product, cylinder, glass, [0,1.43,.42], [.11,.16,.11]);
      piece(product, rounded, gold, [0,1.43,.527], [.12,.078,.007]);
      piece(product, cylinder, ceramic, [0,1.514,.42], [.096,.015,.096]);
      piece(product, sphere, gold, [0,1.56,.42], [.015,.034,.015]);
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

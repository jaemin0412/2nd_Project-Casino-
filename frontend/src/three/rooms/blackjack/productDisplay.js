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

export function addProductDisplay(room, titles) {
  const matte = new T.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.62 });
  const gold = new T.MeshStandardMaterial({ color: 0xd9a84f, metalness: 0.66, roughness: 0.32 });
  const leather = new T.MeshStandardMaterial({ color: 0x6a231d, roughness: 0.56 });
  const silk = new T.MeshStandardMaterial({ color: 0xab243e, roughness: 0.32 });
  const ceramic = new T.MeshStandardMaterial({ color: 0xe7c68d, roughness: 0.27 });
  const wood = new T.MeshStandardMaterial({ color: 0x31211c, roughness: 0.55 });
  const sphere = new T.SphereGeometry(1, 16, 12);
  const cube = new T.BoxGeometry(1, 1, 1);
  const rounded = new RoundedBoxGeometry(1, 1, 1, 3, 0.12);
  const profile = [[0,0],[.08,.02],[.19,.10],[.20,.18],[.14,.31],[.13,.40],
    [.17,.54],[.205,.64],[.18,.71],[.07,.76],[.065,.83],[0,.84]];
  const torso = new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)),24);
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

  function limb(group, from, to, radius) {
    const start = new T.Vector3(...from), end = new T.Vector3(...to);
    const axis = end.clone().sub(start);
    const mesh = piece(group, sphere, matte, start.lerp(end, 0.5).toArray(), [radius, axis.length() * 0.58, radius]);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
  }

  const poses = [
    [[-.32, 1.27, .10], [-.26, 1.02, .38], [.37, 1.25, -.04], [.43, 1.05, .08]],
    [[-.39, 1.36, .05], [-.38, 1.64, .20], [.32, 1.24, .06], [.14, 1.10, .30]],
    [[-.42, 1.48, .18], [-.15, 1.89, .08], [.34, 1.22, 0], [.24, .99, .22]],
    [[-.37, 1.22, .10], [-.24, 1.25, .48], [.37, 1.22, .10], [.24, 1.25, .48]],
    [[-.34, 1.28, .12], [-.17, 1.38, .42], [.34, 1.25, .12], [.16, 1.38, .42]],
  ];

  poses.forEach(([leftElbow, leftHand, rightElbow, rightHand], index) => {
    const booth = new T.Group();
    booth.name = 'blackjack-product-' + index;
    booth.position.set(-9.65, 0, -8.9 + index * 2.05);
    booth.rotation.y = Math.PI / 2 + (index % 2 ? -0.15 : 0.15);
    room.add(booth);
    piece(booth, cylinder, wood, [0, .12, 0], [.73, .24, .70]);
    piece(booth, cylinder, gold, [0, .25, 0], [.72, .03, .69]);
    const form = piece(booth, torso, matte, [0, 1.02, 0], [1, 1, .68]);
    form.rotation.z = (index % 2 ? -1 : 1) * .035;
    const head = piece(booth, sphere, matte, [0, 1.94, 0], [.105, .15, .104]);
    head.rotation.z = [-.06,.12,-.16,.04,-.09][index];
    piece(booth, sphere, matte, [0, 1.93, .095], [.022,.035,.022]);
    for (const side of [-1,1]) piece(booth, sphere, matte, [side*.103,1.94,0], [.023,.044,.025]);
    for (const [side, elbow, hand] of [[-1,leftElbow,leftHand],[1,rightElbow,rightHand]]) {
      limb(booth, [side*.20,1.63,0], elbow, .055);
      limb(booth, elbow, hand, .041);
      piece(booth, sphere, matte, hand, [.048,.069,.036]);
      const knee = [side*.14,.70,index%2 ? side*.06 : -side*.06];
      const foot = [side*.18,.3,index%2 ? side*.14 : -side*.14];
      limb(booth, [side*.10,1.11,0], knee, .072);
      limb(booth, knee, foot, .051);
      piece(booth, sphere, matte, [foot[0],foot[1],foot[2]+.045], [.065,.036,.12]);
    }

    if (index === 0) {
      piece(booth, rounded, leather, [-.26,.79,.38], [.32,.24,.145]);
      const flap = piece(booth, rounded, leather, [-.26,.85,.445], [.318,.14,.035]);
      flap.material = leather.clone();
      flap.material.color.setHex(0x7f3527);
      for (const x of [-.396,-.124]) {
        piece(booth, sphere, gold, [x,.91,.422], [.016,.021,.012]);
        for (let i=0;i<7;i++) piece(booth, cube, gold, [x,.704+i*.018,.454], [.005,.008,.003]);
      }
      const handle = new T.Mesh(new T.TorusGeometry(.088,.011,8,20,Math.PI), leather);
      handle.position.set(-.26,.94,.39);
      booth.add(handle);
      piece(booth, sphere, gold, [-.26,.81,.445], [.035,.021,.009]);
    } else if (index === 1) {
      piece(booth, sphere, silk, [0,1.66,.035], [.15,.059,.13]);
      for (let i=0;i<5;i++) {
        const fold = piece(booth, sphere, silk, [-.14+i*.021,1.40+i*.01,.151+i*.004], [.025,.24-i*.014,.021]);
        fold.rotation.z = -.19 - i*.035;
      }
      piece(booth, cube, gold, [-.14,1.24,.16], [.11,.022,.009]).rotation.z = -.25;
    } else if (index === 2) {
      for (const y of [1.91,1.95,1.99]) {
        const cuff = new T.Mesh(new T.TorusGeometry(.044,.009,8,18,Math.PI*1.55), gold);
        cuff.position.set(-.116,y,.064);
        cuff.rotation.y = -.35;
        booth.add(cuff);
      }
    } else if (index === 3) {
      piece(booth, trayGeometry, ceramic, [0,1.24,.48], [1,1,.67]);
      const rim = new T.Mesh(new T.TorusGeometry(.28,.013,8,28), gold);
      rim.position.set(0,1.284,.48);
      rim.rotation.x = -Math.PI/2;
      rim.scale.y = .68;
      booth.add(rim);
    } else {
      piece(booth, cylinder, glass, [0,1.43,.42], [.11,.16,.11]);
      piece(booth, rounded, gold, [0,1.43,.527], [.12,.078,.007]);
      piece(booth, cylinder, ceramic, [0,1.514,.42], [.096,.015,.096]);
      piece(booth, sphere, gold, [0,1.56,.42], [.015,.034,.015]);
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
    ctx.fillText(titles[index],384,130,684);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const label = new T.Mesh(new T.PlaneGeometry(1.38,.323),new T.MeshBasicMaterial({map,toneMapped:false}));
    label.position.set(0,.31,.73);
    piece(booth, rounded, gold, [0,.31,.71], [1.43,.36,.045]);
    label.position.z = .737;
    booth.add(label);
    addGallerySpot(booth,[.14,2.8,1.05],[0,1.33,0],22,0xfff1dc);
  });
}

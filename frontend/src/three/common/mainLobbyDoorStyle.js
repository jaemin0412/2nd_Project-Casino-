import * as THREE from 'three';

const logoUrl = import.meta.env.BASE_URL + 'images/cash-no-door-logo.png';

function trim(parent, width, height, x, y, z, material) {
  const detail = new THREE.Mesh(new THREE.BoxGeometry(width, height, .025), material);
  detail.position.set(x, y, z);
  parent.add(detail);
}

export function styleMainLobbyDoor(door) {
  const [leftPost, rightPost, lintel, leftLeaf, rightLeaf, leftHandle, rightHandle, aura] = door.children;
  const polished = leftPost.material;
  polished.color.setHex(0xf1c167);
  polished.metalness = .83;
  polished.roughness = .19;
  polished.emissive.setHex(0x7b440a);
  polished.emissiveIntensity = .24;
  const champagne = leftLeaf.material;
  champagne.color.setHex(0xd3a04e);
  champagne.metalness = .72;
  champagne.roughness = .29;
  champagne.emissive.setHex(0x51300c);
  champagne.emissiveIntensity = .27;
  for (const part of [leftPost, rightPost, lintel, leftHandle, rightHandle]) part.material = polished;
  rightLeaf.material = champagne;
  aura.visible = false;

  const decor = new THREE.Group();
  decor.userData.ignoreCollision = true;
  door.add(decor);
  const highlight = new THREE.MeshBasicMaterial({ color: 0xffde9c });
  for (const side of [-1, 1]) {
    trim(decor, .023, 3.09, side * 1.29, 1.56, .156, highlight);
    trim(decor, .034, 3.06, side * 1.18, 1.55, .149, polished);
    for (const x of [.13, .99]) trim(decor, .024, 2.76, side * x, 1.53, .054, polished);
    for (const y of [.15, 2.91]) trim(decor, .87, .025, side * .56, y, .054, polished);
  }
  trim(decor, 2.68, .022, 0, 3.28, .174, highlight);
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(1.77, 1.38, .048),
    new THREE.MeshStandardMaterial({ color: 0x2a2019, roughness: .63, metalness: .2 }),
  );
  backing.position.set(0, 2.06, .094);
  decor.add(backing);
  for (const side of [-1, 1]) {
    trim(decor, .026, 1.38, side * .875, 2.06, .128, polished);
    trim(decor, 1.77, .026, 0, 2.06 + side * .68, .128, polished);
  }

  const map = new THREE.TextureLoader().load(logoUrl, (texture) => {
    const { width, height } = texture.image;
    const aspect = width / height;
    logo.scale.set(Math.min(1.58, 1.18 * aspect), Math.min(1.18, 1.58 / aspect), 1);
  });
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map, transparent: true, alphaTest: .34, depthWrite: false, toneMapped: false,
  }));
  logo.scale.set(1.58, 1.18, 1);
  logo.position.set(0, 2.06, .131);
  decor.add(logo);
}

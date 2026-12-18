import * as THREE from 'three';
import { createLuxuryProduct } from './luxuryProducts.js';
import { addGallerySpot } from './productDisplay.js';

export function addBoutique(room, titles, shiftZ, productMaterials) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x2e1b15, roughness: 0.43 });
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x4a1724, roughness: 0.34, clearcoat: 0.5 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xbb9760, roughness: 0.32, metalness: 0.64 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xbfaa8e, roughness: 0.38 });
  const photoSlots = [];

  function box(parent, size, position, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  }

  function plaque(parent, heading, subheading, position, width) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 160;
    const context = canvas.getContext('2d');
    const finish = context.createLinearGradient(0, 0, 768, 160);
    finish.addColorStop(0, '#201713');
    finish.addColorStop(0.5, '#493128');
    finish.addColorStop(1, '#221713');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    function paint(title, subtitle) {
      context.fillStyle = finish;
      context.fillRect(0, 0, 768, 160);
      context.strokeStyle = '#b29460';
      context.strokeRect(10, 10, 748, 140);
      context.textAlign = 'center';
      context.fillStyle = '#f2dfb9';
      context.font = '43px Georgia, Batang, serif';
      context.fillText(title, 384, 74, 710);
      context.font = '25px Batang, Georgia, serif';
      context.fillStyle = '#d2baa0';
      context.fillText(subtitle, 384, 120, 700);
      texture.needsUpdate = true;
    }
    paint(heading, subheading);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, width * 160 / 768),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    mesh.position.set(...position);
    parent.add(mesh);
    return paint;
  }

  function photo(parent, width, position, index) {
    const height = width * 9 / 16;
    const [x, y, z] = position;
    box(parent, [width + .14, height + .14, .075], [x, y, z - .055], brass);
    const material = new THREE.MeshBasicMaterial({ color: 0x30201c, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(...position);
    parent.add(mesh);
    const slot = { material, index };
    photoSlots.push(slot);
    return slot;
  }

  const showcase = new THREE.Group();
  showcase.name = 'aguccim-featured-showcase';
  showcase.position.set(-7.9, 0, 9.4);
  showcase.rotation.y = Math.PI * 0.72;
  room.add(showcase);
  box(showcase, [4.7, 4.65, .19], [0, 2.325, -.45], lacquer);
  box(showcase, [4.35, .98, 1.28], [0, .49, .27], wood);
  box(showcase, [4.45, .085, 1.36], [0, 1.012, .27], stone);
  box(showcase, [4.4, .042, 1.32], [0, .12, .27], brass);
  for (const x of [-2.22, 2.22]) {
    box(showcase, [.055, 4.02, .065], [x, 2.57, -.30], brass);
  }
  photo(showcase, 3.68, [0, 2.91, -.29], 0);
  plaque(showcase, 'aGUCCIm', '소스백 01 · 가죽 컬렉션', [0, 1.44, -.29], 2.25);
  const bag = createLuxuryProduct(0, productMaterials);
  bag.scale.setScalar(1.18);
  bag.position.set(0, 1.055, .37);
  showcase.add(bag);
  addGallerySpot(showcase, [0, 4.31, 1.0], [0, 1.35, .30], 30, 0xffe4bf);

  const gallery = new THREE.Group();
  gallery.name = 'aguccim-material-gallery';
  gallery.position.set(11.62, 0, -3.4 + shiftZ);
  gallery.rotation.y = -Math.PI / 2;
  room.add(gallery);
  box(gallery, [10.4, 4.75, .21], [0, 2.375, -.19], wood);
  box(gallery, [10.35, .05, .07], [0, 4.43, -.02], brass);
  box(gallery, [10.35, .05, .07], [0, .33, -.02], brass);
  plaque(gallery, 'THE COLLECTION', '가죽 · 실크 · 금속 · 세라믹 · 향', [0, 3.95, .048], 3.8);
  const materials = ['가죽 덮개와 금속 잠금장치', '실크의 광택과 드레이프', '곡선을 살린 금속 마감', '낮은 굽과 둥근 가장자리', '앰버 톤 용기와 왁스'];
  titles.forEach((title, index) => {
    const x = (index - 2) * 1.98;
    box(gallery, [1.87, 2.28, .095], [x, 2.12, .015], lacquer);
    const slot = photo(gallery, 1.66, [x, 2.46, .09], index);
    slot.paintLabel = plaque(gallery, title, materials[index], [x, 1.54, .09], 1.73);
  });
  for (const x of [-3.9, 0, 3.9]) {
    addGallerySpot(gallery, [x, 4.45, .73], [x, 2.2, 0], 17, 0xffe6c3);
  }
  room.userData.boutiquePhotoSlots = photoSlots;
  room.userData.boutiquePhotoTitles = titles.map((title, i) => [title, materials[i]]);
}

const HOLD_SECONDS = 5;
const FADE_SECONDS = 1.5;

export function startBoutiquePhotos(room, products) {
  const slots = room.userData.boutiquePhotoSlots || [];
  let disposed = false, photos = [], elapsed = 0, current = 0;
  const titles = room.userData.boutiquePhotoTitles || [];
  const loader = new THREE.TextureLoader();
  const uniforms = slots.map(slot => {
    const blend = { value: 0 }, nextMap = { value: null };
    slot.material.onBeforeCompile = shader => {
      shader.uniforms.photoBlend = blend;
      shader.uniforms.nextPhoto = nextMap;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nuniform float photoBlend;\nuniform sampler2D nextPhoto;',
      ).replace(
        '#include <map_fragment>',
        '#ifdef USE_MAP\n diffuseColor *= mix(texture2D(map, vMapUv), texture2D(nextPhoto, vMapUv), photoBlend);\n#endif',
      );
    };
    slot.material.customProgramCacheKey = () => 'boutique-photo-crossfade';
    return { blend, nextMap, slot };
  });

  function refresh() {
    if (!photos.length) return;
    for (const { slot, nextMap, blend } of uniforms) {
      const i = (current + slot.index) % photos.length;
      const material = slot.material;
      const init = !material.map;
      material.map = photos[i].map;
      if (titles[photos[i].index]) slot.paintLabel?.(...titles[photos[i].index]);
      material.color.setHex(0xffffff);
      if (init) material.needsUpdate = true;
      nextMap.value = photos[(i + 1) % photos.length].map;
      blend.value = 0;
    }
  }

  Promise.all(products.map(([file], index) => loader.loadAsync(
    import.meta.env.BASE_URL + 'brands/aguccim/photos/' + file + '.jpg',
  ).then(map => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return { index, map };
  }).catch(() => null))).then(loaded => {
    if (disposed) {
      loaded.forEach(photo => photo?.map.dispose());
      return;
    }
    photos = loaded.filter(Boolean);
    refresh();
  });

  return {
    poster(index) { return photos.find(photo => photo.index === index)?.map || null; },
    update(dt) {
      if (!photos.length || document.hidden) return;
      elapsed += dt;
      while (elapsed >= HOLD_SECONDS + FADE_SECONDS) {
        elapsed -= HOLD_SECONDS + FADE_SECONDS;
        current = (current + 1) % photos.length;
        refresh();
      }
      const t = Math.min(1, Math.max(0, (elapsed - HOLD_SECONDS) / FADE_SECONDS));
      const smooth = t * t * (3 - 2 * t);
      uniforms.forEach(({ blend }) => { blend.value = smooth; });
    },
    dispose() {
      disposed = true;
      photos.forEach(photo => photo.map.dispose());
      photos = [];
    },
  };
}

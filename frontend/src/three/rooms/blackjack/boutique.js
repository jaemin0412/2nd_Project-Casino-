import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addGallerySpot } from './productDisplay.js';

export function addBoutique(room, titles, shiftZ = 0) {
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
    context.fillStyle = finish;
    context.fillRect(0, 0, 768, 160);
    context.strokeStyle = '#b29460';
    context.strokeRect(10, 10, 748, 140);
    context.textAlign = 'center';
    context.fillStyle = '#f2dfb9';
    context.font = '43px Georgia, Batang, serif';
    context.fillText(heading, 384, 74, 710);
    context.font = '25px Batang, Georgia, serif';
    context.fillStyle = '#d2baa0';
    context.fillText(subheading, 384, 120, 700);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, width * 160 / 768),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    mesh.position.set(...position);
    parent.add(mesh);
  }

  function photo(parent, width, position, index, time) {
    const height = width * 9 / 16;
    const [x, y, z] = position;
    box(parent, [width + .14, height + .14, .075], [x, y, z - .055], brass);
    const material = new THREE.MeshBasicMaterial({ color: 0x30201c, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(...position);
    parent.add(mesh);
    photoSlots.push({ material, index, time });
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
  photo(showcase, 3.68, [0, 2.91, -.29], 0, 4.7);
  plaque(showcase, 'aGUCCIm', '소스백 01 · 가죽 컬렉션', [0, 1.44, -.29], 2.25);
  const bag = new THREE.Mesh(
    new RoundedBoxGeometry(.63, .43, .23, 4, .05),
    new THREE.MeshPhysicalMaterial({ color: 0x682a23, roughness: .41, clearcoat: .28 }),
  );
  bag.position.set(0, 1.28, .37);
  showcase.add(bag);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.15, .014, 10, 26, Math.PI), brass);
  handle.position.set(0, 1.50, .40);
  showcase.add(handle);
  box(showcase, [.105, .075, .025], [0, 1.32, .497], brass);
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
    photo(gallery, 1.66, [x, 2.46, .09], index, [3.5, 3.2, 2.5, 3.2, 3.6][index]);
    plaque(gallery, title, materials[index], [x, 1.54, .09], 1.73);
  });
  for (const x of [-3.9, 0, 3.9]) {
    addGallerySpot(gallery, [x, 4.45, .73], [x, 2.2, 0], 17, 0xffe6c3);
  }
  room.userData.boutiquePhotoSlots = photoSlots;
}

export function startBoutiquePhotos(room, products) {
  const slots = room.userData.boutiquePhotoSlots;
  if (!slots?.length) return () => {};
  let stopped = false;
  let next = 0;
  let timeout;
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'metadata';

  function advance() {
    clearTimeout(timeout);
    if (stopped || next === slots.length) {
      video.removeAttribute('src');
      video.load();
      return;
    }
    const slot = slots[next++];
    video.src = import.meta.env.BASE_URL + 'brands/aguccim/' + products[slot.index][0] + '.mp4';
    timeout = setTimeout(advance, 5000);
  }

  function seek() {
    const slot = slots[next - 1];
    if (!stopped && slot && Number.isFinite(video.duration)) {
      video.currentTime = Math.min(slot.time, Math.max(0, video.duration - 0.1));
    }
  }

  function capture() {
    if (stopped || !video.videoWidth || !video.videoHeight) return;
    const slot = slots[next - 1];
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const context = canvas.getContext('2d');
    try {
      context.drawImage(video, 0, 0, 640, 360);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      slot.material.map = map;
      slot.material.color.setHex(0xffffff);
      slot.material.needsUpdate = true;
    } finally {
      advance();
    }
  }

  video.addEventListener('loadedmetadata', seek);
  video.addEventListener('seeked', capture);
  video.addEventListener('error', advance);
  timeout = setTimeout(advance, 350);
  return () => {
    stopped = true;
    clearTimeout(timeout);
    video.removeEventListener('loadedmetadata', seek);
    video.removeEventListener('seeked', capture);
    video.removeEventListener('error', advance);
    video.removeAttribute('src');
    video.load();
  };
}

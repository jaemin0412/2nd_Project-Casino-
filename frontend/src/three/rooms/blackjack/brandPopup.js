import * as THREE from 'three';
import { addRoomGuideDisplay } from '../../common/roomGuideDisplay.js';
import { buildBlackjackPortals } from './portals.js';
import { startProductMannequins } from './mannequinPoses.js';
import { addProductDisplay, addGallerySpot } from './productDisplay.js';
import { addBoutique, startBoutiquePhotos } from './boutique.js';
import { addBlackjackShelfStock } from './shelfStock.js';
import { createLuxuryMaterials } from './luxuryProducts.js';
import { createBlackjackScoreboard } from './scoreboard.js';

const DISPLAY_SHIFT_Z = 2.5;
const products = [
  ['01_saucebag', '소스백 01 가방'],
  ['02_silk65', '앞치마 65 실크 스카프'],
  ['03_earcuff', '콩나물 추가 이어커프'],
  ['04_ceramic', '빈 접시 01 세라믹 트레이'],
  ['05_candle', '볶음밥 타임 향초'],
];

export function createBrandPopup(group, camera, { live = true } = {}) {
  const scoreboard = live ? createBlackjackScoreboard(group) : null;
  const photos = startBoutiquePhotos(group, products);
  const stopMannequins = startProductMannequins(group);
  const display = new THREE.Group();
  display.name = 'blackjack-aguccim-popup';
  display.position.set(0, 3.1, -11.55 + DISPLAY_SHIFT_Z);
  group.add(display);

  function panel(width, height, material, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(0, y, z);
    display.add(mesh);
    return mesh;
  }

  panel(9.6, 6.0, new THREE.MeshBasicMaterial({ color: 0x171012 }), 0, 0);
  panel(8.88, 5.03, new THREE.MeshBasicMaterial({ color: 0xbe9358 }), 0.18, 0.02);
  const screenMaterial = new THREE.MeshBasicMaterial({ color: 0x161215, toneMapped: false });
  // The display emits its own image, so the stock room lights do not brighten its pixels.
  screenMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      #ifdef USE_MAP
        diffuseColor.rgb = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(0.77));
        diffuseColor.rgb = 1.0 - exp(-diffuseColor.rgb * 1.65);
      #endif
    `);
  };
  const screen = panel(8.8, 8.8 * 9 / 16, screenMaterial, 0.18, 0.04);

  const label = document.createElement('canvas');
  label.width = 1024;
  label.height = 110;
  const ctx = label.getContext('2d');
  const labelMap = new THREE.CanvasTexture(label);
  labelMap.colorSpace = THREE.SRGBColorSpace;
  panel(8.8, 0.55, new THREE.MeshBasicMaterial({ map: labelMap, toneMapped: false }), -2.62, 0.06);

  for (const x of [-3, 0, 3]) {
    addGallerySpot(display, [x, 2.73, 1.4], [x, 0.85, 0], 31, 0xffebca);
  }

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  let index = 0;
  let active = false;
  let disposed = false;
  let elapsed = 0;
  const projection = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const position = new THREE.Vector3();

  function select() {
    const [file, name] = products[index];
    ctx.fillStyle = '#201417';
    ctx.fillRect(0, 0, label.width, label.height);
    ctx.fillStyle = '#f1d29b';
    ctx.font = 'bold 34px Georgia';
    ctx.fillText('aGUCCIm  /  BLACKJACK POP-UP', 28, 42);
    ctx.font = '27px sans-serif';
    ctx.fillText(name + '   ·   ' + (index + 1) + ' / ' + products.length, 28, 83);
    labelMap.needsUpdate = true;
    screenMaterial.map = photos.poster(index);
    screenMaterial.color.setHex(screenMaterial.map ? 0xffffff : 0x161215);
    screenMaterial.needsUpdate = true;
    if (active) {
      video.src = import.meta.env.BASE_URL + 'brands/aguccim/' + file + '.mp4';
      play();
    }
  }

  function play() {
    video.play().catch(() => {});
  }

  function showVideo() {
    if (disposed || !active) return;
    screenMaterial.map = texture;
    screenMaterial.color.setHex(0xffffff);
    screenMaterial.needsUpdate = true;
  }

  function next() {
    index = (index + 1) % products.length;
    select();
  }

  function unlockPlayback() {
    if (active && video.paused) play();
  }

  video.addEventListener('ended', next);
  video.addEventListener('playing', showVideo);
  window.addEventListener('pointerdown', unlockPlayback);
  select();

  return {
    update(dt) {
      scoreboard?.update(dt);
      photos.update(dt);
      if (!screenMaterial.map) {
        const poster = photos.poster(index);
        if (poster) {
          screenMaterial.map = poster;
          screenMaterial.color.setHex(0xffffff);
          screenMaterial.needsUpdate = true;
        }
      }
      elapsed += dt;
      if (elapsed < 0.2) return;
      elapsed = 0;
      screen.getWorldPosition(position);
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      const visible = !document.hidden && camera.position.distanceTo(position) < 20
        && frustum.intersectsObject(screen);
      if (visible === active) return;
      active = visible;
      if (!active) video.pause();
      else if (video.getAttribute('src')) play();
      else select();
    },
    dispose() {
      disposed = true;
      scoreboard?.dispose();
      photos.dispose();
      for (const material of Object.values(group.userData.luxuryProductMaterials || {})) {
        material.normalMap?.dispose();
        material.roughnessMap?.dispose();
        material.aoMap?.dispose();
      }
      stopMannequins();
      window.removeEventListener('pointerdown', unlockPlayback);
      video.removeEventListener('ended', next);
      video.removeEventListener('playing', showVideo);
      video.pause();
      video.removeAttribute('src');
      video.load();
      texture.dispose();
    },
  };
}

export function buildBlackjackPopupInterior(group, { includeGuide = true } = {}) {
  buildBlackjackPortals(group);
  const cherry = new THREE.MeshStandardMaterial({ color: 0x6d283c, roughness: 0.63 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x422317, roughness: 0.46 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc5995c, metalness: 0.6, roughness: 0.32 });
  function box(size, position, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    group.add(mesh);
    return mesh;
  }
  box([3.2, 0.018, 10.2], [0, 0.012, 5.8], cherry);
  // Low furnishings keep the route from the entrance to the table open.
  if (includeGuide) addRoomGuideDisplay(group, {
    x: 1.9, z: 10.95, color: 0x422317, title: '블랙잭 안내',
    compact: true, staffLight: 13, staffYaw: -Math.PI / 2, speakingRange: 1.25,
    gestures: [
      ['👆 ↔', '검지로 메뉴 이동', '검지를 좌우로 움직여 칩이나 행동을 고르세요.'],
      ['✋ → ✊', '손바닥을 보인 뒤 주먹', '선택한 칩이나 행동을 확정하세요.'],
      ['🤏', '두 번째 카드 들춰보기', '카드를 집은 뒤 엄지와 검지 간격으로 천천히 펼칩니다. V로 한 번에 공개할 수 있습니다.'],
      ['✌', '베팅 확정', '칩을 놓은 다음 V 손짓으로 확정하세요.'],
      ['👆 ↓', '직전 칩 취소', '베팅 중 검지를 아래로 내려 직전에 놓은 칩을 취소하세요.'],
    ],
    lines: ['중앙 테이블에서 참가를 선택하세요.', '21에 가까울수록 유리하고 넘으면 버스트입니다.', '내 카드를 확인한 뒤 히트 또는 스탠드를 선택하세요.', '정면 aGUCCIm 전시를 둘러보세요.'],
  });
  const backWall = box([24, 6.4, 0.45], [0, 3.2, -12 + DISPLAY_SHIFT_Z],
    new THREE.MeshStandardMaterial({ color: 0x50212b, roughness: 0.8 }));
  backWall.userData.forceCollider = true;
  box([24, 0.055, 0.05], [0, 2.85, -11.74 + DISPLAY_SHIFT_Z], brass);
  const productMaterials = createLuxuryMaterials();
  group.userData.luxuryProductMaterials = productMaterials;
  addProductDisplay(group, products.map(([, title]) => title), DISPLAY_SHIFT_Z, productMaterials);
  addBoutique(group, products.map(([, title]) => title), DISPLAY_SHIFT_Z, productMaterials);
  addBlackjackShelfStock(group, DISPLAY_SHIFT_Z, productMaterials);
  for (const side of [-1, 1]) {
    box([3.8, 4.9, 0.16], [side * 7.55, 2.45, -11.58 + DISPLAY_SHIFT_Z], walnut);
    for (const level of [0.65, 1.7, 2.75, 3.8]) {
      box([3.42, 0.07, 0.6], [side * 7.55, level, -11.24 + DISPLAY_SHIFT_Z], brass);
    }
  }
}

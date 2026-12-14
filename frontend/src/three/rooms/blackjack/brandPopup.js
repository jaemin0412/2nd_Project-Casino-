import * as THREE from 'three';
import { addRoomGuideDisplay } from '../../common/roomGuideDisplay.js';
import { buildBlackjackPortals } from './portals.js';

const products = [
  ['01_saucebag', '소스백 01 가방'],
  ['02_silk65', '앞치마 65 실크 스카프'],
  ['03_earcuff', '콩나물 추가 이어커프'],
  ['04_ceramic', '빈 접시 01 세라믹 트레이'],
  ['05_candle', '볶음밥 타임 향초'],
];

export function createBrandPopup(group, camera) {
  const display = new THREE.Group();
  display.name = 'blackjack-aguccim-popup';
  display.position.set(0, 3.1, -11.55);
  group.add(display);

  function panel(width, height, material, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(0, y, z);
    display.add(mesh);
    return mesh;
  }

  panel(9.6, 5.7, new THREE.MeshBasicMaterial({ color: 0x171012 }), 0, 0);
  panel(8.88, 5.03, new THREE.MeshBasicMaterial({ color: 0xbe9358 }), 0.18, 0.02);
  const screenMaterial = new THREE.MeshBasicMaterial({ color: 0x161215, toneMapped: false });
  const screen = panel(8.8, 8.8 * 9 / 16, screenMaterial, 0.18, 0.04);

  const label = document.createElement('canvas');
  label.width = 1024;
  label.height = 110;
  const ctx = label.getContext('2d');
  const labelMap = new THREE.CanvasTexture(label);
  labelMap.colorSpace = THREE.SRGBColorSpace;
  panel(8.8, 0.55, new THREE.MeshBasicMaterial({ map: labelMap, toneMapped: false }), -2.42, 0.04);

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
    screenMaterial.map = null;
    screenMaterial.color.setHex(0x161215);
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

export function buildBlackjackPopupInterior(group) {
  buildBlackjackPortals(group);
  const cherry = new THREE.MeshStandardMaterial({ color: 0x6d283c, roughness: 0.63 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x422317, roughness: 0.46 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc5995c, metalness: 0.6, roughness: 0.32 });
  function box(size, position, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    group.add(mesh);
  }
  box([3.2, 0.018, 10.2], [0, 0.012, 5.8], cherry);
  // Low furnishings keep the route from the entrance to the table open.
  addRoomGuideDisplay(group, {
    x: 7.8, z: 7.55, color: 0x422317, title: '블랙잭 안내',
    lines: ['중앙 테이블에서 참가를 선택하세요.', '21에 가까울수록 유리하고 넘으면 버스트입니다.', '내 카드를 확인한 뒤 히트 또는 스탠드를 선택하세요.', '왼쪽 관전석과 정면 aGUCCIm 전시를 이용하세요.'],
  });
  box([2.8, 0.22, 0.92], [-7.6, 0.46, 7.4], cherry);
  box([2.8, 0.66, 0.16], [-7.6, 0.8, 7.86], cherry);
  box([2.7, 0.34, 0.77], [-7.6, 0.18, 7.4], walnut);
  box([2.7, 0.05, 0.82], [-7.6, 0.06, 7.4], brass);
  for (const side of [-1, 1]) {
    box([3.8, 4.9, 0.16], [side * 7.55, 2.45, -11.58], walnut);
    for (const level of [0.65, 1.7, 2.75, 3.8]) {
      box([3.42, 0.07, 0.6], [side * 7.55, level, -11.24], brass);
    }
  }
}

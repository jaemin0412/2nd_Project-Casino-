import * as THREE from 'three';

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
  display.position.set(4.5, 2.8, -11.55);
  group.add(display);

  function panel(width, height, material, y, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(0, y, z);
    display.add(mesh);
    return mesh;
  }

  panel(7, 4.7, new THREE.MeshBasicMaterial({ color: 0x171012 }), 0, 0);
  panel(6.28, 3.57, new THREE.MeshBasicMaterial({ color: 0xbe9358 }), 0.18, 0.02);
  const screenMaterial = new THREE.MeshBasicMaterial({ color: 0x161215, toneMapped: false });
  const screen = panel(6.2, 6.2 * 9 / 16, screenMaterial, 0.18, 0.04);

  const label = document.createElement('canvas');
  label.width = 1024;
  label.height = 110;
  const ctx = label.getContext('2d');
  const labelMap = new THREE.CanvasTexture(label);
  labelMap.colorSpace = THREE.SRGBColorSpace;
  panel(6.2, 0.6, new THREE.MeshBasicMaterial({ map: labelMap, toneMapped: false }), -1.93, 0.04);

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
      const visible = !document.hidden && camera.position.distanceTo(position) < 12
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

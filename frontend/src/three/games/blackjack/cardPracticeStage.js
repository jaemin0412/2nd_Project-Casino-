import * as THREE from 'three';
import { createPlayingCard, disposeCard } from '../../common/cards/playingCard.js';
import { applyCardPeek } from './peekGeometry.js';

export function createCardPracticeStage(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  camera.position.set(0, 1.75, 1.05);
  camera.lookAt(0, .035, 0);
  scene.add(new THREE.HemisphereLight(0xfff7e0, 0xcad0dd, 2));
  const key = new THREE.DirectionalLight(0xfff2d2, 2);
  key.position.set(-1, 2, 1);
  scene.add(key);

  const cards = [];
  let frame = 0;
  let lastFrame = 0;

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const halfHeight = Math.max(.29, .56 * height / width);
    const halfWidth = halfHeight * width / height;
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight, near: .01, far: 8 });
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  function tick(now) {
    frame = 0;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 1 / 60;
    lastFrame = now;
    let moving = false;
    for (const card of cards) {
      const remaining = Math.abs(card.target - card.progress);
      card.progress = remaining < .002 ? card.target : THREE.MathUtils.damp(card.progress, card.target, 14, dt);
      applyCardPeek(card.mesh, card.progress);
      moving ||= card.progress !== card.target;
    }
    renderer.render(scene, camera);
    if (moving) frame = requestAnimationFrame(tick);
    else lastFrame = 0;
  }

  function renderSoon() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  return {
    update(codes, hiddenIndex, peek) {
      while (cards.length > codes.length) disposeCard(cards.pop().mesh);
      for (const [index, code] of codes.entries()) {
        const target = index === hiddenIndex ? peek : 1;
        let card = cards[index];
        if (!card || card.code !== code) {
          if (card) disposeCard(card.mesh);
          card = { code, mesh: createPlayingCard(code), progress: target, target };
          scene.add(card.mesh);
          cards[index] = card;
        }
        card.target = target;
        card.mesh.position.x = (index - (codes.length - 1) / 2) * .34;
      }
      renderSoon();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const card of cards) disposeCard(card.mesh);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}


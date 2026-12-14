import * as THREE from 'three';
import { loadRoomModels } from './modelLoader.js';

export function addRoomGuideDisplay(group, { x, z, color, title, lines }) {
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.91, 0.65),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
  );
  desk.position.set(x, 0.455, z);
  group.userData.roomGuidePosition = { x, z, title, lines };
  group.add(desk);

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const context = canvas.getContext('2d');
  context.fillStyle = '#18151a';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#c9a96b';
  context.lineWidth = 5;
  context.strokeRect(14, 14, 740, 356);
  context.fillStyle = '#f2d69e';
  context.font = 'bold 42px sans-serif';
  context.fillText(title, 42, 80);
  context.font = '28px sans-serif';
  context.fillText('가까이에서 E · 안내 직원에게 말 걸기', 42, 362, 682);
  lines.forEach((line, i) => context.fillText(line, 42, 145 + i * 53, 682));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 0.81),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  sign.position.set(x, 1.38, z + 0.35);
  group.add(sign);
}

export function withRoomGuide(createRuntime) {
  return (options) => {
    const { group, camera } = options;
    const runtime = createRuntime(options);
    const guide = group.userData.roomGuidePosition;
    if (!guide) return runtime;

    const npcGroup = new THREE.Group();
    const speakingRange = 2.1;
    let dead = false;
    let seated = false;
    loadRoomModels(npcGroup, [{
      file: 'reception/yuna.glb',
      pos: [guide.x, 0, guide.z - 0.7],
      targetHeight: 1.67,
      snapBottomY: 0,
    }]).then(() => {
      if (!dead && npcGroup.children.length) group.add(npcGroup);
    }).catch((error) => console.warn('안내 직원 로딩 실패', error));

    const prompt = document.createElement('button');
    prompt.type = 'button';
    prompt.textContent = '안내 직원에게 말 걸기 · E';
    prompt.hidden = true;
    prompt.style.cssText = 'position:fixed;bottom:20%;left:50%;translate:-50% 0;z-index:60;padding:.65rem 1rem;background:#201815;color:#f2d69e;border:1px solid #c9a96b;border-radius:8px;cursor:pointer';
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'width:min(460px,85vw);background:#1c1718;color:#f2d69e;border:1px solid #c9a96b;border-radius:12px;padding:24px';
    const title = document.createElement('h2');
    title.textContent = guide.title;
    const instructions = document.createElement('ul');
    for (const line of guide.lines) {
      const item = document.createElement('li');
      item.textContent = line;
      instructions.append(item);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '닫기';
    close.addEventListener('click', () => dialog.close());
    dialog.append(title, instructions, close);
    document.body.append(prompt, dialog);

    function inRange() {
      return !seated && Math.hypot(camera.position.x - guide.x, camera.position.z - guide.z) <= speakingRange;
    }
    function openGuide() {
      if (!inRange() || dialog.open || document.querySelector('dialog[open]')) return;
      if (document.pointerLockElement) document.exitPointerLock();
      dialog.showModal();
    }
    function talk(event) {
      if (event.code !== 'KeyE' || event.repeat || !inRange()) return;
      if (event.target?.closest?.('input,textarea,select,[contenteditable]')) return;
      openGuide();
    }
    prompt.addEventListener('click', openGuide);
    window.addEventListener('keydown', talk);
    return {
      ...runtime,
      update(dt, context) {
        seated = Boolean(context?.seatedZone);
        runtime?.update(dt, context);
        prompt.hidden = !inRange();
      },
      dispose() {
        dead = true;
        window.removeEventListener('keydown', talk);
        prompt.remove();
        dialog.remove();
        runtime?.dispose();
      },
    };
  };
}

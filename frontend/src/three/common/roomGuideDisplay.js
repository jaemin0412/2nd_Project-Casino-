import './roomGuideTheme.css';
import './roomGuideFrame.css';
import * as THREE from 'three';
import { loadRoomModels } from './modelLoader.js';
import { getPracticeDemo } from './practiceDemo.js';
import { playNpcVoice } from '../../utils/npcVoice.js';

export function addCompactGuideDesk(group, { x, z, color, staffYaw }) {
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.91, 0.43),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
  );
  desk.position.set(x, 0.455, z);
  group.add(desk);
  desk.rotation.y = staffYaw;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.055, 0.5), new THREE.MeshStandardMaterial({ color: 0xb39362 }));
  top.position.set(x, 0.925, z);
  top.rotation.y = staffYaw;
  group.add(top);
  const ornament = new THREE.Group();
  ornament.position.set(x, 0.48, z);
  ornament.rotation.y = staffYaw;
  const brass = new THREE.MeshStandardMaterial({ color: 0xe0b76d, metalness: 0.55, roughness: 0.28 });
  const geometry = new THREE.BoxGeometry(0.065, 0.065, 0.022);
  const medallion = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 8, 32), brass);
  medallion.position.z = 0.231;
  ornament.add(medallion);
  for (const [px, py, scale] of [[0, 0, 2], [-0.25, 0, 1], [0.25, 0, 1], [0, 0.21, 0.8], [0, -0.21, 0.8]]) {
    const diamond = new THREE.Mesh(geometry, brass);
    diamond.position.set(px, py, 0.235);
    diamond.rotation.z = Math.PI / 4;
    diamond.scale.setScalar(scale);
    ornament.add(diamond);
  }
  group.add(ornament);
  return desk;
}

export function addRoomGuideDisplay(group, { x, z, color, title, lines, compact = false, staffLight = 0, staffYaw = 0, speakingRange = 2.1, gestures = [], sections = [] }) {
  group.userData.roomGuidePosition = { x, z, title, lines, compact, staffLight, staffYaw, speakingRange, gestures, sections };
  if (compact) {
    addCompactGuideDesk(group, { x, z, color, staffYaw });
    return;
  }

  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.91, 0.65),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
  );
  desk.position.set(x, 0.455, z);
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

export function createRoomGuideDialog(
  { title: guideTitle, lines, gestures = [], sections = [] },
  { addGuidePages, mountTutorial, onClose } = {},
) {
  const guide = { title: guideTitle, lines, gestures, sections };
  const dialog = document.createElement('dialog');
  dialog.className = 'room-guide-dialog room-guide-frame';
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
  close.textContent = '닫기 (Esc)';
  close.className = 'guide-close';
  close.addEventListener('click', () => dialog.close());
  dialog.setAttribute('aria-label', guide.title);
  dialog.append(title);
  if (guide.lines.length) dialog.append(instructions);
  for (const { title: sectionTitle, rows } of guide.sections) {
    const heading = document.createElement('h3');
    heading.textContent = sectionTitle;
    dialog.append(heading);
    for (const [name, detail] of rows) {
      const row = document.createElement('p');
      row.className = 'guide-entry';
      const label = document.createElement('strong');
      label.textContent = name;
      const description = document.createElement('span');
      description.textContent = detail;
      row.append(label, description);
      dialog.append(row);
    }
  }
  if (guide.gestures.length) {
    const heading = document.createElement('h3');
    heading.textContent = '손으로 조작하기';
    dialog.append(heading);
    for (const [icon, name, detail] of guide.gestures) {
      const row = document.createElement('p');
      row.className = 'guide-entry';
      const picture = document.createElement('span');
      picture.setAttribute('aria-hidden', 'true');
      picture.style.cssText = 'font-size:1.3rem;text-align:center';
      picture.textContent = icon;
      const description = document.createElement('span');
      const label = document.createElement('strong');
      label.textContent = name;
      description.append(label, document.createElement('br'), detail);
      row.append(picture, description);
      dialog.append(row);
    }
  }
  let resetGuidePage;
  let disposeTutorial;
  const body = document.createElement('div');
  body.className = 'room-guide-body';
  if (addGuidePages && !mountTutorial) {
    dialog.append(close);
    resetGuidePage = addGuidePages(dialog, close);
  } else if (mountTutorial) {
    const content = document.createElement('div');
    content.append(...dialog.childNodes);
    if (addGuidePages) resetGuidePage = addGuidePages(content);
    const tutorial = document.createElement('div');
    const actions = document.createElement('div');
    actions.className = 'room-guide-actions';
    const switchTarget = document.createElement('div');
    switchTarget.className = 'room-guide-switch';
    const start = document.createElement('button');
    start.type = 'button';
    start.className = 'guide-close guide-primary';
    start.textContent = '튜토리얼 시작';

    function endTutorial() {
      disposeTutorial?.();
      disposeTutorial = undefined;
      content.hidden = false;
      start.textContent = '튜토리얼 시작';
      start.classList.add('guide-primary');
    }
    start.addEventListener('click', () => {
      if (disposeTutorial) {
        endTutorial();
        return;
      }
      disposeTutorial = mountTutorial(tutorial, switchTarget, () => dialog.close());
      content.hidden = true;
      start.textContent = '게임 설명으로 돌아가기';
      start.classList.remove('guide-primary');
      body.scrollTop = 0;
      tutorial.querySelector('button')?.focus();
    });
    dialog.addEventListener('close', endTutorial);
    actions.append(switchTarget, start, close);
    body.append(content, tutorial);
    dialog.append(body, actions);
  } else {
    body.append(...dialog.childNodes);
    const actions = document.createElement('div');
    actions.className = 'room-guide-actions';
    actions.append(close);
    dialog.append(body, actions);
  }
  if (onClose) dialog.addEventListener('close', onClose);
  document.body.append(dialog);
  return {
    get isOpen() { return dialog.open; },
    open() {
      if (dialog.open || document.querySelector('dialog[open]')) return false;
      if (document.pointerLockElement) document.exitPointerLock();
      resetGuidePage?.();
      dialog.showModal();
      return true;
    },
    close() { dialog.close(); },
    dispose() {
      disposeTutorial?.();
      disposeTutorial = undefined;
      dialog.remove();
    },
  };
}

const guideOptions = new WeakMap();

export function getRoomGuideOptions(room) {
  const options = guideOptions.get(room?.createRuntime) ?? {};
  return { ...options, mountTutorial: options.mountTutorial ?? getPracticeDemo(room?.id) };
}

export function withRoomGuide(createRuntime, { existingStaff = false, onOpen, addGuidePages, mountTutorial } = {}) {
  const createGuidedRuntime = (options) => {
    const { group, camera } = options;
    const runtime = createRuntime(options);
    const guide = group.userData.roomGuidePosition;
    if (!guide) return runtime;

    const npcGroup = new THREE.Group();
    if (guide.staffLight) {
      const light = new THREE.PointLight(0xffe0be, guide.staffLight, 3.4, 2);
      light.position.set(guide.x - 0.45, 2.1, guide.z + 0.7);
      group.add(light);
    }
    const speakingRange = guide.speakingRange;
    let dead = false;
    let seated = false;
    if (!existingStaff) loadRoomModels(npcGroup, [{
      file: 'reception/yuna.glb',
      pos: guide.compact
        ? [guide.x - Math.sin(guide.staffYaw) * 0.7, 0, guide.z - Math.cos(guide.staffYaw) * 0.7]
        : [guide.x, 0, guide.z - 0.7],
      rotY: guide.staffYaw,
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
    const dialog = createRoomGuideDialog(guide, { addGuidePages, mountTutorial: mountTutorial ?? getPracticeDemo(group.name) });
    document.body.append(prompt);

    function inRange() {
      return !seated && Math.hypot(camera.position.x - guide.x, camera.position.z - guide.z) <= speakingRange;
    }
    function openGuide() {
      if (!inRange() || !dialog.open()) return;
      if (!playNpcVoice(group.name)) onOpen?.();
      return true;
    }
    function talk(event) {
      if (event.code === 'Escape' && dialog.isOpen) {
        event.preventDefault();
        event.stopImmediatePropagation();
        dialog.close();
        return;
      }
      if (event.code !== 'KeyE' || event.repeat || !inRange()) return;
      if (event.target?.closest?.('input,textarea,select,[contenteditable]')) return;
      if (openGuide()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
    prompt.addEventListener('click', openGuide);
    window.addEventListener('keydown', talk, true);
    return {
      ...runtime,
      update(dt, context) {
        seated = Boolean(context?.seatedZone);
        runtime?.update(dt, context);
        prompt.hidden = !inRange();
      },
      dispose() {
        dead = true;
        window.removeEventListener('keydown', talk, true);
        prompt.remove();
        dialog.dispose();
        runtime?.dispose();
      },
    };
   };
  guideOptions.set(createGuidedRuntime, { addGuidePages, mountTutorial });
  return createGuidedRuntime;
}

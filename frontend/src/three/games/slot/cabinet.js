import { bindRendererSettings, createFrameGate } from '../../../settings/graphics.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCabinetSet, cabinetPart, disposeCabinetMeshes, lightSlotCabinet } from './cabinetSet.js';

const REEL_ARC = 1.72;
const REEL_WIDTH = 0.84;
const VISIBLE_SYMBOLS = 1.72;

function makeSign(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  paint(ctx);
  return canvas;
}

function canvasTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeReelTexture(icons) {
  const symbols = Object.keys(icons);
  const size = 480;
  const canvas = makeSign(512, size * symbols.length, (ctx) => {
    const paper = ctx.createLinearGradient(0, 0, 512, 0);
    paper.addColorStop(0, '#96794e');
    paper.addColorStop(0.065, '#d6b884');
    paper.addColorStop(0.15, '#f4e2bd');
    paper.addColorStop(0.48, '#fff6de');
    paper.addColorStop(0.85, '#efdbb5');
    paper.addColorStop(0.94, '#c8a779');
    paper.addColorStop(1, '#856949');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 512, size * symbols.length);
    for (const [index, symbol] of symbols.entries()) {
      const origin = index * size;
      ctx.fillStyle = '#b89b72';
      ctx.fillRect(24, origin + 6, 464, 3);
      ctx.fillStyle = '#72261c';
      if (symbol === 'SEVEN') {
        ctx.font = 'italic bold 380px Georgia';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#e8aa67';
        ctx.strokeText('7', 245, origin + 219);
        ctx.fillText('7', 245, origin + 219);
      } else if (symbol === 'BAR') {
        ctx.fillStyle = '#22171a';
        ctx.beginPath();
        ctx.roundRect(66, origin + 117, 380, 222, 24);
        ctx.fill();
        ctx.fillStyle = '#ffe4ad';
        ctx.font = 'bold 157px Georgia';
        ctx.fillText('BAR', 256, origin + 230, 338);
      } else {
        ctx.font = '250px "Segoe UI Emoji", sans-serif';
        ctx.fillText(icons[symbol], 256, origin + 226, 376);
      }
      ctx.fillStyle = '#694531';
      ctx.font = 'bold 32px Georgia';
      ctx.fillText(symbol, 256, origin + 404);
    }
  });
  const texture = canvasTexture(canvas);
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.y = VISIBLE_SYMBOLS / symbols.length;
  return { texture, symbols };
}

function makeReelGeometry() {
  const geometry = new THREE.CylinderGeometry(0.77, 0.77, REEL_WIDTH, 40, 1, true, -REEL_ARC / 2, REEL_ARC);
  geometry.rotateZ(-Math.PI / 2);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), 1 - uv.getX(i));
  return geometry;
}

function buildClassicShell(machine, metal, theme) {
  const grain = canvasTexture(makeSign(512, 512, (ctx) => {
    ctx.fillStyle = '#807060';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x++) {
      const shade = 112 + 29 * Math.sin(x * 0.12) + 16 * Math.sin(x * 0.64);
      ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.52)`;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 12, 180, x - 16, 330, x + 2, 512);
      ctx.stroke();
    }
  }));
  grain.colorSpace = THREE.NoColorSpace;
  const body = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(theme.paint ?? '#621620').multiplyScalar(0.64),
    metalness: 0.20, roughness: 0.35, clearcoat: 0.93, clearcoatRoughness: 0.24,
    bumpMap: grain, bumpScale: 0.025,
  });
  const outline = new THREE.Shape();
  outline.moveTo(-1.98, -1.48);
  outline.lineTo(-1.98, 0.24);
  outline.bezierCurveTo(-1.98, 2.43, 1.98, 2.43, 1.98, 0.24);
  outline.lineTo(1.98, -1.48);
  outline.closePath();
  const opening = new THREE.Path();
  opening.moveTo(-1.42, -0.666);
  opening.lineTo(1.37, -0.666);
  opening.lineTo(1.37, 0.659);
  opening.lineTo(-1.42, 0.659);
  opening.closePath();
  outline.holes.push(opening);
  const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, {
    depth: 0.72, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.032, bevelThickness: 0.04, curveSegments: 32,
  }), body);
  shell.position.z = -0.95;
  machine.add(shell);
  for (const [inset, thickness] of [[0.013, 0.052], [0.25, 0.018]]) {
    const span = 1.98 - inset;
    const crown = 2.43 - inset * 1.41;
    const arch = new THREE.CubicBezierCurve3(
      new THREE.Vector3(-span, 0.24, -0.14), new THREE.Vector3(-span, crown, -0.14),
      new THREE.Vector3(span, crown, -0.14), new THREE.Vector3(span, 0.24, -0.14),
    );
    machine.add(new THREE.Mesh(new THREE.TubeGeometry(arch, 56, thickness, 8, false), metal));
    for (const x of [-span, span]) cabinetPart(machine, metal, thickness * 2, 1.51, 0.095, x, -0.50, -0.14);
  }
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1c1014, metalness: 0.36, roughness: 0.22, clearcoat: 1 });
  cabinetPart(machine, glass, 2.88, 1.41, 0.12, -0.024, -0.005, -0.68);
  cabinetPart(machine, metal, 4.35, 0.15, 1.39, 0, -1.75, -0.20, 0.07);
  cabinetPart(machine, body, 4.13, 0.56, 1.18, 0, -1.40, -0.24, 0.22);
  cabinetPart(machine, glass, 1.06, 0.17, 0.10, 0, -1.33, 0.39);
  for (const x of [-1.37, 1.37]) {
    cabinetPart(machine, metal, 0.95, 0.32, 0.05, x, -1.37, 0.36);
    cabinetPart(machine, glass, 0.89, 0.26, 0.06, x, -1.37, 0.39);
    for (let i = -4; i <= 4; i++) {
      const rib = cabinetPart(machine, metal, 0.012, 0.23, 0.022, x + i * 0.085, -1.36, 0.43);
      rib.rotation.z = -i * 0.10;
    }
  }
  cabinetPart(machine, metal, 2.99, 0.09, 0.25, -0.024, 0.683, 0.33);
  cabinetPart(machine, metal, 2.99, 0.09, 0.25, -0.024, -0.684, 0.33);
  for (const x of [-1.46, 1.41]) cabinetPart(machine, metal, 0.09, 1.35, 0.27, x, 0, 0.32);
  const marquee = canvasTexture(makeSign(1024, 256, (ctx) => {
    const panel = ctx.createLinearGradient(0, 0, 0, 256);
    panel.addColorStop(0, '#472024');
    panel.addColorStop(1, '#160b14');
    ctx.fillStyle = panel;
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#d5a85e';
    ctx.lineWidth = 9;
    ctx.strokeRect(15, 15, 994, 226);
    ctx.fillStyle = '#ffe2a1';
    ctx.font = 'bold 94px Georgia';
    ctx.fillText('CASH-NO', 512, 111);
    ctx.fillStyle = theme.accent;
    ctx.font = 'bold 40px Georgia';
    ctx.fillText(theme.name, 512, 185, 900);
  }));
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.60), new THREE.MeshBasicMaterial({ map: marquee }));
  cabinetPart(machine, metal, 2.52, 0.69, 0.085, 0, 1.13, -0.10, 0.042);
  badge.position.set(0, 1.13, -0.053);
  machine.add(badge);
  const lamp = new THREE.MeshStandardMaterial({ color: 0xffe4a4, emissive: 0xffb359, emissiveIntensity: 1.8 });
  const bulb = new THREE.SphereGeometry(0.052, 14, 10);
  const socket = new THREE.CylinderGeometry(0.073, 0.078, 0.037, 16);
  for (let i = 0; i <= 12; i++) {
    const angle = 0.12 + i * (Math.PI - 0.24) / 12;
    const light = new THREE.Mesh(bulb, lamp);
    light.position.set(1.84 * Math.cos(angle), 0.20 + 1.53 * Math.sin(angle), -0.15);
    machine.add(light);
    const housing = new THREE.Mesh(socket, metal);
    housing.rotation.x = Math.PI / 2;
    housing.position.copy(light.position).z -= 0.040;
    machine.add(housing);
  }
  return lamp;
}

export function createSlotCabinet(container, digital, theme, onControlPosition) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  container.append(renderer.domElement);
  renderer.domElement.dataset.scene = 'slot-cabinet-3d';

  const scene = new THREE.Scene();
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(environment, 0.12);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.79;
  environment.dispose();
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const cameraDistance = 6.65;
  camera.position.set(0.43, 0.23, cameraDistance);
  camera.lookAt(0, -0.01, 0);
  const machine = new THREE.Group();
  scene.add(machine);
  const set = buildCabinetSet(scene, theme.accent);
  const metal = new THREE.MeshStandardMaterial({
    color: 0xc68e45,
    metalness: 0.9,
    roughness: 0.21,
  });
  const controlMaterial = new THREE.MeshPhysicalMaterial({
    color: digital ? 0x751009 : 0xa50808,
    metalness: 0.2,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.13,
    emissive: 0x5b1000,
    emissiveIntensity: digital ? 0.58 : 0.18,
  });
  function part(geometry, material, parent, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function panel(parent, material, width, height, depth, x, y, z) {
    const radius = Math.min(width, height, depth) * 0.33;
    return part(new RoundedBoxGeometry(width, height, depth, 3, radius), material, parent, x, y, z);
  }

  let dirty = true;
  const lamp = buildClassicShell(machine, metal, theme);
  void set.ready.then(() => { dirty = true; }, () => {});
  const reelGeometry = makeReelGeometry();
  const reels = [-0.96, -0.025, 0.91].map((x) => {
    const material = new THREE.MeshStandardMaterial({
      roughness: 0.27, metalness: 0.06, emissive: 0x271b0e, emissiveIntensity: 0.13,
    });
    part(reelGeometry, material, machine, x, -0.01, -0.22);
    return { material, texture: null, phase: 0, rolling: false };
  });

  for (const x of [-0.493, 0.443]) {
    panel(machine, metal, 0.066, 1.27, 0.23, x, -0.006, 0.335);
  }
  const led = new THREE.MeshBasicMaterial({ color: theme.accent, toneMapped: false });
  panel(machine, led, 2.76, 0.014, 0.021, -0.024, 0.644, 0.59);
  panel(machine, led, 2.76, 0.014, 0.021, -0.024, -0.647, 0.59);
  const apertureShade = canvasTexture(makeSign(16, 256, (ctx) => {
    const shade = ctx.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, 'rgba(9,5,2,0.94)');
    shade.addColorStop(0.17, 'rgba(10,5,2,0.45)');
    shade.addColorStop(0.32, 'rgba(15,7,2,0)');
    shade.addColorStop(0.63, 'rgba(12,5,1,0)');
    shade.addColorStop(0.86, 'rgba(8,3,1,0.42)');
    shade.addColorStop(1, 'rgba(3,2,1,0.97)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 16, 256);
  }));
  part(new THREE.PlaneGeometry(2.78, 1.27), new THREE.MeshBasicMaterial({
    map: apertureShade, transparent: true, depthWrite: false, toneMapped: false,
  }), machine, -0.024, -0.006, 0.57);
  const glassSheen = canvasTexture(makeSign(256, 128, (ctx) => {
    const reflection = ctx.createLinearGradient(0, 0, 70, 128);
    reflection.addColorStop(0, '#fff1cd00');
    reflection.addColorStop(0.28, '#fff1cd28');
    reflection.addColorStop(0.47, '#fff1cd00');
    ctx.fillStyle = reflection;
    ctx.fillRect(0, 0, 256, 128);
  }));
  part(new THREE.PlaneGeometry(2.75, 1.24), new THREE.MeshBasicMaterial({
    map: glassSheen, transparent: true, depthWrite: false,
  }), machine, -0.024, -0.006, 0.60);

  const control = new THREE.Group();
  const hit = new THREE.Object3D();
  machine.add(control);
  if (digital) {
    control.position.set(1.79, -0.51, 0.23);
    const collar = part(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 48), metal, control, 0, 0, 0);
    collar.rotation.x = Math.PI / 2;
    const cap = part(new THREE.SphereGeometry(0.183, 40, 24), controlMaterial, control, 0, 0, 0.095);
    cap.scale.z = 0.53;
    hit.position.set(1.79, -0.51, 0.44);
    control.userData.cap = cap;
  } else {
    control.position.set(1.83, -0.08, 0.23);
    const socket = part(new THREE.SphereGeometry(0.215, 40, 24), metal, machine, 1.83, -0.08, 0.205);
    socket.scale.set(0.82, 1.09, 0.88);
    const stem = part(new THREE.CylinderGeometry(0.054, 0.073, 1.01, 28), metal, control, 0.202, 0.47, 0);
    stem.rotation.z = -0.41;
    const collar = part(new THREE.CylinderGeometry(0.158, 0.119, 0.105, 36), metal, control, 0.38, 0.903, 0);
    collar.rotation.z = -0.41;
    part(new THREE.SphereGeometry(0.203, 40, 24), controlMaterial, control, 0.417, 1.065, 0);
    hit.position.set(2.247, 0.985, 0.433);
  }
  machine.add(hit);

  const shadow = lightSlotCabinet(scene, renderer, machine);
  const reelFill = new THREE.SpotLight(0xffead5, 10, 4, 0.53, 0.90);
  reelFill.position.set(0, 0.6, 3);
  scene.add(reelFill, reelFill.target);
  const reelLight = new THREE.PointLight(theme.accent, 1.9, 3.2, 2);
  reelLight.position.set(0, 0.47, 1.29);
  scene.add(reelLight);

  let playing = false;
  let reelTexture;
  let previousFrame = 0;
  let motion = 0;
  const screenPoint = new THREE.Vector3();
  function resize() {
    const view = container.getBoundingClientRect();
    const frame = container.parentElement.getBoundingClientRect();
    if (!view.width || !view.height || !frame.width || !frame.height) return;
    const halfHeight = Math.max(1.97, 2.57 * frame.height / frame.width);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfHeight * view.height / frame.height / cameraDistance));
    camera.setViewOffset(view.width, view.height,
      view.width / 2 - (frame.left - view.left + frame.width / 2),
      view.height / 2 - (frame.top - view.top + frame.height / 2), view.width, view.height);
    camera.updateMatrixWorld();
    renderer.setSize(view.width, view.height, false);
    hit.getWorldPosition(screenPoint).project(camera);
    onControlPosition({
      x: (view.left - frame.left + (screenPoint.x + 1) * view.width / 2) / frame.width * 100,
      y: (view.top - frame.top + (1 - screenPoint.y) * view.height / 2) / frame.height * 100,
    });
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  observer.observe(container.parentElement);
  const stopGraphics = bindRendererSettings(renderer, renderer.getPixelRatio(), resize, null, () => { dirty = true; });
  const drawFrame = createFrameGate();
  renderer.setAnimationLoop((time) => {
    const delta = Math.min(Math.max((time - previousFrame) / 1000, 0), 0.05);
    previousFrame = time;
    const target = Number(playing);
    if (!dirty && motion === target && !reels.some((reel) => reel.rolling)) return;
    motion = Math.abs(motion - target) < 0.003 ? target : THREE.MathUtils.lerp(motion, target, 0.17);
    if (digital) control.userData.cap.position.z = 0.095 - 0.065 * motion;
    else control.rotation.x = 1.05 * motion;
    lamp.emissiveIntensity = 1.8 + 1.25 * motion;
    reelLight.intensity = 1.9 + 1.35 * motion;
    for (let i = 0; i < reels.length; i++) {
      const reel = reels[i];
      if (reel.rolling) reel.phase = (reel.phase + delta * (1.95 + i * 0.22)) % 1;
      if (reel.texture) reel.texture.offset.y = reel.phase - reel.texture.repeat.y / 2;
    }
    if (drawFrame(time)) {
      renderer.render(scene, camera);
      dirty = false;
    }
  });

  return {
    update(state) {
      playing = state.playing && state.stoppedCount < reels.length;
      if (!reelTexture) {
        reelTexture = makeReelTexture(state.icons);
        for (const reel of reels) {
          reel.texture = reelTexture.texture.clone();
          reel.material.map = reel.texture;
          reel.material.needsUpdate = true;
        }
      }
      for (let i = 0; i < reels.length; i++) {
        const reel = reels[i];
        reel.rolling = i >= state.stoppedCount;
        if (!reel.rolling) {
          const symbolIndex = Math.max(0, reelTexture.symbols.indexOf(state.reels[i]));
          reel.phase = 1 - (symbolIndex + 0.5) / reelTexture.symbols.length;
        }
      }
      dirty = true;
    },
    dispose() {
      stopGraphics();
      observer.disconnect();
      renderer.setAnimationLoop(null);
      set.detachAttendant();
      disposeCabinetMeshes(scene);
      shadow.dispose();
      reelTexture?.texture.dispose();
      reflections.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

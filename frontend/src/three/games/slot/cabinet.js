import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import cabinetImage from '../../../assets/slot/aureum-classic-cabinet.jpg';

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
export function createSlotCabinet(container, digital, theme, onControlPosition, onVisualError) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(environment, 0.12);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.62;
  environment.dispose();
  pmrem.dispose();
  const camera = new THREE.OrthographicCamera();
  camera.position.set(0, 0.03, 8.2);
  camera.lookAt(0, 0.03, 0);
  const machine = new THREE.Group();
  scene.add(machine);
  const metal = new THREE.MeshStandardMaterial({
    color: 0xe1a84f,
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

  // The artwork is a 3:2 optical front plate. The reel cylinders and controls sit in front of it.
  let dirty = true;
  let disposed = false;
  const shell = new THREE.MeshBasicMaterial({ color: 0x0e0c09, toneMapped: false });
  shell.onBeforeCompile = (shader) => {
    shader.uniforms.cabinetPaint = { value: new THREE.Color(theme.paint ?? '#ffffff') };
    shader.uniforms.paintMix = { value: theme.paint ? 1 : 0 };
    shader.fragmentShader = `uniform vec3 cabinetPaint;\nuniform float paintMix;\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec3 base = diffuseColor.rgb;
      float redPaint = smoothstep(0.55, 0.82, 1.0 - base.g / max(base.r, 0.001))
        * smoothstep(0.035, 0.18, base.r - base.b) * paintMix;
      vec3 tinted = cabinetPaint * (0.21 + 0.98 * base.r) + vec3(base.g * 0.14);
      diffuseColor.rgb = mix(base, tinted, redPaint) * 1.13 + 0.009;
    `);
  };
  part(new THREE.PlaneGeometry(6, 4), shell, machine, 0, 0, -0.12);
  const artwork = new THREE.TextureLoader().load(cabinetImage, (texture) => {
    if (disposed) return;
    shell.color.setHex(0xffffff);
    shell.map = texture;
    shell.needsUpdate = true;
    dirty = true;
  }, undefined, () => {
    if (!disposed) onVisualError();
  });
  artwork.colorSpace = THREE.SRGBColorSpace;
  artwork.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // The shadowed opening in the front plate is x=404..1118, y=350..677 at 1536x1024.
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

  scene.add(new THREE.HemisphereLight(0xffebd5, 0x281733, 1.32));
  const key = new THREE.DirectionalLight(0xffdcaa, 2.45);
  key.position.set(2, 5, 6);
  scene.add(key);
  const reelLight = new THREE.PointLight(theme.accent, 1.45, 3.2, 2);
  reelLight.position.set(0, 0.47, 1.29);
  scene.add(reelLight);
  const rim = new THREE.DirectionalLight(0xd4975d, 2.3);
  rim.position.set(-4, 1, -3);
  scene.add(rim);

  let playing = false;
  let reelTexture;
  let previousFrame = 0;
  let motion = 0;
  const screenPoint = new THREE.Vector3();
  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    const aspect = width / height;
    const span = Math.max(2.00, 2.97 / aspect);
    camera.left = -span * aspect;
    camera.right = span * aspect;
    camera.top = span;
    camera.bottom = -span;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height, false);
    hit.getWorldPosition(screenPoint).project(camera);
    onControlPosition({ x: (screenPoint.x + 1) * 50, y: (1 - screenPoint.y) * 50 });
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  renderer.setAnimationLoop((time) => {
    const delta = Math.min(Math.max((time - previousFrame) / 1000, 0), 0.05);
    previousFrame = time;
    const target = Number(playing);
    if (!dirty && motion === target && !reels.some((reel) => reel.rolling)) return;
    motion = Math.abs(motion - target) < 0.003 ? target : THREE.MathUtils.lerp(motion, target, 0.17);
    if (digital) control.userData.cap.position.z = 0.095 - 0.065 * motion;
    else control.rotation.x = 1.05 * motion;
    for (let i = 0; i < reels.length; i++) {
      const reel = reels[i];
      if (reel.rolling) reel.phase = (reel.phase + delta * (1.95 + i * 0.22)) % 1;
      if (reel.texture) reel.texture.offset.y = reel.phase - reel.texture.repeat.y / 2;
    }
    renderer.render(scene, camera);
    dirty = false;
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
      disposed = true;
      observer.disconnect();
      renderer.setAnimationLoop(null);
      machine.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      artwork.dispose();
      apertureShade.dispose();
      reelTexture?.texture.dispose();
      reels.forEach((reel) => reel.texture?.dispose());
      reflections.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

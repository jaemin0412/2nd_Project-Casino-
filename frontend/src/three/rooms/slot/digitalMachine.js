import * as THREE from 'three';
import { slotMachineThemes } from '../../../games/slot/machineThemes.js';

const screenWidth = 512;
const cabinetPalettes = {
  'slot-right-1': { title: 'NOVA ORBIT', subtitle: '5 REELS · MULTILINE', edge: 0x548cff,
    light: 0x81e8ff, backdrop: ['#16092f', '#12184f', '#03152c'], glow: 'rgba(97,121,255,0.65)' },
  'slot-right-2': { title: 'PRISM VAULT', subtitle: 'FREE SPINS', edge: 0xb55af5,
    light: 0xf0a8ff, backdrop: ['#24113c', '#412151', '#190e25'], glow: 'rgba(193,90,231,0.65)' },
  'slot-right-3': { title: 'SOLAR TREASURE', subtitle: 'HOLD & SPIN', edge: 0xe8a345,
    light: 0xffdd8b, backdrop: ['#2c1409', '#4a2c15', '#1a1321'], glow: 'rgba(233,151,64,0.67)' },
};

function drawSpace(ctx, height, palette) {
  const space = ctx.createLinearGradient(0, 0, screenWidth, height);
  space.addColorStop(0, palette.backdrop[0]);
  space.addColorStop(0.55, palette.backdrop[1]);
  space.addColorStop(1, palette.backdrop[2]);
  ctx.fillStyle = space;
  ctx.fillRect(0, 0, screenWidth, height);

  const glow = ctx.createRadialGradient(368, height * 0.32, 8, 368, height * 0.32, 275);
  glow.addColorStop(0, palette.glow);
  glow.addColorStop(1, 'rgba(66, 30, 133, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, screenWidth, height);

  for (let i = 0; i < 116; i++) {
    const x = (i * 173 + 33) % screenWidth;
    const y = (i * i * 17 + 11 * i) % height;
    ctx.fillStyle = i % 5 === 0 ? '#c5ecff' : '#786ca7';
    ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
  }
}

function drawPlanet(ctx, x, y, radius) {
  const glow = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.45, 2, x, y, radius);
  glow.addColorStop(0, '#d5a0ff');
  glow.addColorStop(0.54, '#5b46c9');
  glow.addColorStop(1, '#1a1458');
  ctx.strokeStyle = '#b98aff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 1.42, radius * 0.31, -0.37, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 1.42, radius * 0.31, -0.37, 0, Math.PI);
  ctx.stroke();
}

function screenMaterial(height, draw, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = screenWidth;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawSpace(ctx, height, palette);
  draw(ctx, palette);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

function drawMarquee(ctx, palette) {
  ctx.fillStyle = '#edddff';
  ctx.font = '600 27px sans-serif';
  ctx.fillText('A U R E U M', 38, 74);
  ctx.fillStyle = palette.accent;
  ctx.font = 'bold 66px sans-serif';
  ctx.fillText(palette.title, 33, 151, 446);
}

function drawGem(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 31);
  ctx.lineTo(x + 27, y - 6);
  ctx.lineTo(x, y + 33);
  ctx.lineTo(x - 27, y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 27, y - 6);
  ctx.lineTo(x + 27, y - 6);
  ctx.moveTo(x, y - 31);
  ctx.lineTo(x, y + 33);
  ctx.stroke();
}

function drawCoin(ctx, x, y, radius) {
  const shine = ctx.createRadialGradient(x - radius / 3, y - radius / 3, 0, x, y, radius);
  shine.addColorStop(0, '#fff1a5');
  shine.addColorStop(0.66, '#e9a334');
  shine.addColorStop(1, '#8a4620');
  ctx.fillStyle = shine;
  ctx.strokeStyle = '#fff0a8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawReelDisplay(ctx, palette) {
  if (palette.id === 'slot-right-1') {
    drawPlanet(ctx, 369, 146, 87);
    drawPlanet(ctx, 126, 170, 42);
  } else if (palette.id === 'slot-right-2') {
    drawGem(ctx, 350, 136, '#f078fa');
    drawGem(ctx, 250, 200, '#ba79ff');
    drawGem(ctx, 153, 160, '#a6a0ff');
  } else {
    drawCoin(ctx, 300, 151, 87);
    drawCoin(ctx, 147, 190, 38);
  }
  ctx.fillStyle = palette.accent;
  ctx.font = '600 28px sans-serif';
  ctx.fillText(palette.subtitle, 30, 57);
  ctx.fillStyle = 'rgba(5,11,37,0.86)';
  ctx.fillRect(32, 302, 448, 301);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 302, 448, 301);

  const colors = ['#ad66fb', '#41cde9', '#e7ac4c', '#f477c1', '#5c81f2'];
  const reelCount = palette.id === 'slot-right-2' ? 3 : 5;
  const cellWidth = 444 / reelCount;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < reelCount; col++) {
      const x = 36 + col * cellWidth;
      const y = 306 + row * 98;
      ctx.fillStyle = row === 1 ? '#172757' : '#111c45';
      ctx.fillRect(x + 2, y + 2, cellWidth - 4, 94);
      if (palette.id === 'slot-right-3' && (row + col) % 2 === 0) drawCoin(ctx, x + cellWidth / 2, y + 49, 27);
      else drawGem(ctx, x + cellWidth / 2, y + 49, colors[(row * 2 + col) % colors.length]);
    }
  }

  ctx.fillStyle = '#bfdaff';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('BET', 34, 642);
  ctx.fillText('CREDITS', 192, 642);
  ctx.fillText('WIN', 419, 642);
}

function addBox(group, material, size, position) {
  const box = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  box.position.set(...position);
  group.add(box);
  return box;
}

function makeEdgeGlow(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, 64, 0);
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  return new THREE.MeshBasicMaterial({
    color,
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
}

function addScreen(cabinet, materials, screen, width, height, y, z, tilt) {
  const panel = new THREE.Group();
  panel.position.set(0, y, z);
  panel.rotation.x = tilt;
  addBox(panel, materials.trim, [width + 0.11, height + 0.09, 0.055], [0, 0, 0]);
  addBox(panel, materials.black, [width + 0.051, height + 0.049, 0.046], [0, 0, 0.017]);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screen);
  glass.position.z = 0.043;
  panel.add(glass);

    for (const side of [-1, 1]) {
    const x = side * (width / 2 + 0.039);

    addBox(panel, materials.button, [0.024, height + 0.048, 0.025], [x, 0, 0.04]);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, height + 0.075),
      materials.edgeGlow,
    );
    glow.position.set(x, 0, 0.057);
    panel.add(glow);
  }
    for (const side of [-1, 1]) {
    const y = side * (height / 2 + 0.024);
    const edgeWidth = width + 0.102;

    addBox(panel, materials.button, [edgeWidth, 0.024, 0.025], [0, y, 0.04]);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, edgeWidth),
      materials.edgeGlow,
    );
    glow.rotation.z = Math.PI / 2;
    glow.position.set(0, y, 0.057);
    panel.add(glow);
  }
  cabinet.add(panel);
  return glass;
}

function makeCabinet(id) {
  const cabinet = new THREE.Group();
  const palette = { ...cabinetPalettes[id], accent: slotMachineThemes[id].accent, id };
  const materials = {
        black: new THREE.MeshStandardMaterial({
      color: 0x302d38,
      metalness: 0.22,
      roughness: 0.44,
      emissive: 0x6a6174,
      emissiveIntensity: 0.16,
    }),
    trim: new THREE.MeshStandardMaterial({
      color: 0x878493,
      metalness: 0.32,
      roughness: 0.36,
      emissive: palette.edge,
      emissiveIntensity: 0.16,
    }),
    edgeGlow: makeEdgeGlow(palette.edge),
    edge: new THREE.MeshBasicMaterial({ color: palette.edge, toneMapped: false }),
    button: new THREE.MeshBasicMaterial({ color: palette.light, toneMapped: false }),
  };

  const profile = new THREE.Shape();
  profile.moveTo(-0.37, 0.065);
  for (const [z, y] of [[0.40, 0.065], [0.46, 0.81], [0.59, 0.99], [0.59, 1.045],
    [0.40, 1.09], [0.17, 2.27], [0.06, 2.375], [-0.30, 2.375], [-0.49, 2.13], [-0.49, 0.25]]) {
    profile.lineTo(z, y);
  }
  profile.closePath();
  const bodyGeometry = new THREE.ExtrudeGeometry(profile, {
    depth: 0.86, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 2,
  });
  bodyGeometry.rotateY(-Math.PI / 2);
  bodyGeometry.translate(0.43, 0, 0);
  cabinet.add(new THREE.Mesh(bodyGeometry, materials.black));

  addBox(cabinet, materials.trim, [0.96, 0.062, 1.10], [0, 0.036, 0.035]);
  addBox(cabinet, materials.edge, [0.93, 0.017, 0.017], [0, 0.065, 0.587]);
  addBox(cabinet, materials.black, [0.81, 0.59, 0.036], [0, 0.46, 0.443]);
  addBox(cabinet, materials.trim, [0.91, 0.065, 0.45], [0, 1.025, 0.42]);
  addBox(cabinet, materials.black, [0.85, 0.034, 0.41], [0, 1.069, 0.42]);

  const display = addScreen(cabinet, materials, screenMaterial(680, drawReelDisplay, palette), 0.75, 0.88, 1.58, 0.355, -0.192);
  display.name = 'slot-live-display';
  addScreen(cabinet, materials, screenMaterial(208, drawMarquee, palette), 0.75, 0.31, 2.19, 0.23, -0.192);

  for (const x of [-0.30, -0.19, -0.08, 0.03]) {
    addBox(cabinet, materials.button, [0.075, 0.022, 0.055], [x, 1.097, 0.55]);
  }
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.114, 0.036, 24), materials.trim);
  button.position.set(0.27, 1.102, 0.53);
  cabinet.add(button);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.092, 0.018, 24), materials.button);
  cap.position.set(0.27, 1.13, 0.53);
  cabinet.add(cap);

  return cabinet;
}

export function addDigitalSlotBank(group, placements) {
  const cabinets = new Map();
  for (const { id, pos: [x, y, z], rotY } of placements) {
    if (!cabinets.has(id)) cabinets.set(id, makeCabinet(id));
    const cabinet = cabinets.get(id);
    for (const offset of [-0.56, 0.56]) {
      const instance = cabinet.clone();
      instance.position.set(x, y, z + offset);
      instance.rotation.y = rotY;
      instance.userData.slotMachineId = id;
      group.add(instance);
    }
  }
}

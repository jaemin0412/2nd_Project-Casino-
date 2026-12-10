import * as THREE from 'three';

const screenWidth = 512;

function drawSpace(ctx, height) {
  const space = ctx.createLinearGradient(0, 0, screenWidth, height);
  space.addColorStop(0, '#16092f');
  space.addColorStop(0.55, '#12184f');
  space.addColorStop(1, '#03152c');
  ctx.fillStyle = space;
  ctx.fillRect(0, 0, screenWidth, height);

  const glow = ctx.createRadialGradient(368, height * 0.32, 8, 368, height * 0.32, 275);
  glow.addColorStop(0, 'rgba(128, 83, 255, 0.65)');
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

function screenMaterial(height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = screenWidth;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawSpace(ctx, height);
  draw(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

function drawMarquee(ctx) {
  drawPlanet(ctx, 406, 106, 52);
  ctx.fillStyle = '#edddff';
  ctx.font = '600 27px sans-serif';
  ctx.fillText('A U R E U M', 38, 74);
  ctx.fillStyle = '#b5edff';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('NOVA', 33, 151);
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

function drawReelDisplay(ctx) {
  drawPlanet(ctx, 369, 146, 87);
  drawPlanet(ctx, 126, 170, 42);
  ctx.fillStyle = '#83dffc';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('DEEP SPACE', 30, 61);
  ctx.fillStyle = 'rgba(5,11,37,0.86)';
  ctx.fillRect(32, 302, 448, 301);
  ctx.strokeStyle = '#5b8af6';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 302, 448, 301);

  const colors = ['#ad66fb', '#41cde9', '#e7ac4c', '#f477c1', '#5c81f2'];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 36 + col * 148;
      const y = 306 + row * 98;
      ctx.fillStyle = row === 1 ? '#172757' : '#111c45';
      ctx.fillRect(x + 2, y + 2, 144, 94);
      drawGem(ctx, x + 74, y + 49, colors[(row * 2 + col) % colors.length]);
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
    addBox(panel, materials.purple, [0.017, height + 0.048, 0.022],
      [side * (width / 2 + 0.039), 0, 0.035]);
  }
  cabinet.add(panel);
}

function makeCabinet() {
  const cabinet = new THREE.Group();
  const materials = {
    black: new THREE.MeshStandardMaterial({ color: 0x16141c, metalness: 0.28, roughness: 0.42 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x626170, metalness: 0.42, roughness: 0.32 }),
    purple: new THREE.MeshBasicMaterial({ color: 0xbc49ff, toneMapped: false }),
    cyan: new THREE.MeshBasicMaterial({ color: 0x2bdbef, toneMapped: false }),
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
  addBox(cabinet, materials.purple, [0.93, 0.017, 0.017], [0, 0.065, 0.587]);
  addBox(cabinet, materials.black, [0.81, 0.59, 0.036], [0, 0.46, 0.443]);
  addBox(cabinet, materials.trim, [0.91, 0.065, 0.45], [0, 1.025, 0.42]);
  addBox(cabinet, materials.black, [0.85, 0.034, 0.41], [0, 1.069, 0.42]);

  addScreen(cabinet, materials, screenMaterial(680, drawReelDisplay), 0.75, 0.88, 1.58, 0.355, -0.192);
  addScreen(cabinet, materials, screenMaterial(208, drawMarquee), 0.75, 0.31, 2.19, 0.23, -0.192);

  for (const x of [-0.30, -0.19, -0.08, 0.03]) {
    addBox(cabinet, materials.cyan, [0.075, 0.022, 0.055], [x, 1.097, 0.55]);
  }
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.114, 0.036, 24), materials.trim);
  button.position.set(0.27, 1.102, 0.53);
  cabinet.add(button);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.092, 0.018, 24), materials.cyan);
  cap.position.set(0.27, 1.13, 0.53);
  cabinet.add(cap);

  return cabinet;
}

export function addDigitalSlotBank(group, placements) {
  const cabinet = makeCabinet();
  for (const { pos: [x, y, z], rotY } of placements) {
    for (const offset of [-0.56, 0.56]) {
      const instance = cabinet.clone();
      instance.position.set(x, y, z + offset);
      instance.rotation.y = rotY;
      group.add(instance);
    }
  }
}

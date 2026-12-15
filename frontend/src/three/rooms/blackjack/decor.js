import * as T from 'three';
import { roundedBlock, canvasSign, cityTexture } from '../../common/casinoDecor.js';
import { BLACKJACK_SIZE as SIZE } from './layout.js';

function marbleTexture({ floor = false, side = 0 } = {}) {
  const c = document.createElement('canvas');
  c.width = floor ? 1536 : 1536;
  c.height = floor ? 1536 : 768;
  const x = c.getContext('2d'),
    w = c.width,
    h = c.height;
  const gradient = x.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#171b26');
  gradient.addColorStop(0.45, '#10131b');
  gradient.addColorStop(1, '#24232a');
  x.fillStyle = gradient;
  x.fillRect(0, 0, w, h);
  let seed = floor ? 271 : side + 319;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Deterministic branching stone veins: one texture per room surface, no per-frame work.
  for (let i = 0; i < 90; i++) {
    const startX = rand() * w,
      startY = rand() * h,
      color = side < 0 ? '#437bb8' : side > 0 ? '#9d424d' : i % 3 ? '#8a919c' : '#b69b70';
    x.beginPath();
    x.moveTo(startX, startY);
    let px = startX,
      py = startY;
    for (let n = 0; n < 14; n++) {
      const ox = px,
        oy = py;
      px += (rand() - 0.35) * 100;
      py += (rand() - 0.45) * 65;
      x.quadraticCurveTo(ox + (px - ox) * 0.45, oy - 12, (ox + px) / 2, (oy + py) / 2);
    }
    x.strokeStyle = color;
    x.globalAlpha = 0.025 + rand() * 0.09;
    x.lineWidth = 0.5 + rand() * 2;
    x.stroke();
    if (i % 3 === 0) {
      x.globalAlpha = 0.035;
      x.lineWidth = 15;
      x.stroke();
    }
  }
  x.globalAlpha = 1;
  if (!floor) {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, side > 0 ? '#9d1d3828' : '#1761b934');
    g.addColorStop(0.5, '#10131b00');
    g.addColorStop(1, side < 0 ? '#15499e28' : '#9b283c30');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ae8b50';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(-40, h * 0.94);
    x.bezierCurveTo(w * 0.25, h * 0.15, w * 0.72, h * 0.04, w + 80, h * 0.45);
    x.stroke();
    x.beginPath();
    x.moveTo(-60, h * 0.78);
    x.bezierCurveTo(w * 0.28, h * 0.94, w * 0.7, h * 0.78, w + 80, 60);
    x.stroke();
    for (let i = 1; i < 6; i++) {
      x.fillStyle = '#00000060';
      x.fillRect((w * i) / 6, 0, 4, h);
      x.fillStyle = '#c9a56866';
      x.fillRect((w * i) / 6 + 4, 0, 1, h);
    }
  } else {
    x.strokeStyle = '#8d744b55';
    x.lineWidth = 1;
    for (let p = 0; p <= w; p += w / 6) {
      x.beginPath();
      x.moveTo(p, 0);
      x.lineTo(p, h);
      x.moveTo(0, p);
      x.lineTo(w, p);
      x.stroke();
    }
    for (const r of [230, 238, 500]) {
      x.strokeStyle = r < 300 ? '#c4a26b' : '#876f45';
      x.lineWidth = r === 230 ? 3 : 1.5;
      x.beginPath();
      x.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      x.stroke();
    }
  }
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The west wall is rebuilt with a genuine opening; the original full wall is removed.
function westWallGeometry(depth) {
  const s = new T.Shape();
  s.moveTo(-12, 0);
  s.lineTo(12, 0);
  s.lineTo(12, 13);
  s.lineTo(-12, 13);
  s.closePath();
  const hole = new T.Path();
  for (let i = 0; i <= 32; i++) {
    const a = (-i / 32) * Math.PI * 2,
      r = 1 + 0.05 * Math.sin(i * 2.7),
      u = 2.8 + Math.cos(a) * 2.25 * r,
      y = 3.35 + Math.sin(a) * 2.3 * r;
    i ? hole.lineTo(u, y) : hole.moveTo(u, y);
  }
  hole.closePath();
  s.holes.push(hole);
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 12) / 24, uv.getY(i) / 13);
  g.rotateY(Math.PI / 2);
  return g;
}

export function buildBlackjackArchitecture(group) {
  const gold = new T.MeshStandardMaterial({ color: 0xc1a06a, metalness: 0.7, roughness: 0.33 }),
    dark = new T.MeshStandardMaterial({ color: 0x12151c, roughness: 0.45, metalness: 0.23 });
  const box = (w, h, d, x, y, z, mat = gold) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const old = group.children.find(
    (o) => o.isMesh && o.geometry.parameters?.width === 0.4 && Math.abs(o.position.x + 12.2) < 0.05,
  );
  if (old) {
    group.remove(old);
    old.geometry.dispose();
  }
  const westBase = new T.Mesh(westWallGeometry(0.4), dark);
  westBase.name = 'blackjack-west-wall-with-opening';
  westBase.position.x = -12.4;
  group.add(westBase);
  const leftMap = marbleTexture({ side: -1 }),
    rightMap = marbleTexture({ side: 1 }),
    backMap = marbleTexture();
  const left = new T.Mesh(
    westWallGeometry(0.018),
    new T.MeshStandardMaterial({ map: leftMap, roughness: 0.52, metalness: 0.16 }),
  );
  left.position.x = -11.99;
  left.name = 'blackjack-cut-marble-wall';
  group.add(left);
  for (const [w, h, x, y, z, rot, map] of [
    [24, 13, 0, 6.5, -11.97, 0, backMap],
    [24, 13, 0, 6.5, 11.97, Math.PI, backMap],
    [24, 13, 11.97, 6.5, 0, -Math.PI / 2, rightMap],
  ]) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.16 }),
    );
    m.position.set(x, y, z);
    m.rotation.y = rot;
    group.add(m);
  }
  const floor = new T.Mesh(
    new T.PlaneGeometry(24, 24),
    new T.MeshStandardMaterial({
      map: marbleTexture({ floor: true }),
      roughness: 0.27,
      metalness: 0.42,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.004;
  floor.name = 'blackjack-marble-floor';
  group.add(floor);
  // Golden skirting and ceiling coves stay inside the expanded shell.
  for (const y of [0.15, 12.7]) {
    box(23.8, 0.055, 0.07, 0, y, -11.88);
    box(23.8, 0.055, 0.07, 0, y, 11.88);
    box(0.07, 0.055, 23.8, -11.88, y, 0);
    box(0.07, 0.055, 23.8, 11.88, y, 0);
  }
  for (const x of [-11.45, -7.6, -3.8, 3.8, 7.6, 11.45]) box(0.055, 12.5, 0.05, x, 6.45, -11.9);
  const city = new T.Mesh(
    new T.PlaneGeometry(15.8, 5.2),
    new T.MeshBasicMaterial({ map: cityTexture(), toneMapped: false }),
  );
  city.position.set(0, 4.35, -11.92);
  city.name = 'blackjack-city-mural';
  group.add(city);
  for (const x of [-8, 8]) box(0.055, 5.35, 0.035, x, 4.35, -11.88);
  for (const y of [1.7, 7.0]) box(16.05, 0.055, 0.035, 0, y, -11.88);
  const warm = new T.MeshBasicMaterial({ color: 0xe6bd79 }),
    blue = new T.MeshBasicMaterial({ color: 0x326bff }),
    red = new T.MeshBasicMaterial({ color: 0xf24050 });
  for (const x of [-10.3, 10.3]) {
    box(0.05, 0.025, 20.5, x, 12.78, 0, warm);
    box(0.045, 0.035, 22.5, x < 0 ? -11.72 : 11.72, 12.52, 0, x < 0 ? blue : red);
  }
  for (const z of [-10.3, 10.3]) box(20.6, 0.025, 0.05, 0, 12.78, z, warm);
  for (const x of [-7.7, 7.7])
    for (const z of [-6.5, 0, 6.5]) {
      const p = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.055, 16), dark);
      p.position.set(x, 12.65, z);
      group.add(p);
      const lamp = new T.Mesh(new T.CircleGeometry(0.13, 16), warm);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(x, 12.615, z);
      group.add(lamp);
    }
  for (const x of [-10, 10]) {
    box(0.22, 2.8, 0.17, x, 4.5, -11.75, dark);
    box(0.055, 2.45, 0.1, x, 4.5, -11.64, warm);
  }
  const title = canvasSign('CASH-NO · AVENGERS HALL', 'BLACKJACK 21 · HEROES ASSEMBLE', 7.4, 1.0);
  title.position.set(0, 8.2, -11.86);
  group.add(title);
  return { gold, dark };
}

export function buildBlackjackReception(group) {
  const desk = new T.Group();
  desk.name = 'blackjack-avengers-reception';
  desk.position.set(7.8, 0, 7.7);
  group.add(desk);
  const base = roundedBlock(3.0, 1.05, 1.12, 0x131b28, {
    radius: 0.12,
    metalness: 0.38,
    roughness: 0.38,
  });
  base.position.y = 0.535;
  desk.add(base);
  const top = roundedBlock(3.14, 0.085, 1.24, 0x292e38, {
    radius: 0.03,
    metalness: 0.52,
    roughness: 0.24,
  });
  top.position.y = 1.1;
  desk.add(top);
  const strip = new T.MeshBasicMaterial({ color: 0x7ad9ff });
  for (const y of [0.18, 0.98]) {
    const m = new T.Mesh(new T.BoxGeometry(2.65, 0.018, 0.015), strip);
    m.position.set(0, y, 0.705);
    desk.add(m);
  }
  const arc = new T.Mesh(new T.TorusGeometry(0.23, 0.018, 8, 48), strip);
  arc.position.set(-1.05, 0.57, 0.715);
  desk.add(arc);
  const a = canvasSign('A', 'ASSEMBLE', 0.3, 0.3);
  a.position.set(-1.05, 0.57, 0.725);
  desk.add(a);
  const sign = canvasSign('AVENGERS CONCIERGE', '게임 안내 · 중앙 테이블로 이동하세요', 1.92, 0.42);
  sign.position.set(0.32, 0.59, 0.725);
  desk.add(sign);
  const screen = new T.Mesh(
    new T.BoxGeometry(0.48, 0.3, 0.035),
    new T.MeshStandardMaterial({ color: 0x07121d, emissive: 0x175478, emissiveIntensity: 0.6 }),
  );
  screen.position.set(0.65, 1.33, -0.12);
  screen.rotation.x = -0.18;
  desk.add(screen);
  return desk;
}

export function buildHeroStages(group) {
  const dark = new T.MeshStandardMaterial({ color: 0x141b22, metalness: 0.4, roughness: 0.5 });
  for (const [x, z, r, color] of [
    [-8.6, -2.8, 2.7, 0x80c96a],
    [8.4, -2.8, 2.55, 0x6ebeff],
  ]) {
    const disc = new T.Mesh(new T.CylinderGeometry(r, r, 0.07, 64), dark);
    disc.position.set(x, 0.04, z);
    group.add(disc);
    const ring = new T.Mesh(
      new T.TorusGeometry(r - 0.1, 0.018, 6, 96),
      new T.MeshBasicMaterial({ color }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.09, z);
    group.add(ring);
  }
  const rockMat = new T.MeshStandardMaterial({ color: 0x59574e, roughness: 0.95 }),
    rocks = new T.InstancedMesh(new T.DodecahedronGeometry(0.16, 0), rockMat, 24),
    matrix = new T.Matrix4(),
    q = new T.Quaternion();
  for (let i = 0; i < 24; i++) {
    const x = -10.8 + (i % 4) * 0.28,
      z = -5.5 + Math.floor(i / 4) * 1.0;
    matrix.compose(
      new T.Vector3(x, 0.1, z),
      q.setFromEuler(new T.Euler(i * 0.7, i * 0.3, 0)),
      new T.Vector3(1 + (i % 3) * 0.4, 0.5 + (i % 2) * 0.4, 0.8),
    );
    rocks.setMatrixAt(i, matrix);
  }
  group.add(rocks);
  for (const [x, z, title, sub, color] of [
    [-8.6, -0.15, 'HULK · BREACH', 'GAMMA CONTAINMENT', '#a1d38c'],
    [8.4, -0.15, 'THOR · THUNDER', 'ASGARD ENERGY FIELD', '#a6d7ff'],
  ]) {
    const s = canvasSign(title, sub, 2.3, 0.5);
    s.position.set(x, 0.55, z);
    group.add(s);
  }
}

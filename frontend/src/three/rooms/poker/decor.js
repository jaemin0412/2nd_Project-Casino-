import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const velvet = new T.MeshStandardMaterial({ color: 0x073c30, roughness: 0.82 });
export const gold = new T.MeshStandardMaterial({
  color: 0xc6a15a,
  metalness: 0.82,
  roughness: 0.26,
});
export const black = new T.MeshStandardMaterial({
  color: 0x111214,
  metalness: 0.25,
  roughness: 0.48,
});
export function walnutMaterial() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#29190f';
  x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 130; i++) {
    x.strokeStyle = i % 3 ? 'rgba(135,87,40,.2)' : 'rgba(8,5,3,.4)';
    x.lineWidth = 0.5 + (i % 3) * 0.5;
    x.beginPath();
    x.moveTo(0, i * 2);
    x.bezierCurveTo(170, i * 2 + Math.sin(i) * 8, 330, i * 2 - Math.cos(i) * 8, 512, i * 2);
    x.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: 0.38, metalness: 0.08 });
}
export function paddedBack(g, w, h, x, y, z, material = velvet) {
  const shape = new T.Shape(),
    r = Math.min(0.22, w * 0.25);
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h - r);
  shape.quadraticCurveTo(w / 2, h, w / 2 - r, h);
  shape.lineTo(-w / 2 + r, h);
  shape.quadraticCurveTo(-w / 2, h, -w / 2, h - r);
  shape.closePath();
  const mesh = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.028,
      bevelThickness: 0.025,
      curveSegments: 12,
    }),
    material,
  );
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
export const glow = new T.MeshBasicMaterial({ color: 0xffd99b });
export function box(g, w, h, d, x, y, z, mat = gold) {
  const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.22), mat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
export function cyl(g, r, h, x, y, z, mat = gold) {
  const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 24), mat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
export function sign(text, subtitle, w = 2.8, h = 0.7) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#101c18';
  x.fillRect(0, 0, 1024, 256);
  x.strokeStyle = '#c6a15a';
  x.lineWidth = 7;
  x.strokeRect(10, 10, 1004, 236);
  x.textAlign = 'center';
  x.fillStyle = '#efd6a1';
  x.font = 'bold 65px Georgia';
  x.fillText(text, 512, 115);
  x.font = '28px sans-serif';
  x.fillStyle = '#b9c7bd';
  x.fillText(subtitle, 512, 185);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }));
}
export function fanPanel(g, x, y, z, yaw = 0, w = 3, h = 4.8) {
  const p = new T.Group();
  p.position.set(x, y, z);
  p.userData.ignoreCollision = true;
  p.rotation.y = yaw;
  box(p, w, h, 0.09, 0, 0, 0, velvet);
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * 0.44 + (i * Math.PI * 0.88) / 12;
    const length = Math.min(h * 0.86, (w * 0.47) / Math.max(0.01, Math.abs(Math.sin(a))));
    const b = box(
      p,
      0.015,
      length,
      0.025,
      Math.sin(a) * length * 0.5,
      -h * 0.44 + Math.cos(a) * length * 0.5,
      0.06,
    );
    b.rotation.z = -a;
  }
  for (const dx of [-w / 2, w / 2]) box(p, 0.045, h, 0.055, dx, 0, 0.08);
  g.add(p);
  return p;
}
export function sconce(g, x, y, z, yaw = 0) {
  const p = new T.Group();
  p.position.set(x, y, z);
  p.rotation.y = yaw;
  box(p, 0.15, 1.18, 0.18, 0, 0, 0, black);
  for (const a of [-0.1, 0, 0.1]) {
    const tube = cyl(p, 0.025, 0.84, a, 0, 0.13, glow);
  }
  box(p, 0.4, 0.06, 0.23, 0, 0.6, 0);
  box(p, 0.4, 0.06, 0.23, 0, -0.6, 0);
  g.add(p);
  return p;
}
export function sofa(g, x, z, yaw = 0, w = 2.5) {
  const p = new T.Group();
  p.position.set(x, 0, z);
  p.rotation.y = yaw;
  box(p, w + 0.12, 0.14, 1, 0, 0.29, 0, black);
  box(p, w + 0.13, 0.04, 1.01, 0, 0.22, 0, gold);
  const n = Math.max(2, Math.round(w / 1.1));
  for (let i = 0; i < n; i++)
    box(
      p,
      (w - 0.25) / n - 0.025,
      0.29,
      0.82,
      -(w - 0.25) / 2 + ((i + 0.5) * (w - 0.25)) / n,
      0.52,
      0.04,
      velvet,
    );
  paddedBack(p, w, 0.78, 0, 0.49, -0.43);
  for (const dx of [-w / 2, w / 2]) {
    const arm = new T.Mesh(new T.CapsuleGeometry(0.13, 0.64, 5, 14), velvet);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(dx, 0.74, 0.02);
    p.add(arm);
  }
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < Math.floor(w / 0.35); i++) {
      const button = new T.Mesh(
        new T.SphereGeometry(0.019, 8, 6),
        new T.MeshStandardMaterial({ color: 0x0c291f, roughness: 1 }),
      );
      button.scale.z = 0.3;
      button.position.set(-w / 2 + 0.25 + i * 0.35, 0.76 + row * 0.26, -0.277);
      p.add(button);
    }
  for (const dx of [-w * 0.38, w * 0.38])
    for (const dz of [-0.3, 0.3]) cyl(p, 0.035, 0.17, dx, 0.1, dz);
  g.add(p);
  return p;
}
export function chair(g, seat) {
  const p = new T.Group();
  p.name = seat.id;
  p.position.set(seat.x, 0, seat.z);
  p.rotation.y = seat.yaw;
  cyl(p, 0.34, 0.08, 0, 0.41, 0, gold);
  box(p, 0.69, 0.23, 0.65, 0, 0.53, 0, velvet);
  paddedBack(p, 0.77, 0.78, 0, 0.48, -0.4, gold);
  paddedBack(p, 0.7, 0.72, 0, 0.51, -0.365, velvet);
  for (const dx of [-0.33, 0.33]) {
    const arm = new T.Mesh(new T.CapsuleGeometry(0.075, 0.37, 4, 12), velvet);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(dx, 0.72, 0.02);
    p.add(arm);
    cyl(p, 0.025, 0.2, dx, 0.59, 0.17, gold);
  }
  for (const dx of [-0.23, 0.23])
    for (const dz of [-0.21, 0.21]) cyl(p, 0.025, 0.4, dx, 0.21, dz, gold);
  for (const dx of [-0.18, 0, 0.18]) {
    const button = new T.Mesh(new T.SphereGeometry(0.015, 8, 6), gold);
    button.position.set(dx, 0.92, -0.2);
    p.add(button);
  }
  const led = new T.Mesh(
    new T.TorusGeometry(0.33, 0.012, 6, 32),
    new T.MeshBasicMaterial({ color: 0x8c713a }),
  );
  led.rotation.x = -Math.PI / 2;
  led.position.y = 0.39;
  led.name = seat.id + '-light';
  p.add(led);
  g.add(p);
  return p;
}
export function plant(g, x, z, scale = 1) {
  const p = new T.Group();
  p.position.set(x, 0, z);
  p.scale.setScalar(scale);
  cyl(p, 0.25, 0.5, 0, 0.25, 0, black);
  cyl(p, 0.27, 0.035, 0, 0.51, 0);
  cyl(p, 0.04, 1.15, 0, 0.95, 0, new T.MeshStandardMaterial({ color: 0x66502c, roughness: 1 }));
  const leaf = new T.MeshStandardMaterial({ color: 0x1c6741, roughness: 0.9, side: T.DoubleSide });
  for (let i = 0; i < 11; i++) {
    const a = i * 2.399;
    const m = new T.Mesh(new T.PlaneGeometry(0.25, 0.95, 1, 4), leaf);
    m.position.set(Math.sin(a) * 0.3, 1.48 + Math.cos(i) * 0.13, Math.cos(a) * 0.3);
    m.rotation.set(0.5, a, 0.4);
    p.add(m);
  }
  g.add(p);
}
let bottleGeometry, labelMaterial;
const glassMaterials = [0x153e2c, 0x4d2615, 0x173233].map(
  (color) => new T.MeshStandardMaterial({ color, roughness: 0.17, metalness: 0.18 }),
);
function bottle(parent, x, y, z, index) {
  if (!bottleGeometry) {
    bottleGeometry = new T.LatheGeometry(
      [
        [0, 0],
        [0.045, 0],
        [0.057, 0.025],
        [0.057, 0.24],
        [0.05, 0.28],
        [0.023, 0.33],
        [0.023, 0.43],
        [0, 0.43],
      ].map(([r, h]) => new T.Vector2(r, h)),
      20,
    );
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c9b98e';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#6e572c';
    ctx.lineWidth = 6;
    ctx.strokeRect(9, 8, 238, 112);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#263728';
    ctx.font = 'bold 30px Georgia';
    ctx.fillText('CASH-NO', 128, 72);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    labelMaterial = new T.MeshStandardMaterial({ map, roughness: 0.75 });
  }
  const m = new T.Mesh(bottleGeometry, glassMaterials[index % 3]);
  m.position.set(x, y, z);
  parent.add(m);
  const label = new T.Mesh(new T.CylinderGeometry(0.058, 0.058, 0.115, 20, 1, true), labelMaterial);
  label.position.set(x, y + 0.145, z);
  parent.add(label);
  cyl(parent, 0.025, 0.036, x, y + 0.43, z, gold);
}
export function bar(g, x, z, yaw = 0, w = 3.8) {
  const p = new T.Group();
  p.position.set(x, 0, z);
  p.rotation.y = yaw;
  const footprint = box(p, w + 0.18, 1.05, 1.35, 0, 0.525, -0.25);
  footprint.name = 'poker-bar-service-collider';
  footprint.visible = false;
  footprint.userData.forceCollider = true;
  box(p, w, 1.05, 0.65, 0, 0.525, 0, velvet);
  box(p, w + 0.18, 0.09, 0.85, 0, 1.1, 0, black);
  box(p, w, 0.035, 0.7, 0, 0.16, 0);
  for (let i = 0; i < 9; i++)
    box(p, 0.02, 0.8, 0.025, -w / 2 + 0.22 + (i * (w - 0.44)) / 8, 0.62, 0.34);
  box(p, w, 2.9, 0.12, 0, 1.7, -0.8, black);
  for (const y of [1.3, 2.1, 2.9]) {
    box(p, w, 0.065, 0.52, 0, y, -0.56);
    box(p, w - 0.1, 0.02, 0.08, 0, y - 0.04, -0.32, glow);
    for (let i = 0; i < 7; i++) {
      bottle(p, -w / 2 + 0.3 + (i * (w - 0.6)) / 6, y + 0.035, -0.56, i);
    }
  }
  g.add(p);
  return p;
}

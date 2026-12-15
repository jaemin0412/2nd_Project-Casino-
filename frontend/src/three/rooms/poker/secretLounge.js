import * as T from 'three';
import {
  walnutMaterial,
  gold,
  black,
  velvet,
  glow,
  box,
  cyl,
  sofa,
  bar,
  sign,
  plant,
} from './decor.js';
export function buildSecretLounge(g) {
  // The partition is built in separate pieces: the doorway is a real opening.
  box(g, 12.85, 7.2, 0.22, -3.575, 3.6, -5, black);
  box(g, 4.85, 7.2, 0.22, 7.575, 3.6, -5, black);
  box(g, 2.3, 3.8, 0.22, 4, 5.3, -5, black);
  for (const x of [2.78, 5.22]) box(g, 0.12, 3.48, 0.32, x, 1.74, -4.95);
  const hinge = new T.Group();
  hinge.position.set(2.85, 0, -4.91);
  hinge.name = 'poker-secret-bookcase';
  hinge.userData.ignoreCollision = true;
  const wood = walnutMaterial();
  const arch = new T.Shape();
  arch.moveTo(0, 0);
  arch.lineTo(2.3, 0);
  arch.lineTo(2.3, 2.97);
  arch.quadraticCurveTo(2.3, 3.3, 1.97, 3.3);
  arch.lineTo(0.33, 3.3);
  arch.quadraticCurveTo(0, 3.3, 0, 2.97);
  arch.closePath();
  const back = new T.Mesh(
    new T.ExtrudeGeometry(arch, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 3,
      curveSegments: 16,
    }),
    wood,
  );
  back.position.z = -0.25;
  hinge.add(back);
  box(hinge, 2.12, 2.57, 0.07, 1.15, 1.87, -0.17, black);
  for (const x of [0.08, 2.22]) {
    box(hinge, 0.14, 3.04, 0.48, x, 1.52, 0, wood);
    box(hinge, 0.018, 2.94, 0.025, x, 1.56, 0.252, gold);
  }
  box(hinge, 2.25, 0.5, 0.5, 1.15, 0.31, 0, wood);
  for (const x of [0.62, 1.68]) {
    box(hinge, 1.01, 0.36, 0.045, x, 0.33, 0.275, velvet);
    cyl(hinge, 0.015, 0.12, x, 0.34, 0.31, gold);
  }
  box(hinge, 2.27, 0.055, 0.51, 1.15, 0.075, 0.015, gold);
  box(hinge, 2.25, 0.1, 0.52, 1.15, 3.26, -0.01, wood);
  const bookMats = [0x132f26, 0x391c22, 0x1b2229, 0x30281e].map(
    (color) => new T.MeshStandardMaterial({ color, roughness: 0.65 }),
  );
  for (let row = 0; row < 3; row++) {
    const y = 0.65 + row * 0.78;
    box(hinge, 2.15, 0.07, 0.46, 1.15, y, 0, wood);
    box(hinge, 2.08, 0.012, 0.04, 1.15, y + 0.045, 0.238, gold);
    box(hinge, 1.98, 0.014, 0.035, 1.15, y + 0.08, -0.11, glow);
    for (let i = 0; i < 9; i++) {
      const h = 0.46 + ((i + row * 3) % 3) * 0.04,
        bx = 0.35 + i * 0.195;
      const book = box(hinge, 0.14, h, 0.28, bx, y + 0.06 + h / 2, 0, bookMats[(i + row) % 4]);
      book.rotation.z = i % 5 === 3 ? 0.045 : 0;
      for (const dy of [0.06, h - 0.06])
        box(hinge, 0.115, 0.009, 0.012, bx, y + 0.06 + dy, 0.148, gold);
    }
  }
  const nameplate = sign('CASH-NO', 'PRIVATE COLLECTION', 0.8, 0.2);
  nameplate.position.set(1.15, 2.98, 0.15);
  hinge.add(nameplate);
  const shelfLight = new T.PointLight(0xffd7a0, 3, 2.8);
  shelfLight.position.set(1.15, 2.85, 0.5);
  hinge.add(shelfLight);
  g.add(hinge);
  sofa(g, -5, -8.45, 0, 3.7);
  sofa(g, -8, -7.2, Math.PI / 2, 2.0);
  bar(g, 4, -8.7, 0, 4.7);
  plant(g, -8.8, -8.8, 0.9);
  plant(g, 8.7, -8.7, 0.9);
  const table = new T.Group();
  table.position.set(-5, 0, -6.8);
  cyl(table, 0.7, 0.065, 0, 0.5, 0, black);
  cyl(table, 0.08, 0.49, 0, 0.245, 0);
  cyl(table, 0.4, 0.045, 0, 0.04, 0);
  const record = cyl(
    table,
    0.25,
    0.015,
    0,
    0.55,
    0,
    new T.MeshStandardMaterial({ color: 0x17171b, roughness: 0.3 }),
  );
  record.name = 'poker-lounge-record';
  cyl(table, 0.045, 0.018, 0, 0.56, 0, gold);
  g.add(table);
  const title = sign('THE INNER CIRCLE', 'MEMBERS ONLY · CASH-NO', 4.7, 0.85);
  title.position.set(0, 3.6, -9.8);
  g.add(title);
  for (const x of [-8, -2, 2, 8]) {
    const pillar = box(g, 0.1, 4, 0.13, x, 2.6, -9.75);
  }
  for (const x of [-5, 5]) {
    const light = new T.PointLight(0xffd398, 42, 8);
    light.position.set(x, 3.5, -7.5);
    g.add(light);
  }
  const ceilingFill = new T.PointLight(0xffe4bd, 28, 10);
  ceilingFill.position.set(0, 4.3, -7.5);
  g.add(ceilingFill);
  // Display trophies are ornaments, not fabricated player records.
  const trophy = new T.Group();
  trophy.position.set(0, 0, -8.85);
  box(trophy, 2.4, 1, 0.55, 0, 0.5, 0, velvet);
  for (const x of [-0.75, 0, 0.75]) {
    cyl(trophy, 0.14, 0.07, x, 1.07, 0);
    cyl(trophy, 0.045, 0.35, x, 1.26, 0);
    const cup = new T.Mesh(new T.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold);
    cup.position.set(x, 1.43, 0);
    trophy.add(cup);
  }
  g.add(trophy);
  return hinge;
}

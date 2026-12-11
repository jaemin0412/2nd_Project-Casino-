import * as T from 'three';
import { gold, black, velvet, box, cyl } from './decor.js';
export function ringGeometry(rx, rz, ix, iz, depth = 0) {
  const shape = new T.Shape();
  shape.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false);
  const hole = new T.Path();
  hole.absellipse(0, 0, ix, iz, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return depth
    ? new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 72 })
    : new T.ShapeGeometry(shape, 72);
}
export function buildPokerTable(parent) {
  const table = new T.Group();
  table.name = 'poker-central-table';
  table.position.z = 0.4;
  const body = new T.Mesh(ringGeometry(3.2, 2.25, 0.82, 0.62, 0.18), black);
  body.userData.forceCollider = true;
  body.rotation.x = -Math.PI / 2;
  body.position.y = 0.8;
  table.add(body);
  const felt = new T.Mesh(ringGeometry(3.08, 2.13, 0.85, 0.65), velvet);
  felt.rotation.x = -Math.PI / 2;
  felt.position.y = 0.989;
  felt.name = 'poker-felt-with-real-hole';
  table.add(felt);
  for (const [rx, rz, t, m] of [
    [3.17, 2.22, 0.045, black],
    [3.27, 2.3, 0.016, gold],
    [0.85, 0.65, 0.025, gold],
  ]) {
    const r = new T.Mesh(new T.TorusGeometry(1, t, 10, 96), m);
    r.scale.set(rx, rz, 1);
    r.rotation.x = -Math.PI / 2;
    r.position.y = 1.005;
    table.add(r);
  }
  for (const x of [-2, 2]) {
    const leg = cyl(table, 0.38, 0.79, x, 0.395, 0, black);
    leg.scale.z = 1.45;
    cyl(table, 0.45, 0.06, x, 0.055, 0, gold);
  }
  // Eight distinct stations around the dealer well; the inner area remains empty.
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 4;
    const group = new T.Group();
    group.position.set(Math.cos(a) * 2.44, 1.0, Math.sin(a) * 1.6);
    group.rotation.y = Math.atan2(-group.position.x, -group.position.z);
    const line = new T.LineLoop(
      new T.BufferGeometry().setFromPoints(
        [
          [-0.32, 0, -0.22],
          [0.32, 0, -0.22],
          [0.32, 0, 0.22],
          [-0.32, 0, 0.22],
        ].map((p) => new T.Vector3(...p)),
      ),
      new T.LineBasicMaterial({ color: 0xb59b65 }),
    );
    group.add(line);
    for (let n = 0; n < 3; n++)
      cyl(group, 0.055, 0.008, 0.48, 0.01 + n * 0.009, 0, [gold, black, velvet][n]);
    table.add(group);
  }
  const dealing = box(
    table,
    1.2,
    0.012,
    0.48,
    0,
    1.001,
    1.08,
    new T.MeshStandardMaterial({ color: 0x0c2924, roughness: 1 }),
  );
  dealing.name = 'dealer-distribution-pad';
  parent.add(table);
  return table;
}

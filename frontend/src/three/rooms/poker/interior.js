import * as T from 'three';
import { buildPokerPortals } from './portals.js';
import { buildPokerTable } from './table.js';
import { buildSecretLounge } from './secretLounge.js';
import { POKER_CHAIRS } from './layout.js';
import {
  gold,
  black,
  glow,
  velvet,
  box,
  cyl,
  sign,
  fanPanel,
  sconce,
  sofa,
  bar,
  chair,
  plant,
} from './decor.js';
export function buildPokerInterior(parent, { dice = false } = {}) {
  const g = new T.Group();
  g.name = 'poker-static-interior';
  parent.add(g);
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#14191a';
  ctx.fillRect(0, 0, 1024, 1024);
  let seed = 91;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 80; i++) {
    ctx.strokeStyle = i % 3 ? 'rgba(210,211,196,.12)' : 'rgba(193,157,81,.4)';
    ctx.lineWidth = 0.5 + random() * 2;
    ctx.beginPath();
    let x = random() * 1024,
      y = random() * 1024;
    ctx.moveTo(x, y);
    for (let j = 0; j < 10; j++) {
      x += random() * 150 - 40;
      y += random() * 120 - 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3, 3);
  const floor = new T.Mesh(
    new T.PlaneGeometry(20, 20),
    new T.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0.28 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.012;
  g.add(floor);
  for (const x of [-9.3, 9.3]) box(g, 0.025, 0.016, 19, x, 0.025, 0);
  for (const z of [-9.3, 9.3]) box(g, 18.6, 0.016, 0.025, 0, 0.025, z);
  const rug = new T.Mesh(
    new T.CircleGeometry(1, 96),
    new T.MeshStandardMaterial({ color: 0x12392f, roughness: 1 }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.scale.set(5.15, 4.1, 1);
  rug.position.set(0, 0.035, 0.4);
  g.add(rug);
  const border = new T.Mesh(new T.TorusGeometry(1, 0.008, 6, 96), gold);
  border.scale.set(5.15, 4.1, 1);
  border.rotation.x = -Math.PI / 2;
  border.position.set(0, 0.04, 0.4);
  g.add(border);
  buildPokerTable(g);
  POKER_CHAIRS.forEach((s) => chair(g, s));
  buildSecretLounge(g);
  for (const z of [-2.6, 1.2, 5.2, 8])
    for (const side of [-1, 1]) fanPanel(g, side * 9.86, 3.1, z, (-side * Math.PI) / 2, 3.1, 5.4);
  for (const z of [-3.9, 3.2, 7])
    for (const side of [-1, 1]) sconce(g, side * 9.65, 3.3, z, (-side * Math.PI) / 2);
  for (const x of [-8.2, -5.1, -2, 0.7, 7.3]) fanPanel(g, x, 3.1, -4.82, 0, 2.6, 5.4);
  const mural = sign('CASH-NO', 'THE EMERALD SOCIETY', 4.4, 1.15);
  mural.position.set(-2, 4.3, -4.65);
  g.add(mural);
  const guide = sign(dice ? 'EMERALD DICE' : 'POKER HANDS', dice ? 'SIC BO · CHUCK-A-LUCK · CRAPS' : '족보와 게임 방법 · E', 2.15, 1.25);
  guide.position.set(-5.1, 2.35, -4.58);
  guide.name = 'poker-guide-artwork';
  g.add(guide);
  bar(g, -8.4, 0.5, Math.PI / 2, 4.1);
  sofa(g, 7.8, 0.5, -Math.PI / 2, 3.7);
  sofa(g, 7.8, 5.7, -Math.PI / 2, 2.2);
  for (const z of [1.0, 5.5]) {
    cyl(g, 0.43, 0.06, 6.3, 0.55, z, black);
    cyl(g, 0.065, 0.52, 6.3, 0.26, z);
    cyl(g, 0.06, 0.14, 6.3, 0.65, z, glow);
  }
  plant(g, -8.8, 8.3, 1.2);
  plant(g, 8.8, 8.3, 1.2);
  plant(g, 8.5, -3.7, 1.1);
  // Tiered chandelier: lightweight repeated crystal rods, no extra shadow lights.
  const ch = new T.Group();
  ch.name = 'poker-artdeco-chandelier';
  ch.position.set(0, 5.9, 0.4);
  for (const [r, y] of [
    [1.75, 0.45],
    [1.32, -0.05],
    [0.84, -0.55],
  ]) {
    const rim = new T.Mesh(new T.TorusGeometry(r, 0.035, 8, 64), gold);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    ch.add(rim);
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      cyl(
        ch,
        0.017,
        0.45,
        Math.sin(a) * r,
        y - 0.2,
        Math.cos(a) * r,
        new T.MeshStandardMaterial({
          color: 0xffdf9d,
          emissive: 0x80622c,
          emissiveIntensity: 0.5,
          roughness: 0.28,
          metalness: 0.2,
        }),
      );
    }
  }
  cyl(ch, 0.025, 1.5, 0, 1, 0);
  g.add(ch);
  for (const y of [6.4, 6.7]) for (const z of [-4.5, 8.5]) box(g, 19, 0.035, 0.045, 0, y, z, glow);
  buildPokerPortals(g);
}

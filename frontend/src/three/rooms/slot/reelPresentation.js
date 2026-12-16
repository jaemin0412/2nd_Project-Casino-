import * as THREE from 'three';
import { sound } from '../../../utils/sound.js';

const symbols = ['SEVEN', 'DIAMOND', 'BAR', 'BELL', 'CHERRY', 'LEMON'];
const labels = { SEVEN: '7', DIAMOND: '◆', BAR: 'BAR', BELL: '🔔', CHERRY: '🍒', LEMON: '🍋', COIN: '◉', EMPTY: '·' };
const rotation = Math.PI / 3;

function curvedSymbolGeometry(width, radius) {
  const geometry = new THREE.PlaneGeometry(width, 1, 1, 12);
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < positions.count; i++) {
    const angle = (.5 - uv.getY(i)) * rotation;
    positions.setY(i, -Math.sin(angle) * radius);
    positions.setZ(i, Math.cos(angle) * radius);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function normalizeGrid(result, columns) {
  if (columns === 3 && result?.reels?.length === columns) return [result.reels];
  if (result?.grid?.length === 3 && result.grid.every((row) => row.length === columns)) return result.grid;
  return null;
}

export function createSlotReels(parent, { width, height, columns, accent }) {
  const rows = columns === 3 ? 1 : 3;
  const grid = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, col) => symbols[(row + col) % symbols.length]));
  const root = new THREE.Group();
  root.userData.ignoreCollision = true;
  root.scale.z = .34;
  parent.add(root);
  const screenWidth = width * .91;
  const screenHeight = height * .88;
  const tileW = screenWidth / columns;
  const tileH = screenHeight / rows;
  const radius = tileH * .82;
  const tile = curvedSymbolGeometry(tileW * .84, radius);
  const backGeometry = new THREE.PlaneGeometry(width, height);
  const backMaterial = new THREE.MeshBasicMaterial({ color: 0x18141d });
  const back = new THREE.Mesh(backGeometry, backMaterial);
  back.position.z = .003;
  root.add(back);

  const faces = new Map();
  function material(symbol, highlighted = false) {
    const key = symbol + ':' + highlighted;
    if (faces.has(key)) return faces.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const gold = symbol === 'COIN' || typeof symbol === 'number';
    const shade = ctx.createLinearGradient(0, 0, 0, 96);
    shade.addColorStop(0, highlighted || gold ? '#fff0ad' : '#fff5df');
    shade.addColorStop(1, highlighted || gold ? '#bd8032' : '#bcb0a0');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 96, 96);
    ctx.strokeStyle = highlighted ? accent : '#77624a';
    ctx.lineWidth = highlighted ? 8 : 3;
    if (highlighted) ctx.strokeRect(3, 3, 90, 90);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = (symbol === 'BAR' ? 'bold 32px' : 'bold 61px') + ' Georgia, serif';
    ctx.fillStyle = symbol === 'SEVEN' ? '#a21f35' : '#2a1921';
    ctx.fillText(labels[symbol] ?? String(symbol), 48, 50);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.MeshBasicMaterial({ map });
    faces.set(key, face);
    return face;
  }

  const reels = grid.flatMap((line, row) => line.map((symbol, column) => {
    const drum = new THREE.Group();
    drum.position.set((column - (columns - 1) / 2) * tileW, ((rows - 1) / 2 - row) * tileH, .015);
    root.add(drum);
    const sides = symbols.map((item, index) => {
      const face = new THREE.Mesh(tile, material(index === 0 ? symbol : item));
      const angle = index * rotation;
      face.rotation.x = angle;
      drum.add(face);
      return face;
    });
    return { drum, sides, row, column, angle: 0, spinning: false };
  }));
  let frames = [];
  let current;
  let elapsed = 0;
  let completed;
  let stopped = 0;
  let delay = 0;

  function start() {
    cancel();
    for (const reel of reels) reel.spinning = true;
  }

  function stop(reel, value, highlight = false) {
    reel.spinning = false;
    reel.angle = 0;
    reel.sides[0].material = material(value, highlight);
  }

  function nextFrame() {
    current = frames.shift();
    elapsed = 0;
    stopped = 0;
    delay = 0;
    if (!current) {
      completed?.();
      completed = null;
      return;
    }
    for (const reel of reels) {
      const held = current.hold?.[reel.row * columns + reel.column];
      if (held) stop(reel, held, true);
      else reel.spinning = true;
    }
  }

  function present(result) {
    const initial = normalizeGrid(result, columns);
    if (!initial) { cancel(); return; }
    frames = [{ grid: initial, lines: result.winningLines }];
    for (const spin of result.freeSpins ?? []) {
      const next = normalizeGrid(spin, columns);
      if (next) frames.push({ grid: next });
    }
    const bonus = result.holdSpin;
    if (rows === 3 && bonus?.initialCoins?.length === rows * columns) {
      let previous = bonus.initialCoins;
      for (const frame of bonus.frames ?? []) {
        if (frame.coins?.length !== rows * columns) continue;
        frames.push({
          hold: previous,
          grid: Array.from({ length: rows }, (_, row) =>
            frame.coins.slice(row * columns, (row + 1) * columns).map((coin) => coin || 'EMPTY')),
        });
        previous = frame.coins;
      }
    }
    return new Promise((resolve) => {
      completed = resolve;
      nextFrame();
    });
  }

  function cancel() {
    frames = [];
    current = null;
    for (const reel of reels) {
      reel.spinning = false;
      reel.angle = 0;
    }
    completed?.();
    completed = null;
  }

  return {
    start, present, cancel,
    update(dt) {
      if (current) {
        elapsed += dt;
        const stopTime = .66 + stopped * .19;
        if (stopped < columns && elapsed >= stopTime) {
          for (const reel of reels.filter(({ column }) => column === stopped)) {
            const value = current.grid[reel.row][reel.column];
            const highlighted = current.lines?.some((line) =>
              reel.column < line.matched && line.rows?.[reel.column] === reel.row);
            stop(reel, value, Boolean(highlighted || typeof value === 'number'));
          }
          sound.slotStop(stopped++);
          if (stopped === columns) delay = elapsed + (current.hold ? .5 : .68);
        } else if (stopped === columns && elapsed >= delay) nextFrame();
      }
      for (const reel of reels) {
        if (reel.spinning) reel.angle = (reel.angle + dt * (12 + reel.column * .8)) % (Math.PI * 2);
        reel.drum.rotation.x = reel.angle;
        reel.sides.forEach((face, i) => {
          const angle = reel.angle + i * rotation;
          face.visible = reel.spinning ? Math.cos(angle) > .67 : i === 0;
        });
      }
    },
    dispose() {
      cancel();
      root.removeFromParent();
      tile.dispose();
      backGeometry.dispose();
      backMaterial.dispose();
      for (const face of faces.values()) { face.map.dispose(); face.dispose(); }
    },
  };
}

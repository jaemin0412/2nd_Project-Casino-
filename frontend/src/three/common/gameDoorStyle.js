import * as THREE from 'three';
import { addPortalDoor } from './roomHelpers.js';

const finishes = {
  baccarat: { shadow: '#251418', face: '#642d38', grain: 'leather' },
  roulette: { shadow: '#1c1511', face: '#4c3428', grain: 'wood' },
  dice: { shadow: '#241e19', face: '#594639', grain: 'metal' },
  slot: { shadow: '#161822', face: '#373943', grain: 'metal' },
  blackjack: { shadow: '#271519', face: '#583039', grain: 'wood' },
  holdem: { shadow: '#13241d', face: '#244b3c', grain: 'leather' },
};

function drawTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function finishTexture(finish) {
  return drawTexture(384, 768, (ctx) => {
    const wash = ctx.createLinearGradient(0, 0, 384, 0);
    wash.addColorStop(0, finish.shadow);
    wash.addColorStop(.47, finish.face);
    wash.addColorStop(1, finish.shadow);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 384, 768);
    if (finish.grain === 'leather') {
      for (let y = 1; y < 768; y += 3) {
        for (let x = 1; x < 384; x += 3) {
          const grain = Math.sin(x * 11.89 + y * 38.17);
          ctx.fillStyle = grain > 0 ? '#fff1' : '#0003';
          ctx.fillRect(x + grain, y, 1.1, 1);
        }
      }
      return;
    }
    for (let x = 0; x < 384; x += 2) {
      const wave = Math.sin(x * .23) + Math.sin(x * .081);
      ctx.strokeStyle = wave > 0 ? '#ffeecc17' : '#0003';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      if (finish.grain === 'wood') ctx.bezierCurveTo(x + 12, 250, x - 7, 508, x + 5, 768);
      else ctx.lineTo(x, 768);
      ctx.stroke();
    }
  });
}

function plaqueTexture(title, subtitle) {
  return drawTexture(768, 210, (ctx) => {
    const finish = ctx.createLinearGradient(0, 0, 0, 210);
    finish.addColorStop(0, '#302719');
    finish.addColorStop(.20, '#171619');
    finish.addColorStop(1, '#0e1013');
    ctx.fillStyle = finish;
    ctx.fillRect(0, 0, 768, 210);
    ctx.strokeStyle = '#bd985a';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 748, 190);
    ctx.strokeStyle = '#76613b';
    ctx.lineWidth = 2;
    ctx.strokeRect(21, 21, 726, 168);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f0d8a4';
    ctx.font = '600 54px Georgia, serif';
    ctx.fillText(title, 384, 89, 680);
    ctx.fillStyle = '#cfc0a0';
    ctx.font = '22px Georgia, serif';
    ctx.fillText(subtitle, 384, 142, 680);
  });
}

function box(parent, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function addPanelInlay(parent, theme) {
  const map = drawTexture(512, 760, (ctx) => {
    const gold = '#c6a263';
    ctx.strokeStyle = gold;
    ctx.fillStyle = gold;
    ctx.lineWidth = 3;
    for (const x of [19, 267]) {
      ctx.strokeRect(x, 22, 226, 710);
      ctx.strokeStyle = '#806e52';
      ctx.strokeRect(x + 9, 31, 208, 692);
      ctx.strokeStyle = gold;
    }
    ctx.save();
    ctx.translate(256, 234);
    if (theme === 'baccarat') {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 124, 6);
        ctx.rotate(side * .15);
        ctx.strokeRect(-34, -46, 68, 92);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-8, -8, 16, 16);
        ctx.restore();
      }
    } else if (theme === 'roulette') {
      ctx.fillStyle = '#174035';
      ctx.beginPath();
      ctx.arc(0, 0, 81, 0, Math.PI * 2);
      ctx.fill();
      for (const radius of [85, 69, 39]) {
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 20; i++) {
        const angle = i * Math.PI / 10;
        ctx.beginPath();
        ctx.moveTo(70 * Math.cos(angle), 70 * Math.sin(angle));
        ctx.lineTo(82 * Math.cos(angle), 82 * Math.sin(angle));
        ctx.stroke();
      }
    } else if (theme === 'dice') {
      for (const side of [-1, 1]) {
        ctx.strokeRect(side * 105 - 45, -45, 90, 90);
        for (const [x, y] of [[-23, -23], [23, 23], [0, 0], [23, -23], [-23, 23]]) {
          ctx.beginPath();
          ctx.arc(side * 105 + x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (theme === 'slot') {
      for (const x of [-92, 0, 92]) {
        const glass = ctx.createLinearGradient(x, -56, x + 76, 56);
        glass.addColorStop(0, '#11131c');
        glass.addColorStop(.48, '#41404e');
        glass.addColorStop(1, '#161823');
        ctx.fillStyle = glass;
        ctx.fillRect(x - 38, -56, 76, 112);
        ctx.strokeRect(x - 38, -56, 76, 112);
        ctx.fillStyle = '#ffe2a4';
        ctx.font = 'italic 900 81px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('7', x, 4);
      }
    } else {
      ctx.font = 'italic 62px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A', -111, 0);
      ctx.fillText('♠', 111, 0);
      ctx.strokeRect(-166, -53, 110, 106);
      ctx.strokeRect(56, -53, 110, 106);
    }
    ctx.restore();
    // Leave the seam between the double doors visible.
    if (theme !== 'slot') ctx.clearRect(251, 0, 10, 760);
  });
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.18, 3.01),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: .77 }),
  );
  panel.position.set(0, 1.525, .044);
  parent.add(panel);
}

function styleGameDoor(door, { title, subtitle }, theme) {
  // The original portal meshes retain their transforms and collision geometry.
  const [leftPost, rightPost, lintel, leftLeaf, rightLeaf, leftHandle, rightHandle, aura, mat, sign] = door.children;
  const brass = leftPost.material;
  brass.color.setHex(0xb79760);
  brass.roughness = .44;
  brass.metalness = .72;
  const frame = new THREE.MeshStandardMaterial({ color: 0x382820, roughness: .52, metalness: .26 });
  const leaf = leftLeaf.material;
  leaf.color.setHex(0xffffff);
  leaf.map = finishTexture(finishes[theme]);
  leaf.roughness = theme === 'dice' || theme === 'slot' ? .45 : .65;
  leaf.metalness = theme === 'dice' || theme === 'slot' ? .53 : .04;
  for (const post of [leftPost, rightPost, lintel]) post.material = frame;
  for (const handle of [leftHandle, rightHandle]) handle.material = brass;
  aura.visible = false;
  mat.material.color.setHex(0x7c633d);
  mat.material.opacity = .14;
  sign.material.map.dispose();
  sign.material.map = plaqueTexture(title, subtitle);
  sign.material.transparent = false;

  const decor = new THREE.Group();
  decor.userData.ignoreCollision = true;
  door.add(decor);
  for (const side of [-1, 1]) {
    box(decor, [.035, 3.10, .024], [side * 1.296, 1.55, .15], brass);
    box(decor, [.025, 3.10, .024], [side * 1.18, 1.55, .15], brass);
    for (const y of [1.18, 1.52]) {
      box(decor, [.060, .045, .052], [side * .14, y, .057], brass);
    }
  }
  box(decor, [2.64, .033, .026], [0, 3.16, .171], brass);
  box(decor, [2.64, .023, .026], [0, 3.29, .171], brass);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: .71 });
  box(decor, [1.64, .023, .023], [0, 3.32, .185], lamp);
  addPanelInlay(decor, theme);
}


export function addStyledGameDoor(group, config, theme) {
  const door = addPortalDoor(group, config);
  styleGameDoor(door, config, theme);
  return door;
}

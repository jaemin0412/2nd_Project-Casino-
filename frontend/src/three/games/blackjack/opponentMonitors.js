import * as T from 'three';
import { parseCard } from '../../../games/common/cards.js';
import { seatView } from './seatView.js';

const W = 960;
const H = 480;
const statuses = { BUST: '버스트', STAND: '스탠드', STOOD: '스탠드', PLAYING: '진행 중', NATURAL: '블랙잭', READY: '대기', ACTIVE: '진행 중' };

function rounded(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawCard(ctx, code, x, y, w, h) {
  rounded(ctx, x, y, w, h, Math.min(9, w / 8));
  ctx.fillStyle = code ? '#fff4db' : '#742d43';
  ctx.fill();
  ctx.strokeStyle = code ? '#dac39a' : '#d8b476';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  if (!code) {
    ctx.fillStyle = '#e9cb84';
    ctx.font = 'bold ' + Math.min(w * .58, h * .38) + 'px Georgia';
    ctx.fillText('◆', x + w / 2, y + h * .62);
    return;
  }
  const { rank, suit, red } = parseCard(code);
  ctx.fillStyle = red ? '#b52130' : '#1c2934';
  ctx.font = 'bold ' + Math.min(w * .54, h * .28) + 'px Georgia';
  ctx.fillText(rank, x + w / 2, y + h * .35);
  ctx.font = Math.min(w * .65, h * .38) + 'px Georgia';
  ctx.fillText(suit, x + w / 2, y + h * .79);
}

// Only public cards and the deal count returned by the table API enter these panels.
export class OpponentMonitors {
  constructor(scene) {
    this.root = new T.Group();
    this.root.name = 'blackjack-opponent-monitors';
    scene.add(this.root);
    this.panels = new Map();
  }
  create(seat) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mesh = new T.Mesh(new T.PlaneGeometry(1.37, .685), new T.MeshBasicMaterial({
      map, transparent: true, depthWrite: false, toneMapped: false,
    }));
    mesh.name = 'blackjack-opponent-' + seat;
    mesh.renderOrder = 12;
    mesh.position.copy(seatView(seat).point(0, .76, 1.66));
    this.root.add(mesh);
    const panel = { mesh, map, canvas, signature: '' };
    this.panels.set(seat, panel);
    return panel;
  }
  remove(seat) {
    const panel = this.panels.get(seat);
    panel.mesh.removeFromParent();
    panel.mesh.geometry.dispose();
    panel.mesh.material.dispose();
    panel.map.dispose();
    this.panels.delete(seat);
  }
  sync(people, activeSeat, viewer) {
    const others = people.filter(p => !p.self && p.seatNo >= 1 && p.seatNo <= 6);
    const seats = new Set(others.map(p => p.seatNo));
    for (const seat of this.panels.keys()) if (!seats.has(seat)) this.remove(seat);
    for (const p of others) {
      const panel = this.panels.get(p.seatNo) || this.create(p.seatNo);
      const frame = seatView(p.seatNo);
      const distance = frame.position.distanceTo(viewer.position);
      panel.mesh.position.copy(frame.point(0, .98, 1.63 + Math.max(0, distance - 2.5) * .24));
      panel.mesh.scale.setScalar(T.MathUtils.clamp(distance / 4.5, .50, 1));
      panel.mesh.lookAt(viewer.position);
      const hands = (p.hands || []).map(h => ({
        cards: (h.cards || []).slice(0, h.dealtCount ?? h.cards?.length ?? 0),
        score: h.score, status: h.status, active: h.active,
      }));
      const active = activeSeat === p.seatNo;
      const signature = JSON.stringify([p.nickname, p.connected, p.confirmed, active, hands]);
      if (signature === panel.signature) continue;
      panel.signature = signature;
      this.draw(panel, p, hands, active);
    }
  }
  draw(panel, p, hands, active) {
    const c = panel.canvas.getContext('2d');
    c.clearRect(0, 0, W, H);
    const gradient = c.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, 'rgba(24,58,53,.95)');
    gradient.addColorStop(1, 'rgba(10,25,27,.91)');
    rounded(c, 6, 6, W - 12, H - 12, 24);
    c.fillStyle = gradient;
    c.fill();
    c.strokeStyle = active ? '#f7d788' : '#9f926d';
    c.lineWidth = active ? 6 : 3;
    c.stroke();
    c.textAlign = 'left';
    c.fillStyle = '#f5e1b1';
    c.font = 'bold 38px sans-serif';
    c.fillText(p.seatNo + ' · ' + (p.nickname || 'PLAYER'), 30, 58, 600);
    c.textAlign = 'right';
    c.font = 'bold 30px sans-serif';
    c.fillStyle = active ? '#fce19b' : '#c4d5d0';
    c.fillText(!p.connected ? '연결 대기' : active ? '진행 중' : p.confirmed ? '베팅 완료' : '대기', W - 30, 58);
    c.fillStyle = '#c4a873';
    c.fillRect(30, 80, W - 60, 2);
    if (!hands.length) {
      c.textAlign = 'center';
      c.fillStyle = '#c4d5d0';
      c.font = '36px sans-serif';
      c.fillText('카드 배분 대기', W / 2, 264);
    }
    const rowHeight = 350 / Math.max(1, hands.length);
    hands.forEach((h, index) => {
      const y = 100 + index * rowHeight;
      c.textAlign = 'left';
      c.fillStyle = h.active ? '#fbe3a0' : '#d4e0d8';
      c.font = 'bold 30px sans-serif';
      const score = h.score == null ? '공개 대기' : h.score + '점';
      c.fillText((hands.length > 1 ? (index + 1) + '번 패 · ' : '') + score, 30, y + 30);
      c.textAlign = 'right';
      c.fillText(statuses[h.status] || '', W - 30, y + 30);
      const gap = 9;
      const hgt = Math.min(220, rowHeight - 47);
      const width = Math.min(hgt * 2 / 3, (W - 60 - Math.max(0, h.cards.length - 1) * gap) / Math.max(1, h.cards.length));
      const x0 = (W - (h.cards.length * width + Math.max(0, h.cards.length - 1) * gap)) / 2;
      h.cards.forEach((code, i) => drawCard(c, code, x0 + i * (width + gap), y + 44, width, hgt));
    });
    panel.map.needsUpdate = true;
  }
}

import * as THREE from 'three';
import api from '../../../api';

const PHASE_LABELS = {
  WAITING: '진행 중인 테이블을 기다리는 중',
  SHUFFLING: '카드 셔플 중',
  BETTING: '베팅 중',
  DEALING: '카드 배분 중',
  PLAYER_TURNS: '플레이어 차례',
  DEALER: '딜러 차례',
  RESULT: '라운드 종료',
};

export function createBlackjackScoreboard(room) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.8),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  board.name = 'blackjack-live-scoreboard';
  board.position.set(11.81, 2.8, 8.15);
  board.rotation.y = -Math.PI / 2;
  board.userData.ignoreCollision = true;
  room.add(board);

  function draw(state, message = PHASE_LABELS[state?.phase] || PHASE_LABELS.WAITING) {
    ctx.fillStyle = '#101c19';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.strokeStyle = '#c79c59';
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 12, 1000, 488);
    ctx.fillStyle = '#f3d193';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Georgia';
    ctx.fillText('BLACKJACK · LIVE', 512, 98);
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText(state?.cancelled ? '베팅 없이 라운드 종료' : message, 512, 178);
    ctx.fillStyle = '#d2ddd6';
    ctx.font = '28px sans-serif';
    if (state?.roundNo) {
      const details = ['라운드 ' + state.roundNo, '참가 ' + state.participants + '명'];
      if (state.activeSeat != null) details.push('좌석 ' + state.activeSeat + ' 차례');
      if (state.remainingMs > 0) details.push(Math.ceil(state.remainingMs / 1000) + '초');
      ctx.fillText(details.join('  ·  '), 512, 232);
    }
    const cards = state?.dealerCards || [];
    if (cards.length) {
      const spacing = Math.min(104, 850 / cards.length);
      cards.forEach((card, index) => {
        const x = 512 + (index - (cards.length - 1) / 2) * spacing;
        ctx.fillStyle = card ? '#f7e8cb' : '#503143';
        ctx.fillRect(x - spacing * .42, 263, spacing * .84, 110);
        ctx.fillStyle = card && /^[HD]/i.test(card) ? '#a02435' : card ? '#181717' : '#f3d193';
        ctx.font = 'bold 31px sans-serif';
        ctx.fillText(card ? card.slice(1) + ({ S: '♠', H: '♥', D: '♦', C: '♣' }[card[0]] || '') : '◆', x, 329, spacing * .78);
      });
      ctx.fillStyle = '#f3d193';
      ctx.font = '28px sans-serif';
      ctx.fillText(state.dealerScore == null ? '딜러 공개 카드' : '딜러 ' + state.dealerScore + '점', 512, 428);
    }
    texture.needsUpdate = true;
  }

  let elapsed = 1.5;
  let request;
  let disposed = false;
  draw();
  return {
    update(dt) {
      elapsed += dt;
      if (elapsed < 1.5 || request || document.hidden) return;
      elapsed = 0;
      request = new AbortController();
      api.get('/blackjack/spectate', { signal: request.signal, timeout: 5000 })
        .then(response => { if (!disposed) draw(response.data.data); })
        .catch(() => { if (!disposed) draw(null, '실시간 경기 정보 연결 중'); })
        .finally(() => { request = null; });
    },
    dispose() {
      disposed = true;
      request?.abort();
      board.removeFromParent();
      board.geometry.dispose();
      board.material.dispose();
      texture.dispose();
    },
  };
}

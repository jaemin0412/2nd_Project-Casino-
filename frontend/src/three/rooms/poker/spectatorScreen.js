import * as THREE from 'three';
import api from '../../../api';

const phases = {
  SHUFFLING: '덱을 섞는 중', DEALING: '카드 배분 중', PREFLOP: '프리플랍',
  FLOP: '플랍', TURN: '턴', RIVER: '리버', RUNOUT: '공용 카드 공개 중',
  SETTLING: '정산 중', RESULT: '라운드 종료', LOBBY: '진행 중인 테이블을 기다리는 중',
};
const suits = { S: '♠', H: '♥', D: '♦', C: '♣' };

export function createPokerSpectatorScreen(group) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Group();
  screen.name = 'poker-live-spectator-screen';
  screen.position.set(-5, 2.15, -9.54);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.84, 2.19, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xb99758, roughness: 0.45 }));
  const display = new THREE.Mesh(new THREE.PlaneGeometry(3.68, 2.07),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  display.position.z = 0.051;
  screen.add(frame, display);
  group.add(screen);

  let nextPoll = 0;
  let request;
  let disposed = false;
  function draw(state, status = '') {
    context.fillStyle = '#102920';
    context.fillRect(0, 0, 960, 540);
    context.textAlign = 'center';
    context.fillStyle = '#f6d28b';
    context.font = 'bold 42px Georgia';
    context.fillText('EMERALD POKER · LIVE', 480, 84);
    context.font = '28px sans-serif';
    context.fillText(status || phases[state.phase] || '테이블 상태 확인 중', 480, 149);
    for (let index = 0; index < 5; index++) {
      const x = 137 + index * 140;
      const card = state.board?.[index];
      context.fillStyle = card ? '#fff6dc' : '#284539';
      context.fillRect(x, 202, 124, 164);
      if (!card) continue;
      const suit = card[0];
      context.fillStyle = suit === 'H' || suit === 'D' ? '#a42139' : '#12231c';
      context.font = 'bold 48px Georgia';
      context.fillText(card.slice(1) + (suits[suit] || ''), x + 62, 297);
    }
    context.fillStyle = '#f6d28b';
    context.font = '27px sans-serif';
    context.fillText(state.roundNo ? '라운드 ' + state.roundNo + '   ·   팟 ' + Number(state.pot).toLocaleString('ko-KR') : '공용 카드와 팟을 표시합니다', 480, 442);
    texture.needsUpdate = true;
  }
  draw({ phase: 'LOBBY' });
  return {
    update(player) {
      const now = performance.now();
      if (player.z > -5.5 || request || now < nextPoll) return;
      nextPoll = now + 1800;
      request = new AbortController();
      api.get('/poker/spectate', { signal: request.signal, timeout: 4000 })
        .then(({ data }) => { if (!disposed) draw(data.data || {}); })
        .catch(() => { if (!disposed) draw({}, '관전 연결을 다시 시도하는 중'); })
        .finally(() => { request = null; });
    },
    dispose() {
      disposed = true;
      request?.abort();
      group.remove(screen);
      texture.dispose();
      for (const mesh of screen.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}


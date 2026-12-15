import { POKER_VIEW } from './pokerTuning.js';
import { isDealerPresentation } from './presentation.js';
import * as T from 'three';
import { PlayerMonitor } from '../blackjack/playerMonitor.js';
const serif = 'Georgia, "Batang", "Nanum Myeongjo", serif';
const lowerTop = 460;
const lowerHeight = POKER_VIEW.canvasHeight - lowerTop;
const upperHeight = 330;
const fmt = (v) => Number(v || 0).toLocaleString();
const names = { FOLD: '포기', CHECK: '넘기기', CALL: '맞추기', RAISE: '판돈 더 걸기', ALL_IN: '올인' };
const phases = {
  LOBBY: '참가 대기',
  SHUFFLING: '딜러 셔플',
  PREFLOP: '프리플랍',
  FLOP: '플랍',
  TURN: '턴',
  RIVER: '리버',
  RUNOUT: '공용 카드 공개',
  SETTLING: '정산 중',
  RESULT: '라운드 결과',
};
const rect = (c, x, y, w, h, r = 12) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
};
/** Same seat-fixed glass, fitting, focus and interaction API as the blackjack console. */
export class PokerMonitor extends PlayerMonitor {
  constructor(scene, onCommand) {
    super(scene);
    this.root.name = 'poker-personal-monitor';
    this.width = POKER_VIEW.monitorWidth;
    this.height = POKER_VIEW.monitorHeight;
    this.mesh.geometry.dispose();
    this.mesh.geometry = new T.PlaneGeometry(this.width, this.height);
    this.canvas.width = POKER_VIEW.canvasWidth * POKER_VIEW.canvasScale;
    this.canvas.height = lowerHeight * POKER_VIEW.canvasScale;
    this.publicCanvas = document.createElement('canvas');
    this.publicCanvas.width = this.canvas.width;
    this.publicCanvas.height = upperHeight * POKER_VIEW.canvasScale;
    this.publicMap = new T.CanvasTexture(this.publicCanvas);
    this.publicMap.colorSpace = this.map.colorSpace;
    this.publicMap.generateMipmaps = false;
    this.publicMap.minFilter = T.LinearFilter;
    const board = new T.Mesh(new T.PlaneGeometry(this.width, 0.47),
      new T.MeshBasicMaterial({ map: this.publicMap, transparent: true, toneMapped: false }));
    board.position.y = this.height / 2 + 0.4;
    this.root.add(board);
    this.map.generateMipmaps = false;
    this.map.minFilter = T.LinearFilter;
    this.map.magFilter = T.LinearFilter;
    this.onCommand = onCommand;
    this.model = { opened: [], active: -1 };
  }
  fit(camera) {
    if (!this.frame) return;
    // Keep the console in front of this seat, below the dealer face. Never attach it to the head.
    camera.updateMatrixWorld(true);
    const distance = 1.25,
      half = distance * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const point = new T.Vector3(0, POKER_VIEW.monitorCenterY, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    this.root.position.copy(camera.position).addScaledVector(point, distance);
    this.root.quaternion.copy(camera.quaternion);
    this.root.scale.setScalar(
      Math.min((2 * half * camera.aspect * 0.86) / this.width, (2 * half * 0.48) / this.height),
    );
    this.root.updateMatrixWorld(true);
  }
  localY(y) {
    return (0.5 - (y - lowerTop) / lowerHeight) * this.height;
  }
  point(x, y) {
    return this.root.localToWorld(
      new T.Vector3(
        (x / 1280 - 0.5) * this.width,
        this.localY(y),
        0.008,
      ),
    );
  }
  options() {
    const s = this.state || {},
      m = this.model;
    if (isDealerPresentation(s.phase)) return [];
    if (m.active >= 0) return [];

    const available = s.allowedActions || [];
    const amountAction = available.includes('RAISE') ? 'RAISE' : 'ALL_IN';
    const acts = ['FOLD', 'CHECK', 'CALL', amountAction].filter((action) => available.includes(action));
    if (m.raiseMode === 'raise' && available.includes('RAISE')) return this.raiseOptions(m, s);
    if (m.raiseMode === 'all-in' && available.includes('ALL_IN')) return this.layoutOptions([
      { kind: 'back', label: '뒤로' },
      { kind: 'confirm-all-in', label: '올인 확정' },
    ]);

    if (acts.length) return this.layoutOptions(acts.map((action) => this.actionOption(action, s)));

    return [];
  }
  raiseOptions(m, state) {
    const alreadyBet = state.players?.find((player) => player.self)?.streetBet || 0;
    return this.layoutOptions([
      { kind: 'back', label: '뒤로' },
      { kind: 'amount', label: '총 ' + fmt(m.raiseTo) + '칩' },
      { kind: 'raise', label: fmt(m.raiseTo - alreadyBet) + '칩 더 걸기' },
    ]);
  }
  actionOption(action, state) {
    const firstBet = action === 'RAISE' && !state.players?.some((player) => player.streetBet > 0);
    const label = firstBet ? '먼저 걸기' : names[action];
    return { kind: 'action', action, label: label + (action === 'CALL' ? ' ' + fmt(state.toCall) + '칩' : '') };
  }
  layoutOptions(options) {
    const slot = 1200 / options.length;
    return options.map((option, i) => ({ ...option, x: 40 + slot * (i + 0.5), y: 835, width: Math.min(340, slot - 12) }));
  }
  click(command) {
    if (!command || this.blocked) return;
    this.pressed = command.kind + ':' + (command.action ?? command.index ?? '');
    this.pressedUntil = performance.now() + 170;
    this.onCommand?.(command);
  }
  pick(ray) {
    if (this.blocked || !this.root.visible) return null;
    const hit = ray.intersectObject(this.mesh)[0];
    if (!hit?.uv) return null;
    const x = hit.uv.x * 1280,
      y = lowerTop + (1 - hit.uv.y) * lowerHeight;
    return (
      this.menu.find(
        (c) => Math.abs(x - c.x) <= (c.width || 270) / 2 && Math.abs(y - c.y) <= 31,
      ) || null
    );
  }
  sync(state, model, blocked, now) {
    this.state = state || {};
    this.model = model;
    this.blocked = blocked;
    const before = this.menu.map((c) => c.kind + ':' + (c.action ?? c.index ?? '')).join();
    this.menu = this.options();
    if (before !== this.menu.map((c) => c.kind + ':' + (c.action ?? c.index ?? '')).join())
      this.focus = Math.max(0, this.menu.findIndex((c) =>
        ['CHECK', 'CALL'].includes(c.action) || c.kind === 'amount'));
    this.focus = Math.min(this.focus, Math.max(0, this.menu.length - 1));
    this.root.visible = !!state && !isDealerPresentation(state.phase);
    if (!this.root.visible) return;
    const seconds = Math.max(
      0,
      Math.ceil(
        ((state?.deadline || 0) - (state?.serverTime || 0) - (now - (state?.receivedAt || now))) /
          1000,
      ),
    );
    const signature = JSON.stringify([
      state?.version,
      state?.phase,
      state?.board,
      state?.players?.map((p) => [p.stack, p.folded, p.active, p.profit]),
      state?.pot,
      state?.ready,
      seconds,
      model,
      blocked,
      this.focus,
      now < this.pressedUntil ? this.pressed : null,
    ]);
    if (signature === this.signature) return;
    this.signature = signature;
    const c = this.publicCanvas.getContext('2d');
    const scale = POKER_VIEW.canvasScale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, 1280, upperHeight);
    c.fillStyle = 'rgba(8,27,22,.66)';
    rect(c, 4, 4, 1272, upperHeight - 8, 22);
    c.fill();
    c.strokeStyle = '#c8ab70';
    c.lineWidth = 3;
    c.stroke();
    c.textAlign = 'left';
    c.fillStyle = '#efd8a3';
    c.font = '600 34px ' + serif;
    c.fillText('CASH-NO · POKER', 28, 48);
    c.textAlign = 'right';
    c.fillStyle = '#a9d2cc';
    c.font = '23px sans-serif';
    c.fillText('SEAT ' + (state?.mySeat || '—') + ' · ROUND ' + (state?.roundNo || '—'), 1250, 46);
    c.textAlign = 'center';
    c.fillStyle = '#f5e6bd';
    c.font = '600 32px ' + serif;
    c.fillText(
      (phases[state?.phase] || '연결 중') + (state?.deadline ? ' · ' + seconds + '초' : ''),
      640,
      92,
    );
    c.fillStyle = '#a9c8c4';
    c.font = '20px sans-serif';
    c.fillText(
      '공용 카드 · POT ' +
        fmt(state?.pot) +
        ' · ' +
        (state?.mode === 'MULTI' ? '플레이어 대결' : '딜러와 대결'),
      640,
      127,
    );
    for (let i = 0; i < 5; i++) {
      const code = state?.board?.[i],
        x = 266 + i * 155,
        w = 128,
        h = 170,
        y = 145;
      c.fillStyle = code ? '#fffdf2' : 'rgba(29,54,61,.85)';
      rect(c, x, y, w, h, 12);
      c.fill();
      c.strokeStyle = code ? '#deceab' : '#8b967c';
      c.lineWidth = 2;
      c.stroke();
      if (code) {
        const suit = { S: '♠', H: '♥', D: '♦', C: '♣' }[code[0]],
          rank = code.slice(1);
        c.fillStyle = 'HD'.includes(code[0]) ? '#bd253c' : '#132b35';
        c.textAlign = 'left';
        c.font = 'bold 56px Georgia';
        c.fillText(rank, x + 12, y + 62, w - 20);
        c.font = '44px Georgia';
        c.fillText(suit, x + 12, y + 108);
        c.textAlign = 'center';
        c.font = '90px Georgia';
        c.fillText(suit, x + w / 2, y + 145);
      } else {
        c.fillStyle = '#9cafaa';
        c.textAlign = 'center';
        c.font = '20px sans-serif';
        c.fillText(i < 3 ? 'FLOP' : i === 3 ? 'TURN' : 'RIVER', x + w / 2, y + 105);
      }
    }
    this.publicMap.needsUpdate = true;
    this.drawControls(state, model, now);
  }
  drawControls(state, model, now) {
    const c = this.canvas.getContext('2d');
    const scale = POKER_VIEW.canvasScale;
    c.setTransform(scale, 0, 0, scale, 0, -lowerTop * scale);
    c.clearRect(0, lowerTop, 1280, lowerHeight);
    c.fillStyle = 'rgba(8,24,20,.48)';
    rect(c, 4, lowerTop + 4, 1272, lowerHeight - 8, 22);
    c.fill();
    c.strokeStyle = '#c8ab70';
    c.lineWidth = 3;
    c.stroke();
    c.textAlign = 'center';
    const mine = state?.players?.find((p) => p.self),
      cards = mine?.cards || [];
    for (let i = 0; i < cards.length; i++) {
      const x = i === 0 ? 485 : 795;
      c.fillStyle = 'rgba(5,20,15,.9)';
      rect(c, x - 94, 505, 188, 239, 16);
      c.fill();
      c.strokeStyle = model.active === i ? '#ffdf98' : '#a88953';
      c.lineWidth = model.active === i ? 4 : 2;
      c.stroke();
      c.fillStyle = model.active === i ? '#f7db92' : '#bac7c5';
      c.font = 'bold 22px sans-serif';
      c.fillText(
        (i === 0 ? '① 왼쪽' : '② 오른쪽') +
          (model.opened[i] ? ' · 확인 완료' : model.active === i ? ' · 들춰보는 중' : ' · 뒷면'),
        i === 0 ? 485 : 795,
        498,
      );
    }
    if (!cards.length) {
      c.fillStyle = '#c7d5ce';
      c.font = '26px sans-serif';
      c.fillText(
        state?.phase === 'SHUFFLING' ? '딜러가 카드를 섞고 있습니다' : '참가자를 기다립니다',
        640,
        625,
      );
    }
    c.font = '20px sans-serif';
    c.fillStyle = '#d8d2ba';
    const hint =
      model.active >= 0
        ? '카드 끝을 집고 엄지·검지를 벌리세요 · V는 전체 공개'
        : cards.some((_, i) => !model.opened[i])
          ? '엄지·검지로 카드 끝 집기 · V로 두 장 공개'
          : this.menu.length ? '내 차례에 할 행동을 고르세요' : '테이블 진행을 기다리는 중';
    c.fillText(model.raiseMode ? '가운데에서 판돈 선택 · 오른쪽에서 추가 칩 확정' : mine?.active && model.active < 0 ? '내 차례 · ' + (state.toCall ? '맞출 금액 ' + fmt(state.toCall) + '칩' : '추가로 맞출 칩 없음') : hint, 640, 772);
    for (let i = 0; i < this.menu.length; i++) {
      const option = this.menu[i],
        selected = i === this.focus,
        pressed = now < this.pressedUntil && this.pressed === option.kind + ':' + (option.action ?? option.index ?? ''),
        w = option.width || 270;
      c.fillStyle = pressed ? '#92753b' : selected ? 'rgba(193,154,72,.5)' : 'rgba(23,49,51,.85)';
      rect(c, option.x - w / 2, option.y - 32, w, 64, 11);
      c.fill();
      c.strokeStyle = selected ? '#ffe49b' : '#7c8876';
      c.lineWidth = selected ? 4 : 1;
      c.stroke();
      c.fillStyle = selected ? '#fff1c3' : '#bfccca';
      c.font = '600 34px ' + serif;
      c.fillText(option.label, option.x, option.y + 8, w - 12);
    }
    if (!this.menu.length) {
      c.fillStyle = '#c0cec4';
      c.font = '24px sans-serif';
      c.fillText(
        state?.phase === 'RESULT' ? '다음 판 준비 중'
          : model.active >= 0 ? '손가락 간격으로 천천히 들춰보세요'
          : state?.phase === 'LOBBY' ? (state.ready ? '테이블 준비 중' : '참가 상태 확인 중')
          : '상대 차례',
        640,
        835,
      );
    }
    c.fillStyle = '#afc4c4';
    c.font = '20px sans-serif';

    c.fillStyle = '#e3c789';
    c.fillText(
      '스택 ' +
        fmt(state?.myStack) +
        ' · 보유 ' +
        fmt(state?.balance) +
        ' · SB ' +
        fmt(state?.smallBlind) +
        ' / BB ' +
        fmt(state?.bigBlind),
      640,
      952,
    );
    this.map.needsUpdate = true;
  }
}

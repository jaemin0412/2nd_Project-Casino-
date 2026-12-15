import { POKER_VIEW } from './pokerTuning.js';
import { isDealerPresentation } from './presentation.js';
import * as T from 'three';
import { PlayerMonitor } from '../blackjack/playerMonitor.js';
const fmt = (v) => Number(v || 0).toLocaleString();
const names = { FOLD: '폴드', CHECK: '체크', CALL: '콜', RAISE: '레이즈', ALL_IN: '올인' };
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
    this.canvas.height = POKER_VIEW.canvasHeight * POKER_VIEW.canvasScale;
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
      Math.min((2 * half * camera.aspect * 0.64) / this.width, (2 * half * 0.46) / this.height),
    );
    this.root.updateMatrixWorld(true);
  }
  point(x, y) {
    return this.root.localToWorld(
      new T.Vector3(
        (x / 1280 - 0.5) * this.width,
        (0.5 - y / POKER_VIEW.canvasHeight) * this.height,
        0.008,
      ),
    );
  }
  options() {
    const s = this.state || {},
      m = this.model;
    if (isDealerPresentation(s.phase)) return [];
    if (m.active >= 0) return [{ kind: 'cancel', label: '카드 내려놓기', x: 640, y: 835 }];
    const next = (s.players?.find((p) => p.self)?.cards || []).findIndex((_, i) => !m.opened[i]);
    if (next >= 0 && s.phase !== 'RESULT')
      return [
        {
          kind: 'peek',
          index: next,
          label: next === 0 ? '① 왼쪽 카드 확인' : '② 오른쪽 카드 확인',
          x: 460,
          y: 835,
        },
        ...(s.allowedActions?.includes('FOLD')
          ? [{ kind: 'action', action: 'FOLD', label: '폴드', x: 820, y: 835 }]
          : []),
      ];
    if (m.raiseMode)
      return [
        { kind: 'less', label: '− 100', x: 230, y: 835 },
        { kind: 'raise', label: fmt(m.raiseTo) + ' 레이즈', x: 640, y: 835 },
        { kind: 'more', label: '+ 100', x: 1050, y: 835 },
        { kind: 'back', label: '뒤로', x: 640, y: 900 },
      ];
    const allowed = s.allowedActions || [];
    const acts = ['CHECK', 'CALL', 'RAISE', 'FOLD', 'ALL_IN'].filter((a) => allowed.includes(a));
    if (acts.length)
      return acts.map((action, i) => ({
        kind: 'action',
        action,
        label: names[action] + (action === 'CALL' ? ' ' + fmt(s.toCall) : ''),
        x: (1280 * (i + 1)) / (acts.length + 1),
        y: 835,
      }));
    if (['LOBBY', 'RESULT'].includes(s.phase))
      return [{ kind: 'ready', label: s.ready ? '다음 판 관전' : '게임 참가', x: 640, y: 835 }];
    return [];
  }
  click(command) {
    if (command && !this.blocked) this.onCommand?.(command);
  }
  pick(ray) {
    if (this.blocked || !this.root.visible) return null;
    const hit = ray.intersectObject(this.mesh)[0];
    if (!hit?.uv) return null;
    const x = hit.uv.x * 1280,
      y = (1 - hit.uv.y) * POKER_VIEW.canvasHeight;
    return (
      this.menu.find(
        (c) => Math.abs(x - c.x) < (c.kind === 'back' ? 110 : 145) && Math.abs(y - c.y) < 35,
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
      this.focus = 0;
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
    ]);
    if (signature === this.signature) return;
    this.signature = signature;
    const c = this.canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(POKER_VIEW.canvasScale, 0, 0, POKER_VIEW.canvasScale, 0, 0);
    c.fillStyle = 'rgba(10,20,32,.73)';
    rect(c, 4, 4, 1272, 952, 22);
    c.fill();
    c.strokeStyle = '#c8ab70';
    c.lineWidth = 3;
    c.stroke();
    c.textAlign = 'left';
    c.fillStyle = '#efd8a3';
    c.font = 'bold 30px Georgia';
    c.fillText('CASH-NO · POKER', 28, 48);
    c.textAlign = 'right';
    c.fillStyle = '#a9d2cc';
    c.font = '23px sans-serif';
    c.fillText('SEAT ' + (state?.mySeat || '—') + ' · ROUND ' + (state?.roundNo || '—'), 1250, 46);
    c.textAlign = 'center';
    c.fillStyle = '#f5e6bd';
    c.font = 'bold 29px sans-serif';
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
        h = 300,
        y = 150;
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
        c.fillText(suit, x + w / 2, y + 221);
      } else {
        c.fillStyle = '#9cafaa';
        c.textAlign = 'center';
        c.font = '20px sans-serif';
        c.fillText(i < 3 ? 'FLOP' : i === 3 ? 'TURN' : 'RIVER', x + w / 2, y + 158);
      }
    }
    const mine = state?.players?.find((p) => p.self),
      cards = mine?.cards || [];
    for (let i = 0; i < cards.length; i++) {
      c.fillStyle = model.active === i ? '#f7db92' : '#bac7c5';
      c.font = 'bold 22px sans-serif';
      c.fillText(
        (i === 0 ? '① 왼쪽' : '② 오른쪽') +
          (model.opened[i] ? ' · 확인 완료' : model.active === i ? ' · 들춰보는 중' : ' · 뒷면'),
        i === 0 ? 485 : 795,
        485,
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
        ? '엄지·검지를 붙였다 천천히 벌리기 · V는 현재 카드만 즉시 공개'
        : cards.some((_, i) => !model.opened[i])
          ? '검지 좌우 → 카드 확인 선택 · 주먹 → 집기'
          : '검지 좌우 → 메뉴 이동 · 주먹 → 선택';
    c.fillText(hint, 640, 772);
    for (let i = 0; i < this.menu.length; i++) {
      const option = this.menu[i],
        selected = i === this.focus,
        w = this.menu.length > 4 ? 190 : option.kind === 'back' ? 190 : 270;
      c.fillStyle = selected ? 'rgba(193,154,72,.5)' : 'rgba(23,49,51,.85)';
      rect(c, option.x - w / 2, option.y - 32, w, 64, 11);
      c.fill();
      c.strokeStyle = selected ? '#ffe49b' : '#7c8876';
      c.lineWidth = selected ? 4 : 1;
      c.stroke();
      c.fillStyle = selected ? '#fff1c3' : '#bfccca';
      c.font = 'bold 23px sans-serif';
      c.fillText(option.label, option.x, option.y + 8, w - 12);
    }
    if (!this.menu.length) {
      c.fillStyle = '#c0cec4';
      c.font = '24px sans-serif';
      c.fillText(
        state?.phase === 'RESULT'
          ? '결과 확인 후 다음 판으로 진행합니다'
          : '다른 플레이어의 차례입니다',
        640,
        835,
      );
    }
    c.fillStyle = '#afc4c4';
    c.font = '20px sans-serif';
    if (!model.raiseMode)
      c.fillText('검지 좌우 → 이동 · 주먹 → 선택 · 카드는 왼쪽부터 한 장씩', 640, 924);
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

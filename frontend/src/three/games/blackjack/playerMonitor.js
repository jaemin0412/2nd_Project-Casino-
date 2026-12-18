import * as T from 'three';
import { drawChipFace } from '../../common/chips/chipFace.js';
import { CHIP_DENOMS } from '../../../games/common/chips.js';
const actions = ['HIT', 'STAND', 'DOUBLE', 'SPLIT'];
const names = { HIT: '한 장 더', STAND: '멈추기', DOUBLE: '두 배', SPLIT: '패 나누기' };
const descriptions = { HIT: '카드 1장 받기', STAND: '현재 점수 유지', DOUBLE: '베팅 2배 · 카드 1장', SPLIT: '같은 카드 두 패로 나누기' };
const label = (c) => (c ? ({ S: '♠', H: '♥', D: '♦', C: '♣' }[c[0]] || '') + c.slice(1) : '뒷면');
function rect(c, x, y, w, h, r = 12) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** Seat-fixed glass console; it does not follow head motion or expose the private peek card. */
export class PlayerMonitor {
  constructor(scene, callbacks = {}) {
    this.callbacks = callbacks;
    this.root = new T.Group();
    this.root.name = 'blackjack-personal-monitor';
    scene.add(this.root);
    this.width = 1.1;
    this.height = (this.width * 550) / 1280;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1280;
    this.canvas.height = 720;
    this.map = new T.CanvasTexture(this.canvas);
    this.map.colorSpace = T.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.mesh = new T.Mesh(
      new T.PlaneGeometry(this.width, this.height),
      new T.MeshBasicMaterial({
        map: this.map,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
    );
    this.mesh.renderOrder = 25;
    this.root.add(this.mesh);
    this.unit = 500;
    this.blocked = false;
    this.focus = 0;
    this.menu = [];
  }
  setSeat(frame) {
    this.frame = frame;
    this.root.position.copy(frame.point(0, 0.78, 1.38));
    this.root.lookAt(frame.position);
    this.root.updateMatrixWorld(true);
    this.signature = '';
  }
  fit(camera) {
    if (!this.frame) return;
    this.root.scale.setScalar(1);
    this.root.position.copy(this.frame.point(0, 0.78, 1.38));
    this.root.lookAt(this.frame.position);
    this.root.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const center = this.root.position.clone().project(camera);
    const up = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const depth = this.root.position.distanceTo(camera.position),
      half = depth * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    this.root.position.addScaledVector(up, (-0.25 - center.y) * half);
    for (let i = 0; i < 25; i++) {
      this.root.updateMatrixWorld(true);
      const corners = [
        [0, 0],
        [1280, 0],
        [0, 720],
        [1280, 720],
      ].map(([x, y]) => this.point(x, y).project(camera));
      if (corners.every((p) => Math.abs(p.x) < 0.82 && p.y > -0.84 && p.y < 0.2)) break;
      this.root.scale.multiplyScalar(0.94);
    }
    this.root.updateMatrixWorld(true);
  }
  options() {
    const s = this.state || {};
    if (s.phase === 'BETTING' && s.eligible && !s.confirmed)
      return [
        ...CHIP_DENOMS.map((c, i) => ({ kind: 'unit', value: c.value, x: 160 + i * 320, y: 350 })),
        ...(s.undoCount > 0 ? [{ kind: 'undo', x: 640, y: 485 }] : []),
      ];
    if (s.phase === 'PLAYER_TURNS')
      return this.canOpen
        ? [{ kind: 'open', x: 640, y: 360 }]
        : actions
            .filter((a) => s.allowedActions?.includes(a))
            .map((a) => ({ kind: 'action', action: a, x: 160 + actions.indexOf(a) * 320, y: 485 }));
    return [];
  }
  move(direction) {
    if (this.menu.length) {
      this.focus = (this.focus + direction + this.menu.length) % this.menu.length;
      this.signature = '';
    }
  }
  select() {
    if (!this.blocked) this.click(this.menu[this.focus]);
  }
  focused() {
    return this.menu[this.focus];
  }
  point(x, y) {
    return this.root.localToWorld(
      new T.Vector3((x / 1280 - 0.5) * this.width, (0.5 - y / 720) * this.height, 0.008),
    );
  }
  pick(ray) {
    if (!this.root.visible || this.blocked) return null;
    const hit = ray.intersectObject(this.mesh)[0];
    if (!hit?.uv) return null;
    const x = hit.uv.x * 1280,
      y = (1 - hit.uv.y) * 720;
    if (this.state.phase === 'BETTING' && this.state.eligible && !this.state.confirmed) {
      if (y >= 300 && y <= 390)
        return {
          kind: 'unit',
          value: CHIP_DENOMS[Math.max(0, Math.min(3, Math.floor(x / 320)))].value,
        };
      if (y >= 435 && y <= 530 && this.state.myHands?.length) return { kind: 'undo' };
    }
    if (this.state.phase === 'PLAYER_TURNS') {
      if (this.canOpen && y >= 330 && y <= 410) return { kind: 'open' };
      if (y >= 435 && y <= 530) {
        const action = actions[Math.max(0, Math.min(3, Math.floor(x / 320)))];
        if (this.state.allowedActions?.includes(action)) return { kind: 'action', action };
      }
    }
    return null;
  }
  click(command) {
    if (!command) return;
    const cb = this.callbacks;
    if (command.kind === 'unit') {
      cb.onSelectChip?.(command.value);
      cb.onBet?.(command.value);
    } else if (command.kind === 'undo') cb.onUndo?.();
    else if (command.kind === 'confirm') cb.onConfirm?.();
    else if (command.kind === 'action') cb.onAction?.(command.action);
    else if (command.kind === 'grip') cb.onGrip?.();
    else if (command.kind === 'open') cb.onOpen?.();
  }
  sync(state, unit, blocked, now) {
    this.state = state || {};
    this.unit = unit || 500;
    this.blocked = blocked;
    const previousFocus = this.focused();
    const oldKey = this.menu?.map((c) => c.kind + ':' + (c.action || c.value || '')).join();
    this.canOpen = !!state?.myHands?.some((h) => h.canOpen);
    this.menu = this.options();
    if (oldKey !== this.menu.map((c) => c.kind + ':' + (c.action || c.value || '')).join())
      this.focus = Math.max(
        0,
        this.menu.findIndex(
          (c) =>
            c.kind === previousFocus?.kind &&
            c.value === previousFocus?.value &&
            c.action === previousFocus?.action,
        ),
      );
    this.focus = Math.min(this.focus, Math.max(0, this.menu.length - 1));
    this.root.visible = ['BETTING', 'PLAYER_TURNS'].includes(state?.phase);
    if (!this.root.visible) return;
    const elapsed = now - (state?.receivedAt || now),
      seconds = Math.max(
        0,
        Math.ceil(((state?.deadline || 0) - (state?.serverTime || 0) - elapsed) / 1000),
      ),
      key = JSON.stringify([
        state,
        unit,
        blocked,
        seconds,
        this.focus,
        state?.phase === 'BETTING' ? Math.floor(now / 40) : 0,
      ]);
    if (key === this.signature) return;
    this.signature = key;
    const c = this.canvas.getContext('2d');
    c.clearRect(0, 0, 1280, 720);
    const glass = c.createLinearGradient(0, 0, 0, 720);
    glass.addColorStop(0, 'rgba(24,63,51,.94)');
    glass.addColorStop(1, 'rgba(11,27,25,.92)');
    c.fillStyle = glass;
    rect(c, 4, 4, 1272, 712, 22);
    c.fill();
    c.strokeStyle = '#c8ab70';
    c.lineWidth = 3;
    c.stroke();
    c.textAlign = 'left';
    c.fillStyle = '#efd8a3';
    c.font = 'bold 30px Georgia';
    c.fillText('CASH-NO · BLACKJACK', 34, 51);
    c.fillStyle = '#a9d2cc';
    c.font = '23px sans-serif';
    c.textAlign = 'right';
    c.fillText(
      state.phase === 'BETTING' ? '베팅 시간  ·  ' + seconds + '초' : '플레이어 차례',
      1246, 49,
    );
    c.strokeStyle = '#c8ab7066';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(34, 74);
    c.lineTo(1246, 74);
    c.stroke();
    c.textAlign = 'left';
    c.fillStyle = '#d9c79d';
    c.font = 'bold 24px Georgia';
    c.fillText('딜러', 34, 123);
    c.font = '21px sans-serif';
    c.fillStyle = '#c3d5d5';
    c.fillText(state.dealerScore == null ? (state.dealerCards?.length ? '공개 카드만 표시' : '배분 대기') : state.dealerScore + '점', 34, 153);
    (state?.dealerCards || []).forEach((card, i) => {
      c.fillStyle = card ? 'rgba(255,247,225,.94)' : '#70273f';
      rect(c, 28 + i * 90, 188, 78, 105, 6);
      c.fill();
      c.fillStyle = card ? (/^[HD]/.test(card) ? '#ad2944' : '#172c38') : '#e4c47e';
      c.font = 'bold 27px Georgia';
      c.textAlign = 'center';
      c.fillText(card ? label(card) : 'A', 67 + i * 90, 248);
    });
    c.textAlign = 'left';
    c.fillStyle = '#d9c79d';
    c.font = 'bold 24px sans-serif';
    c.fillText('내 패', 610, 123);
    const hands = state?.myHands || [];
    if (!hands.length) {
      c.fillStyle = '#a8c5c6';
      c.font = '22px sans-serif';
      c.fillText('베팅 후 카드를 받습니다.', 610, 195);
    }
    hands.forEach((h, i) => {
      const y = 153 + i * 72;
      c.fillStyle = h.active ? 'rgba(162,124,49,.28)' : 'rgba(31,50,61,.48)';
      rect(c, 600, y, 650, 65, 8);
      c.fill();
      c.fillStyle = '#fff0ca';
      c.font = 'bold 24px sans-serif';
      c.textAlign = 'left';
      c.fillText(
        (h.split ? i + 1 + '번 패 · ' : '') +
          (h.score == null ? '직접 확인' : h.score + '점') +
          (h.soft ? ' SOFT' : ''),
        617,
        y + 27,
      );
      c.fillStyle = '#c2d5d5';
      c.font = '20px sans-serif';
      c.fillText(h.cards.map(label).join('  '), 617, y + 53);
      c.textAlign = 'right';
      c.fillStyle = '#e5c58c';
      c.fillText(h.wager.toLocaleString() + ' 칩', 1230, y + 28);
    });
    const button = (text, x, y, w, h, enabled = true, selected = false, description = '') => {
      c.fillStyle = selected
        ? 'rgba(160,123,54,.95)'
        : enabled
          ? 'rgba(29,63,74,.94)'
          : 'rgba(35,44,51,.7)';
      rect(c, x, y, w, h, 12);
      c.fill();
      c.lineWidth = selected ? 4 : 1.5;
      c.strokeStyle = enabled ? '#d1b875' : '#687777';
      c.stroke();
      c.textAlign = 'center';
      c.fillStyle = enabled ? '#fff2d2' : '#8d9b9e';
      c.font = 'bold 27px sans-serif';
      c.fillText(text, x + w / 2, y + h / 2 + (description ? -4 : 10));
      if (description) {
        c.font = '19px sans-serif';
        c.fillStyle = enabled ? '#e1d2a8' : '#8d9b9e';
        c.fillText(description, x + w / 2, y + h / 2 + 26);
      }
    };
    if (state?.phase === 'BETTING' && state.eligible && !state.confirmed) {
      CHIP_DENOMS.forEach((chip, i) => {
        const x = 160 + i * 320,
          y = 350 - Math.sin(now / 900 + i * 0.7) * 9,
          focused = this.focus === i;
        c.save();
        c.translate(x, y);
        c.scale(0.94 + Math.sin(now / 1800 + i) * 0.06, 1);
        drawChipFace(c, chip, 66, chip.value, focused, 14);
        c.restore();
      });
      const total = state.myHands?.reduce((n, h) => n + h.wager, 0) || 0;
      button(
        '베팅 금액 $' + total.toLocaleString() + ' · 직전 칩 취소 ↓',
        25,
        435,
        1230,
        95,
        !blocked && total > 0,
        this.focus === 4,
      );
    } else if (state?.phase === 'PLAYER_TURNS') {
      if (this.canOpen) {
        button(
          '손을 카드 모서리에 · 엄지와 검지로 천천히 들춰보기',
          25,
          330,
          1230,
          80,
          !blocked,
          true,
        );
        c.globalAlpha = 0.62;
        c.fillStyle = '#f4e5bc';
        c.font = '24px sans-serif';
        c.textAlign = 'center';
        c.fillText('바로 공개를 원하면 V를 하세요', 640, 560);
        c.globalAlpha = 1;
      } else {
        c.textAlign = 'center';
        c.fillStyle = '#b1d2c8';
        c.font = '24px sans-serif';
        c.fillText(
          state.activeSeat === state.mySeat
            ? '내 차례 · 행동을 선택하세요'
            : state.activeSeat + '번 좌석 진행 중',
          640,
          383,
        );
      }
      actions.forEach((a, i) =>
        button(
          names[a],
          15 + i * 317,
          435,
          302,
          95,
          !blocked && state.allowedActions?.includes(a),
          this.focused()?.action === a,
          descriptions[a],
        ),
      );
    } else {
      c.textAlign = 'center';
      c.fillStyle = '#bad4cb';
      c.font = '26px sans-serif';
      c.fillText(
        state?.confirmed
          ? '공용 딜러가 진행하고 있습니다.'
          : '이번 판 관전 · 다음 베팅 시간에 참여하세요.',
        640,
        422,
      );
    }
    c.textAlign = 'center';
    c.fillStyle = '#afc4c4';
    c.font = '21px sans-serif';
    if (state.phase === 'BETTING' && state.eligible && !state.confirmed) {
      c.fillText('검지 좌우로 칩 선택  ·  주먹으로 칩 놓기  ·  V로 베팅 확정', 640, 597);
      c.fillText('주먹을 2초 유지하면 연속 베팅  ·  검지를 아래로 내려 직전 칩 취소', 640, 634);
    } else if (state.phase === 'PLAYER_TURNS' && !this.canOpen && state.allowedActions?.length) {
      c.fillText('검지 좌우로 행동 고르기  ·  주먹으로 선택', 640, 612);
    }
    c.fillStyle = '#e3c789';
    c.font = '22px sans-serif';
    c.fillText(
      '보유 ' +
        Number(state?.chipBalance || 0).toLocaleString() +
        ' 칩 · 공동 테이블 ' +
        (state?.participants?.length || 0) +
        '/6명',
      640,
      681,
    );
    this.map.needsUpdate = true;
  }
}

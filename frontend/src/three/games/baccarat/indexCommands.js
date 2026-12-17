import { MenuGesture } from '../blackjack/menuGesture.js';
import { HAND_LOSS_GRACE_MS } from './commandGesture.js';

const ARM_MS = 50;
const FIST_MS = 50;
const SELECT_COOLDOWN_MS = 240;
const CONFIRM_MS = 250;
const HOLD_MS = 1500;
const REPEAT_MS = 300;

export class IndexCommands {
  constructor() {
    this.menu = new MenuGesture();
    this.reset();
  }

  reset() {
    this.menu.block();
    this.lastSeen = -Infinity;
    this.clearGrip();
    this.nextSelect = 0;
    this.vSince = null;
    this.vSent = false;
  }

  clearGrip() {
    this.palmSince = null;
    this.fistSince = null;
    this.armedUntil = -Infinity;
    this.nextRepeat = Infinity;
  }

  update(sample) {
    const { points, confidence = 1, now, aspect = 4 / 3 } = sample;
    const nav = this.menu.update(sample);
    const valid = points?.length === 21 && confidence >= 0.3
      && points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));
    if (!valid) {
      this.vSince = null;
      this.clearGrip();
      return { present: false, lost: now - this.lastSeen > HAND_LOSS_GRACE_MS };
    }
    if (now - this.lastSeen > 300) { this.clearGrip(); this.vSince = null; }
    this.lastSeen = now;

    const distance = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const extension = [5, 9, 13, 17].map((i) =>
      distance(points[i + 3], points[0]) / Math.max(0.001, distance(points[i + 1], points[0])),
    );
    const [index, middle, ring, pinky] = extension;
    const victory = index > 1.12 && middle > 1.12 && ring < 1.08 && pinky < 1.08;
    if (victory) {
      this.clearGrip();
      this.vSince ??= now;
      const confirm = !this.vSent && now - this.vSince >= CONFIRM_MS;
      if (confirm) this.vSent = true;
      return { present: true, pose: 'v', command: confirm ? 'confirm' : undefined };
    }
    this.vSince = null;
    this.vSent = false;
    const palm = extension.every((v) => v > 1.07);
    const fist = !palm && extension[0] < 1.08 && extension.filter((v) => v < 1.12).length >= 3;
    let command;
    if (palm) {
      this.palmSince ??= now;
      if (now - this.palmSince >= ARM_MS) this.armedUntil = now + 1100;
    } else this.palmSince = null;

    if (fist) {
      this.fistSince ??= now;
      if (this.nextRepeat === Infinity && now <= this.armedUntil && now >= this.nextSelect
          && now - this.fistSince >= FIST_MS) {
        this.armedUntil = -Infinity;
        this.nextSelect = now + SELECT_COOLDOWN_MS;
        this.nextRepeat = this.fistSince + HOLD_MS;
        command = 'grip';
      } else if (now >= this.nextRepeat) {
        this.nextRepeat = now + REPEAT_MS;
        command = 'repeat';
      }
    } else {
      this.fistSince = null;
      this.nextRepeat = Infinity;
      if (nav.pose === 'index' && !palm) this.armedUntil = -Infinity;
    }

    command ??= nav.undo ? 'cancel' : nav.move > 0 ? 'right' : nav.move < 0 ? 'left' : undefined;
    return { present: true, pose: fist ? 'fist' : nav.pose, command };
  }
}

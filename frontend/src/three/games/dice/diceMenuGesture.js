import { PokerMenuGesture } from '../poker/menuGesture.js';

const settings = {
  minMove: 0.015,
  maxMove: 0.029,
  palmMoveRatio: 0.14,
  moveCooldownMs: 195,
  rearmQuietMs: 85,
  quietMotion: 0.004,
  fistHoldMs: 110,
  selectAfterMoveMs: 210,
  victoryHoldMs: 210,
  selectCooldownMs: 180,
};

export class DiceMenuGesture {
  constructor() {
    this.recognizer = new PokerMenuGesture(settings);
    this.locked = true;
    this.openSince = null;
    this.fistSince = null;
    this.lastSeen = null;
    this.selectAfter = 0;
    this.vSince = null;
    this.vSent = false;
  }

  setSensitivity(gain) {
    const divisor = Math.max(0.7, Math.min(1.4, gain));
    for (const key of ['minMove', 'maxMove', 'palmMoveRatio']) {
      this.recognizer.config[key] = settings[key] / divisor;
    }
  }

  block() {
    this.recognizer.block();
    this.locked = true;
    this.openSince = this.fistSince = this.lastSeen = null;
    this.selectAfter = 0;
    this.vSince = null;
    this.vSent = false;
  }

  update(sample) {
    const { now } = sample;
    const result = this.recognizer.update({ ...sample, repeatable: false });
    if (!result.pose) {
      this.openSince = this.fistSince = this.vSince = null;
      if (this.lastSeen !== null && now - this.lastSeen > 450) this.locked = true;
      return {};
    }
    if (this.lastSeen !== null && now - this.lastSeen > 450) {
      this.locked = true;
      this.openSince = this.fistSince = this.vSince = null;
    }
    this.lastSeen = now;
    const { points, aspect = 4 / 3 } = sample;
    const reach = index => Math.hypot((points[index].x - points[0].x) * aspect, points[index].y - points[0].y);
    const curled = base => reach(base + 3) < reach(base + 1) * .98;
    const victory = sample.allowBack && reach(8) > reach(6) * 1.1 && reach(12) > reach(10) * 1.1
      && curled(13) && curled(17);
    if (victory) {
      this.locked = true;
      this.openSince = this.fistSince = null;
      this.vSince ??= now;
      const back = !this.vSent && now - this.vSince >= settings.victoryHoldMs;
      if (back) this.vSent = true;
      return { pose: 'v', back };
    }
    this.vSince = null;
    this.vSent = false;
    if (result.move || result.undo) {
      this.locked = true;
      this.openSince = this.fistSince = null;
      this.selectAfter = now + settings.selectAfterMoveMs;
      return { pose: result.pose, move: result.move, undo: result.undo };
    }
    const { candidate } = this.recognizer;
    if (candidate === 'fist') {
      if (!curled(5) || [5, 9, 13, 17].filter(curled).length < 3) {
        this.fistSince = this.openSince = null;
        return { pose: 'neutral' };
      }
      this.openSince = null;
      this.fistSince ??= now;
      const select = !this.locked && now - this.fistSince >= settings.fistHoldMs;
      if (select) this.locked = true;
      return { pose: 'fist', select };
    }
    this.fistSince = null;
    if (candidate === 'palm' || candidate === 'index') {
      this.openSince ??= now;
      if (now - this.openSince >= 60 && now >= this.selectAfter) this.locked = false;
    } else this.openSince = null;
    return { pose: result.pose, move: result.move, undo: result.undo };
  }
}

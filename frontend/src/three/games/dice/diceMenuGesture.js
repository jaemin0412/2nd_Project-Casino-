import { PokerMenuGesture } from '../poker/menuGesture.js';

const settings = {
  minMove: 0.015,
  maxMove: 0.029,
  palmMoveRatio: 0.14,
  moveCooldownMs: 195,
  rearmQuietMs: 85,
  quietMotion: 0.004,
  fistHoldMs: 105,
  selectCooldownMs: 180,
};

export class DiceMenuGesture {
  constructor() {
    this.recognizer = new PokerMenuGesture(settings);
    this.locked = false;
    this.openSince = null;
  }

  setSensitivity(gain) {
    const divisor = Math.max(0.7, Math.min(1.4, gain));
    for (const key of ['minMove', 'maxMove', 'palmMoveRatio']) {
      this.recognizer.config[key] = settings[key] / divisor;
    }
  }

  block() {
    this.recognizer.block();
    this.openSince = null;
  }

  update(sample) {
    const result = this.recognizer.update({ ...sample, repeatable: false });
    if (this.locked) {
      if (sample.points && result.pose === 'palm' && this.recognizer.candidate === 'palm') {
        this.openSince ??= sample.now;
        if (sample.now - this.openSince >= 70) this.locked = false;
      } else {
        this.openSince = null;
      }
      return { pose: result.pose, move: result.move, undo: result.undo };
    }
    if (result.select) {
      this.locked = true;
      this.openSince = null;
    }
    return result;
  }
}

import { MenuGesture } from '../blackjack/menuGesture.js';
import { HAND_LOSS_GRACE_MS } from './commandGesture.js';

export class IndexCommands {
  constructor() {
    this.menu = new MenuGesture();
    this.reset();
  }

  reset() {
    this.menu.block();
    this.lastSeen = -Infinity;
  }

  update(sample) {
    const { points, confidence = 1, now } = sample;
    const result = this.menu.update(sample);
    if (points?.length !== 21 || confidence < 0.3 || !result.pose) {
      return { present: false, lost: now - this.lastSeen > HAND_LOSS_GRACE_MS };
    }
    this.lastSeen = now;
    const command = result.select ? 'grip' : result.undo ? 'cancel'
      : result.move > 0 ? 'right' : result.move < 0 ? 'left' : undefined;
    return { present: true, pose: result.pose, command };
  }
}

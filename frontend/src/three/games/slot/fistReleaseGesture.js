export class FistReleaseGesture {
  constructor({ fireOnClose = false } = {}) {
    this.fireOnClose = fireOnClose;
    this.reset();
  }

  reset() {
    this.phase = 'waiting';
    this.since = null;
  }

  get holding() { return this.phase === 'held'; }

  update(pose, now) {
    if (!pose) { this.reset(); return false; }
    if (this.phase === 'waiting') {
      if (pose === 'open') this.phase = 'ready';
      return false;
    }

    const expected = this.holding ? 'open' : 'closed';
    if (pose !== expected) {
      this.since = null;
      return false;
    }
    this.since ??= now;
    if (now - this.since < 65) return false;
    this.since = null;
    if (!this.holding) {
      this.phase = 'held';
      return this.fireOnClose;
    }
    this.phase = 'ready';
    return !this.fireOnClose;
  }
}

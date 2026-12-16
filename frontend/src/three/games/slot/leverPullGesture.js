export class LeverPullGesture {
  constructor() { this.reset(); }

  reset() {
    this.ready = false;
    this.closedSince = null;
    this.grip = null;
    this.openSince = null;
    this.origin = null;
    this.lastSeen = null;
    this.progress = 0;
  }

  update(sample, pose, now, sensitivity = 1) {
    if (!sample) {
      if (this.grip && now - this.lastSeen <= 190) return { phase: 'pull', progress: this.progress };
      this.reset();
      return { phase: 'idle', progress: 0 };
    }
    this.lastSeen = now;
    if (pose === 'open' && !this.grip) {
      this.reset();
      this.ready = true;
      return { phase: 'idle', progress: 0 };
    }
    if (!this.ready) return { phase: 'release', progress: 0 };
    if (!this.grip) {
      if (pose !== 'closed') {
        this.closedSince = null;
        this.origin = null;
        return { phase: 'idle', progress: 0 };
      }
      this.closedSince ??= now;
      this.origin ??= { x: sample.palmX, y: sample.palmY, now };
      if (now - this.closedSince < 30) return { phase: 'idle', progress: 0 };
      this.grip = this.origin;
    }
    if (pose === 'open') {
      this.openSince ??= now;
      if (now - this.openSince >= 145) {
        this.reset();
        this.ready = true;
        return { phase: 'idle', progress: 0 };
      }
    } else this.openSince = null;
    if (Math.abs(sample.palmX - this.grip.x) > .24 || now - this.grip.now > 3000) {
      this.reset();
      return { phase: 'release', progress: 0 };
    }
    const travel = Math.max(0, sample.palmY - this.grip.y - .006);
    const progress = Math.min(1, travel * sensitivity / .051);
    this.progress = progress;
    if (progress < 1 || pose === 'open') return { phase: 'pull', progress };
    this.reset();
    return { phase: 'fire', progress: 1 };
  }
}

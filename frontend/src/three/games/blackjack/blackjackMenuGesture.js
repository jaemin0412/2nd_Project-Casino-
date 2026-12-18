import { followIndex } from '../../common/tracking/indexNavigation.js';

const NAVIGATION = Object.freeze({
  palmScale: 0.09,
  minTravel: 0.012,
  maxTravel: 0.021,
  horizontalRatio: 0.85,
  cooldownMs: 150,
});
/** Low-travel commands. Handedness score is not tracking confidence. */
export class BlackjackMenuGesture {
  constructor() {
    this.reset();
  }
  reset() {
    Object.assign(this, {
      pose: 'none',
      candidate: 'none',
      candidateSince: 0,
      since: 0,
      anchor: null,
      filtered: null,
      fired: false,
      fistArmed: false,
      nextRepeat: 0,
      lastSeen: 0,
      context: null,
      suppressed: false,
      blockedUntil: 0,
    });
  }
  block() {
    this.reset();
    this.suppressed = true;
  }
  update({ points, now, context, repeatable = false, confidence = 1, aspect = 4 / 3 }) {
    if (context !== this.context) {
      const held = this.suppressed || this.pose === 'fist';
      this.reset();
      this.context = context;
      this.suppressed = held;
      this.blockedUntil = now + 200;
    }
    if (
      !points ||
      points.length !== 21 ||
      confidence < 0.3 ||
      points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))
    ) {
      if (now - this.lastSeen > 350) {
        this.suppressed = true;
        this.fistArmed = false;
        this.anchor = this.filtered = null;
        this.candidate = this.pose = 'none';
      }
      return {};
    }
    if (this.lastSeen && now - this.lastSeen > 350) {
      this.anchor = this.filtered = null;
      this.fistArmed = false;
      this.suppressed = true;
      this.candidate = this.pose = 'none';
    }
    const sampleDelta = (now - (this.lastSeen || now - 50)) / 1000;
    this.lastSeen = now;
    const d = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const ext = [5, 9, 13, 17].map(
      (i) => d(points[i + 3], points[0]) > d(points[i + 1], points[0]) * (i === 5 && this.pose === 'index' ? 1.04 : 1.07),
    );
    const closed = ext.filter((v) => !v).length;
    const candidate = closed >= 3 && !ext[0] ? 'fist'
      : ext.every(Boolean) ? 'palm' : ext[0] ? 'index' : 'neutral';
    if (candidate !== this.candidate) {
      this.candidate = candidate;
      this.candidateSince = now;
    }
    if (candidate !== this.pose && now - this.candidateSince >= (candidate === 'index' ? 55 : 80)) {
      this.pose = candidate;
      this.fired = false;
      this.nextRepeat = now + 2000;
      if (candidate !== 'index') this.anchor = this.filtered = null;
    }
    if (this.pose !== 'fist' && candidate !== 'fist') this.suppressed = false;
    if ((candidate === 'index' || candidate === 'palm')
        && now >= this.blockedUntil && now - this.candidateSince >= (candidate === 'index' ? 55 : 80)) {
      this.fistArmed = true;
    }
    if (candidate === 'index') {
      const p = points[8];
      this.filtered = followIndex(this.filtered, p, sampleDelta);
      if (!this.anchor) {
        this.anchor = { ...this.filtered };
        return { pose: this.pose };
      }
      if (this.pose !== 'index') return { pose: this.pose };
      if (now < this.blockedUntil) return { pose: this.pose };
      const dx = this.filtered.x - this.anchor.x,
        dy = this.filtered.y - this.anchor.y;
      // Compare horizontal travel with palm width in the same normalized coordinate system.
      const palm = d(points[5], points[17]) / aspect;
      const threshold = Math.min(NAVIGATION.maxTravel,
        Math.max(NAVIGATION.minTravel, palm * NAVIGATION.palmScale));
      const rawDx = p.x - this.anchor.x;
      if (Math.abs(dx) > threshold && Math.abs(rawDx) > threshold && Math.sign(dx) === Math.sign(rawDx)
          && Math.abs(dx) > Math.abs(dy) * NAVIGATION.horizontalRatio) {
        this.anchor = { x: p.x, y: p.y };
        this.blockedUntil = now + NAVIGATION.cooldownMs;
        this.fistArmed = true;
        return { move: dx < 0 ? 1 : -1, pose: this.pose };
      }
      if (dy > 0.115 && dy > Math.abs(dx) * 1.4) {
        this.anchor = { ...this.filtered };
        this.blockedUntil = now + 500;
        this.fistArmed = false;
        return { undo: true, pose: this.pose };
      }
    }
    if (
      this.pose === 'fist' &&
      candidate === 'fist' &&
      !this.suppressed &&
      now >= this.blockedUntil
    ) {
      const armed = this.fistArmed;
      if (!this.fired && armed && now - this.candidateSince >= 105) {
        this.fired = true;
        this.fistArmed = false;
        this.nextRepeat = this.candidateSince + 2000;
        this.blockedUntil = now + 200;
        return { select: true, pose: this.pose };
      }
      if (this.fired && repeatable && now >= this.nextRepeat) {
        this.nextRepeat = now + 300;
        this.blockedUntil = now + 200;
        return { select: true, repeat: true, pose: this.pose };
      }
    }
    return { pose: this.pose };
  }
}

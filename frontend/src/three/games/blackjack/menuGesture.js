import { followIndex, indexTravel } from '../../common/tracking/indexNavigation.js';

export const BLACKJACK_INDEX_NAVIGATION = Object.freeze({
  palmScale: 0.12,
  minTravel: 0.013,
  maxTravel: 0.027,
  horizontalRatio: 1.12,
  cooldownMs: 210,
  settleMs: 100,
});

const DEFAULT_NAVIGATION = {
  horizontalRatio: 0.92,
  cooldownMs: 350,
  settleMs: 180,
};

/** Low-travel commands. Handedness score is not tracking confidence. */
export class MenuGesture {
  constructor({ directFist = false, navigation = DEFAULT_NAVIGATION } = {}) {
    this.directFist = directFist;
    this.navigation = navigation;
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
      palmUntil: 0,
      fistArmed: false,
      nextRepeat: 0,
      lastSeen: 0,
      context: null,
      navLatched: false,
      quietSince: 0,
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
      if (now - this.lastSeen > 500) {
        this.suppressed = true;
        this.palmUntil = 0;
        this.fistArmed = false;
        this.anchor = this.filtered = null;
        this.candidate = this.pose = 'none';
      }
      return {};
    }
    const sampleDelta = (now - (this.lastSeen || now - 50)) / 1000;
    this.lastSeen = now;
    const d = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const ext = [5, 9, 13, 17].map(
      (i) => d(points[i + 3], points[0]) > d(points[i + 1], points[0]) * 1.07,
    );
    const closed = ext.filter((v) => !v).length;
    const candidate = closed >= 3 && !ext[0] ? 'fist'
      : ext.every(Boolean) ? 'palm' : ext[0] ? 'index' : 'neutral';
    if (candidate !== this.candidate) {
      this.candidate = candidate;
      this.candidateSince = now;
    }
    if (candidate !== this.pose && now - this.candidateSince >= 80) {
      this.pose = candidate;
      this.since = now;
      this.fired = false;
      this.nextRepeat = now + 2000;
      if (candidate !== 'index') this.anchor = this.filtered = null;
      this.navLatched = false;
      this.quietSince = 0;
    }
    if (this.pose !== 'fist' && candidate !== 'fist') this.suppressed = false;
    if (this.directFist && (candidate === 'index' || candidate === 'palm')
        && now >= this.blockedUntil && now - this.candidateSince >= 80) {
      this.fistArmed = true;
    }
    if (this.pose === 'palm' && candidate === 'palm' && now - this.since >= 55) {
      this.palmUntil = now + 1100;
    }
    if (candidate === 'index') {
      if (this.pose === 'index') this.palmUntil = 0;
      const p = points[8];
      const previousX = this.filtered?.x;
      this.filtered = followIndex(this.filtered, p, sampleDelta);
      if (!this.anchor) {
        this.anchor = { ...this.filtered };
        return { pose: this.pose };
      }
      if (this.pose !== 'index') return { pose: this.pose };
      if (this.navLatched) {
        if (Math.abs(this.filtered.x - (previousX ?? this.filtered.x)) < 0.004) {
          this.quietSince ||= now;
        } else this.quietSince = 0;
        if (this.quietSince && now - this.quietSince >= this.navigation.settleMs && now >= this.blockedUntil) {
          this.navLatched = false;
          this.anchor = { ...this.filtered };
        }
        return { pose: this.pose };
      }
      if (now < this.blockedUntil) return { pose: this.pose };
      const dx = this.filtered.x - this.anchor.x,
        dy = this.filtered.y - this.anchor.y;
      const palm = d(points[5], points[17]),
        threshold = this.navigation.palmScale
          ? Math.min(this.navigation.maxTravel, Math.max(this.navigation.minTravel, palm * this.navigation.palmScale))
          : indexTravel(palm);
      if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * this.navigation.horizontalRatio) {
        this.anchor = { ...this.filtered };
        this.navLatched = true;
        this.quietSince = 0;
        this.blockedUntil = now + this.navigation.cooldownMs;
        this.fistArmed = false;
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
      const armed = this.directFist ? this.fistArmed : this.palmUntil >= now;
      if (!this.fired && armed && now - this.candidateSince >= 105) {
        this.fired = true;
        this.fistArmed = false;
        if (this.directFist) this.nextRepeat = this.candidateSince + 2000;
        this.palmUntil = 0;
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

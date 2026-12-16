import { POKER_INPUT } from './pokerTuning.js';
import { followIndex, indexTravel } from '../../common/tracking/indexNavigation.js';

/** Low-travel commands. Handedness score is not tracking confidence. */
export class PokerMenuGesture {
  constructor(options = {}) {
    this.config = { ...POKER_INPUT, ...options };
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
    const cfg = this.config;
    if (context !== this.context) {
      const held = this.suppressed || this.pose === 'fist';
      this.reset();
      this.context = context;
      this.suppressed = held;
      this.blockedUntil = now + cfg.selectCooldownMs;
    }
    if (
      !points ||
      points.length !== 21 ||
      confidence < cfg.minConfidence ||
      points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))
    ) {
      if (now - this.lastSeen > cfg.trackingGraceMs) {
        this.suppressed = true;
        this.palmUntil = 0;
        this.anchor = this.filtered = null;
        this.candidate = this.pose = 'none';
      }
      return {};
    }
    const sampleDelta = (now - (this.lastSeen || now - 50)) / 1000;
    this.lastSeen = now;
    const d = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const ext = [5, 9, 13, 17].map(
      (i) => d(points[i + 3], points[0]) > d(points[i + 1], points[0]) * cfg.fingerExtension,
    );
    const closed = ext.filter((v) => !v).length;
    const candidate = closed >= 3 && !ext[0] ? 'fist'
      : ext.every(Boolean) ? 'palm' : ext[0] ? 'index' : 'neutral';
    if (candidate !== this.candidate) {
      this.candidate = candidate;
      this.candidateSince = now;
    }
    if (candidate !== this.pose && now - this.candidateSince >= cfg.poseStableMs) {
      this.pose = candidate;
      this.since = now;
      this.fired = false;
      this.nextRepeat = now + 2000;
      if (candidate !== 'index') this.anchor = this.filtered = null;
      this.navLatched = false;
      this.quietSince = 0;
    }
    if (this.pose !== 'fist' && candidate !== 'fist') this.suppressed = false;
    if (this.pose === 'palm' && candidate === 'palm' && now - this.candidateSince >= 75) {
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
        if (Math.abs(this.filtered.x - (previousX ?? this.filtered.x)) < cfg.quietMotion) {
          this.quietSince ||= now;
        } else this.quietSince = 0;
        if (
          this.quietSince &&
          now - this.quietSince >= cfg.rearmQuietMs &&
          now >= this.blockedUntil
        ) {
          this.navLatched = false;
          this.anchor = { ...this.filtered };
        }
        return { pose: this.pose };
      }
      if (now < this.blockedUntil) return { pose: this.pose };
      const dx = this.filtered.x - this.anchor.x,
        dy = this.filtered.y - this.anchor.y;
      const palm = d(points[5], points[17]),
        threshold = Math.min(cfg.maxMove, Math.max(cfg.minMove, indexTravel(palm) * cfg.palmMoveRatio / 0.16));
      if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 0.92) {
        this.anchor = { ...this.filtered };
        this.navLatched = true;
        this.quietSince = 0;
        this.blockedUntil = now + cfg.moveCooldownMs;
        return { move: dx < 0 ? 1 : -1, pose: this.pose };
      }
      if (dy > 0.115 && dy > Math.abs(dx) * 1.4) {
        this.anchor = { ...this.filtered };
        this.blockedUntil = now + 500;
        return { undo: true, pose: this.pose };
      }
    }
    if (
      this.pose === 'fist' &&
      candidate === 'fist' &&
      !this.suppressed &&
      now >= this.blockedUntil
    ) {
      if (!this.fired && this.palmUntil >= now && now - this.candidateSince >= cfg.fistHoldMs) {
        this.fired = true;
        this.palmUntil = 0;
        this.blockedUntil = now + cfg.selectCooldownMs;
        return { select: true, pose: this.pose };
      }
      if (this.fired && repeatable && now >= this.nextRepeat) {
        this.nextRepeat = now + 300;
        this.blockedUntil = now + cfg.selectCooldownMs;
        return { select: true, repeat: true, pose: this.pose };
      }
    }
    return { pose: this.pose };
  }
}

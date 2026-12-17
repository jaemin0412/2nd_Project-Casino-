const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const distance = (a, b, aspect) =>
  Math.hypot((a.x - b.x) * aspect, a.y - b.y, ((a.z || 0) - (b.z || 0)) * 0.25);
export function fingers(points, aspect) {
  return [5, 9, 13, 17].map((i) => {
    const a = points[i],
      b = points[i + 1],
      c = points[i + 3],
      ux = (a.x - b.x) * aspect,
      uy = a.y - b.y,
      vx = (c.x - b.x) * aspect,
      vy = c.y - b.y,
      angle = Math.acos(
        clamp((ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1), -1, 1),
      );
    return angle > 2.35 && distance(points[0], c, aspect) > distance(points[0], b, aspect) * 1.08;
  });
}

/** Position-independent commands. Landmarks never move the rendered hand or card anchor. */
export class CardGesture {
  constructor() {
    this.reset();
  }
  reset() {
    this.mode = 'IDLE';
    this.progress = 0;
    this.target = 0;
    this.pose = 'none';
    this.poseSince = 0;
    this.openSince = null;
    this.armed = false;
    this.vLatched = false;
    this.notVSince = 0;
    this.lastSeen = -Infinity;
    this.lastTime = 0;
    this.fullSince = null;
    this.closedGap = 0.2;
    this.cooldown = 0;
  }
  finish() {
    this.mode = 'IDLE';
    this.progress = 0;
    this.target = 0;
    this.armed = false;
    this.fullSince = null;
  }
  update({ points, confidence = 1, aspect = 4 / 3, now, canOpen = false, canHit = false }) {
    const dt = Math.min(0.15, Math.max(0.01, (now - (this.lastTime || now - 50)) / 1000));
    this.lastTime = now;
    if (
      !points ||
      points.length !== 21 ||
      confidence < 0.3 ||
      points.some((p) => ![p.x, p.y, p.z || 0].every(Number.isFinite))
    ) {
      if (now - this.lastSeen > 1500) this.finish();
      return this.state(false);
    }
    this.lastSeen = now;
    const extended = fingers(points, aspect),
      open = extended.filter(Boolean).length >= 3,
      v = extended[0] && extended[1] && !extended[2] && !extended[3],
      fist = !extended[0] && extended.filter(Boolean).length <= 1;
    const pose = open ? 'open' : v ? 'v' : fist ? 'fist' : 'pinch';
    if (pose !== this.pose) {
      this.pose = pose;
      this.poseSince = now;
    }
    const palm = Math.max(0.04, distance(points[5], points[17], aspect)),
      gap = distance(points[4], points[8], aspect) / palm;
    if (v && canOpen && this.mode !== 'WAIT' && now - this.poseSince >= 300) {
      this.mode = 'WAIT';
      this.progress = 1;
      return { ...this.state(true), command: 'open' };
    }
    if (this.mode === 'PEEK') {
      if (!canOpen || open) {
        this.finish();
        return { ...this.state(true), command: 'cancel' };
      }
      this.target = clamp((gap - this.closedGap) / 0.95, 0, 1);
      if (Math.abs(this.target - this.progress) < 0.025) this.target = this.progress;
      const change = (this.target - this.progress) * (1 - Math.exp(-dt * 16));
      this.progress = clamp(this.progress + clamp(change, -dt * 2.8, dt * 2.8), 0, 1);
      if (this.progress > 0.96) {
        this.fullSince ??= now;
        if (now - this.fullSince >= 160) {
          this.progress = 1;
          this.mode = 'WAIT';
          return { ...this.state(true), command: 'open' };
        }
      } else this.fullSince = null;
      return this.state(true);
    }
    if (this.mode === 'WAIT') {
      if (!canOpen) this.finish();
      return this.state(true);
    }
    if (open) {
      this.openSince ??= now;
      if (now - this.openSince >= 120) this.armed = true;
    } else this.openSince = null;
    if (canOpen && fist && now - this.poseSince >= 180) {
      this.mode = 'PEEK';
      this.armed = false;
      this.closedGap = clamp(gap, 0.1, 0.7);
      this.progress = this.target = 0;
      return { ...this.state(true), command: 'grip' };
    }
    if (!v) {
      this.notVSince ||= now;
      if (now - this.notVSince >= 220) this.vLatched = false;
    } else {
      this.notVSince = 0;
      if (canHit && !this.vLatched && now >= this.cooldown && now - this.poseSince >= 350) {
        this.vLatched = true;
        this.cooldown = now + 1200;
        return { ...this.state(true), command: 'hit' };
      }
    }
    return this.state(true);
  }
  state(present) {
    return {
      present,
      mode: this.mode,
      progress: this.progress,
      pose: this.pose,
      holding: this.mode === 'PEEK' || this.mode === 'WAIT',
    };
  }
}

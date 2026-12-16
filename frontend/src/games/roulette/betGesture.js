export const ROULETTE_GESTURE = {
  dwellMs: 350,
  chipDwellMs: 2000,
  closeDwellMs: 850,
  settleRadius: 0.013,
  trackingGapMs: 240,
  fistDebounceMs: 65,
  repeatDelayMs: 2000,
  repeatIntervalMs: 300,
};

export function classifyRouletteFist(points, aspect = 4 / 3) {
  if (points?.length !== 21) return null;
  const distance = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
  const palmWidth = distance(points[5], points[17]);
  if (!Number.isFinite(palmWidth) || palmWidth < .025) return null;
  const extended = [5, 9, 13, 17].map((base) =>
    distance(points[base + 3], points[0]) > distance(points[base + 1], points[0]) * 1.07,
  );
  const curled = extended.filter((finger) => !finger).length;
  if (!extended[0] && curled >= 3) return 'closed';
  if (extended[0]) return 'open';
  return 'neutral';
}

export class RouletteBetGesture {
  constructor(settings = {}) {
    this.settings = { ...ROULETTE_GESTURE, ...settings };
    this.reset();
  }

  reset() {
    this.last = this.hit = this.blockedAt = null;
    this.cancelFist();
    this.dwellSince = 0;
    this.dwelled = false;
  }

  cancelFist() {
    this.fist = this.fistCandidate = null;
    this.fistSince = 0;
    this.ready = false;
    this.hold = null;
  }

  invalidate() {
    this.blockedAt = this.last;
    this.hit = null;
    this.cancelFist();
  }

  update({ x, y, now, hit, action, fist }) {
    const s = this.settings;
    if (this.last && now - this.last.now > s.trackingGapMs) this.reset();
    this.last = { x, y, now };
    if (this.blockedAt && Math.hypot(x - this.blockedAt.x, y - this.blockedAt.y) > s.settleRadius) {
      this.blockedAt = null;
    }
    if (hit !== this.hit) {
      this.hit = hit;
      this.dwellSince = now;
      this.dwelled = false;
      this.hold = null;
    }

    const result = {};
    if (!this.blockedAt && hit) {
      const duration = hit.startsWith('chip:') ? s.chipDwellMs : hit === 'close' ? s.closeDwellMs : s.dwellMs;
      const progress = Math.min(1, (now - this.dwellSince) / duration);
      Object.assign(result, { hit, progress });
      if (progress === 1 && !this.dwelled) {
        this.dwelled = true;
        result.dwell = hit;
        return result;
      }
    }

    if (!fist) {
      this.cancelFist();
      return result;
    }
    if (fist !== this.fistCandidate) {
      this.fistCandidate = fist;
      this.fistSince = now;
      if (fist === 'open') this.hold = null;
    }
    if (fist !== 'neutral' && fist !== this.fist && now - this.fistSince >= s.fistDebounceMs) {
      this.fist = fist;
      if (fist === 'open') this.ready = true;
      else if (this.ready) {
        this.ready = false;
        if (action && hit) {
          const captured = { ...action };
          result.command = captured;
          if (!captured.confirm) this.hold = { hit, captured, nextAt: now + s.repeatDelayMs };
        }
      }
    }
    const hold = this.hold;
    if (hold && (!action || hit !== hold.hit || action.revision !== hold.captured.revision ||
        action.confirm)) this.hold = null;
    if (this.hold && fist === 'closed' && now >= hold.nextAt) {
      hold.nextAt = now + s.repeatIntervalMs;
      result.command = hold.captured;
    }
    return result;
  }
}


export function moveRouletteCursor(rect, cursor, previousTip, tip, locked, elapsedMs = 33) {
  const inset = Math.min(16, rect.width / 4, rect.height / 4);
  const width = rect.width - 2 * inset;
  const height = rect.height - 2 * inset;
  const left = rect.left + inset;
  const top = rect.top + inset;
  const clamp = (value, max) => Math.max(0, Math.min(max, value));
  const maxStep = 1300 * Math.min(75, Math.max(1, elapsedMs)) / 1000;
  const delta = (value, span, range) => {
    const distance = Math.abs(value);
    const gain = Math.min(.92, .42 + distance * 12);
    const movement = Math.max(0, distance - .0011) * span / range * gain;
    return Math.sign(value) * Math.min(maxStep, movement);
  };
  const x = cursor && previousTip
    ? cursor.x - left + (locked ? 0 : delta(previousTip.x - tip.x, width, .66))
    : (1 - tip.x - .17) * width / .66;
  const y = cursor && previousTip
    ? cursor.y - top + (locked ? 0 : delta(tip.y - previousTip.y, height, .64))
    : (tip.y - .18) * height / .64;
  // Clamp axes independently and discard outward movement on each frame.
  return { x: left + clamp(x, width), y: top + clamp(y, height) };
}

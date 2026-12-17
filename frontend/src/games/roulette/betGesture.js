export const ROULETTE_GESTURE = {
  dwellMs: 750,
  chipDwellMs: 2000,
  closeDwellMs: 850,
  confirmDwellMs: 850,
  cursorGraceMs: 900,
  hoverGraceMs: 250,
  sampleGapMs: 450,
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
    this.last = this.hit = null;
    this.cancelFist();
    this.dwellSince = 0;
    this.dwelled = false;
    this.hoverMissSince = null;
  }

  cancelFist() {
    this.fist = this.fistCandidate = null;
    this.fistSince = 0;
    this.ready = false;
    this.hold = null;
  }

  invalidate() {
    this.hit = null;
    this.hoverMissSince = null;
    this.cancelFist();
  }

  update({ x, y, now, hit, action, fist, missingSince = null }) {
    const s = this.settings;
    const gap = this.last ? now - this.last.now : 0;
    const sameTarget = Boolean(hit && hit === this.hit);
    const allowedGap = sameTarget && missingSince === null ? s.sampleGapMs : s.trackingGapMs;
    if (gap > allowedGap) {
      if (sameTarget && gap <= s.cursorGraceMs) {
        this.dwellSince += gap;
        this.cancelFist();
      } else this.reset();
    } else if (sameTarget && missingSince !== null) {
      this.dwellSince += Math.max(0, now - missingSince);
    }
    this.last = { x, y, now };

    const durationFor = id => id.startsWith('chip:') ? s.chipDwellMs : (id === 'close' || id === 'add-bet') ? s.closeDwellMs : id === 'confirm' ? s.confirmDwellMs : s.dwellMs;
    if (!hit && this.hit && !this.dwelled) {
      this.hoverMissSince ??= now;
      if (now - this.hoverMissSince < s.hoverGraceMs) {
        return { hit: this.hit, progress: Math.max(0, Math.min(1, (this.hoverMissSince - this.dwellSince) / durationFor(this.hit))) };
      }
    }
    if (this.hoverMissSince !== null) {
      if (sameTarget && now - this.hoverMissSince < s.hoverGraceMs) this.dwellSince += now - this.hoverMissSince;
      else if (sameTarget) this.hit = null;
      this.hoverMissSince = null;
    }
    if (hit !== this.hit) {
      this.hit = hit;
      this.dwellSince = now;
      this.dwelled = false;
      this.hold = null;
    }

    const result = {};
    if (hit) {
      const duration = durationFor(hit);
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
  const maxStep = 1550 * Math.min(75, Math.max(1, elapsedMs)) / 1000;
  const delta = (value, span, range) => {
    const distance = Math.abs(value);
    const gain = Math.min(1.05, .57 + distance * 12);
    const movement = Math.max(0, distance - .0007) * span / range * gain;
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

// Speed-based smoothing: limit jitter at rest and respond faster during an intentional move.
export class RouletteTipFilter {
  reset() {
    this.raw = this.filtered = null;
    this.speed = 0;
  }

  update(tip, elapsedMs) {
    if (!this.filtered) {
      this.raw = this.filtered = tip;
      this.speed = 0;
      return tip;
    }
    const dt = Math.min(120, Math.max(8, elapsedMs)) / 1000;
    const alpha = cutoff => (2 * Math.PI * cutoff * dt) / (1 + 2 * Math.PI * cutoff * dt);
    const speed = Math.hypot(tip.x - this.raw.x, tip.y - this.raw.y) / dt;
    this.speed += (speed - this.speed) * alpha(1.5);
    const weight = alpha(1.25 + Math.min(12, this.speed * 5));
    this.raw = tip;
    this.filtered = {
      x: this.filtered.x + (tip.x - this.filtered.x) * weight,
      y: this.filtered.y + (tip.y - this.filtered.y) * weight,
    };
    return this.filtered;
  }
}

export function findRouletteControl(area, cursor, previousHit) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const control of area.querySelectorAll('[data-dwell]')) {
    if (control.disabled) continue;
    const rect = control.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const id = control.dataset.dwell;
    const chip = id.startsWith('chip:');
    const dx = Math.abs(cursor.x - rect.left - rect.width / 2);
    const dy = Math.abs(cursor.y - rect.top - rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const inside = chip
      ? distance <= Math.min(rect.width, rect.height) / 2 + 7
      : dx <= rect.width / 2 && dy <= rect.height / 2;
    if (inside && distance < nearestDistance) {
      nearest = id;
      nearestDistance = distance;
    }
    if (id === previousHit) {
      const retained = chip
        ? distance <= Math.min(rect.width, rect.height) / 2 + 14
        : dx <= rect.width / 2 + 6 && dy <= rect.height / 2 + 6;
      if (retained) return id;
    }
  }
  return nearest;
}

export function rouletteUnlockSample(points, now, origin) {
  const wrist = points?.[0], joint = points?.[6], tip = points?.[8];
  if (![wrist, joint, tip].every(point => point && Number.isFinite(point.x + point.y))) {
    return { origin: null, unlocked: false };
  }
  const reach = point => Math.hypot(point.x - wrist.x, point.y - wrist.y);
  if (reach(tip) < reach(joint) * 1.035) return { origin: null, unlocked: false };
  const sample = { x: tip.x, y: tip.y, wristY: wrist.y, now };
  if (!origin || now - origin.now > 600 || tip.y < origin.y - .016 || Math.abs(tip.x - origin.x) > .09) {
    return { origin: sample, unlocked: false };
  }
  const down = tip.y - origin.y;
  const wristDown = wrist.y - origin.wristY;
  const sideways = Math.abs(tip.x - origin.x);
  const unlocked = now - origin.now >= 55 && down >= .048 && down > sideways * 1.2
    && (wristDown >= .018 || down - wristDown >= .046);
  return { origin, unlocked };
}

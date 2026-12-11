const TRACKING_GAP_MS = 350;
const AIM_MS = 160;
const PUSH_MS = 60;
const STROKE_TIMEOUT_MS = 1200;
const PULL_DISTANCE = 0.105;
const PUSH_SCALE = 1.17;

function distance(a, b, aspect) {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

export function readSlotHand({ points, aspect = 4 / 3, confidence = 0 }, lever) {
  if (confidence < 0.4 || points?.length !== 21 ||
      !points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) return null;
  const [wrist, , , , thumb, indexBase, indexJoint, , tip, middleBase, , , , , , , , pinkyBase] = points;
  const size = (distance(wrist, middleBase, aspect) + distance(indexBase, pinkyBase, aspect)) / 2;
  if (size < 0.035) return null;

  const indexReach = distance(indexBase, tip, aspect);
  const indexLength = distance(indexBase, indexJoint, aspect) + distance(indexJoint, tip, aspect);
  return {
    x: 1 - (lever ? (tip.x + thumb.x) / 2 : tip.x),
    y: lever ? (tip.y + thumb.y) / 2 : tip.y,
    palmX: (wrist.x + middleBase.x) / 2,
    palmY: (wrist.y + middleBase.y) / 2,
    size,
    pinch: distance(thumb, tip, aspect) / size,
    pointing: indexReach > size * 0.80 && indexReach > indexLength * 0.87,
  };
}

export class SlotGesture {
  constructor() {
    this.reset();
  }

  reset() {
    this.clearAim();
    this.lastSeen = -Infinity;
    this.spent = false;
  }

  clearAim() {
    this.aim = null;
    this.grab = null;
    this.pushSince = null;
  }

  update(sample, { lever, over, near, blocked, now }) {
    if (blocked || !sample) {
      this.clearAim();
      return 'idle';
    }
    if (now - this.lastSeen > TRACKING_GAP_MS) this.clearAim();
    this.lastSeen = now;

    if (this.spent) {
      const released = lever ? sample.pinch > 0.46 : !near;
      if (released) this.spent = false;
      return 'release';
    }

    if (this.grab) {
      const { time, palmX, palmY } = this.grab;
      if (sample.pinch > 0.46 || now - time > STROKE_TIMEOUT_MS ||
          Math.abs(sample.palmX - palmX) > 0.14) {
        this.clearAim();
        return 'idle';
      }
      if (sample.palmY - palmY >= PULL_DISTANCE) return this.fire();
      return 'pull';
    }

    const ready = lever ? sample.pinch > 0.46 : sample.pointing;
    if (!this.aim) {
      if (over && ready) this.startAim(sample, now);
      return 'idle';
    }

    if (lever) {
      if (!near) {
        this.clearAim();
        return 'idle';
      }
      if (sample.pinch <= 0.30 && now - this.aim.time >= AIM_MS) {
        this.grab = { time: now, palmX: sample.palmX, palmY: sample.palmY };
        this.aim = null;
        return 'pull';
      }
      if (ready && !over) this.clearAim();
      return 'aim';
    }

    if (!near || (!sample.pointing && sample.size < this.aim.size * 1.09)) {
      this.clearAim();
      return 'idle';
    }
    if (now - this.aim.time < AIM_MS) {
      if (sample.size > this.aim.size * 1.10) this.startAim(sample, now);
      return 'aim';
    }

    const steady = Math.hypot(sample.palmX - this.aim.palmX, sample.palmY - this.aim.palmY) < 0.12;
    if (steady && sample.size >= this.aim.size * PUSH_SCALE) {
      this.pushSince ??= now;
      if (now - this.pushSince >= PUSH_MS) return this.fire();
    } else {
      this.pushSince = null;
      if (over && sample.pointing) this.aim.size += (sample.size - this.aim.size) * 0.08;
    }
    return 'aim';
  }

  startAim({ size, palmX, palmY }, time) {
    this.aim = { size, palmX, palmY, time };
  }

  fire() {
    this.clearAim();
    this.spent = true;
    return 'fire';
  }
}

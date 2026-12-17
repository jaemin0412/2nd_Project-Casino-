const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
export class HeadLook {
  constructor({ sampleWindow = 1, yawOn = .038, yawOff = .021, pitchOn = .032, pitchOff = .018, responseScale = 1 } = {}) {
    Object.assign(this, { sampleWindow, yawOn, yawOff, pitchOn, pitchOff, responseScale });
    this.reset();
    this.gain = 2.6;
    this.reverse = false;
    this.enabled = true;
  }
  reset() {
    this.neutral = null;
    this.raw = null;
    this.lastRaw = null;
    this.samples = [];
    this.history = [];
    this.value = { yaw: 0, pitch: 0 };
    this.target = { yaw: 0, pitch: 0 };
    this.active = { yaw: false, pitch: false };
    this.lastSeen = -Infinity;
    this.matrixMode = null;
    this.calibrated = false;
    this.jump = null;
  }
  calibrate() {
    const available = !!this.raw;
    this.neutral = null;
    this.samples = [];
    this.history = [];
    this.calibrated = false;
    this.active = { yaw: false, pitch: false };
    this.target = { yaw: 0, pitch: 0 };
    return available;
  }
  frame(face, now, pose) {
    let raw;
    if (pose && Number.isFinite(pose.yaw) && Number.isFinite(pose.pitch)) {
      if (this.matrixMode === false) this.calibrate();
      this.matrixMode = true;
      raw = { x: pose.yaw, y: pose.pitch };
    } else {
      if (this.matrixMode === true || !face?.[263] || !face[152]) return false;
      const a = face[33],
        b = face[263],
        n = face[1],
        chin = face[152],
        w = Math.hypot(a.x - b.x, a.y - b.y),
        midY = (a.y + b.y) / 2,
        h = Math.abs(chin.y - midY);
      if (w < 0.045 || h < 0.05 || Math.abs(a.y - b.y) > w * 0.45) return false;
      this.matrixMode = false;
      raw = { x: (n.x - (a.x + b.x) / 2) / w, y: -(n.y - midY) / h };
    }
    if (Math.abs(raw.x) > 1.3 || Math.abs(raw.y) > 0.9) return false;
    if (
      this.lastRaw &&
      now - this.lastSeen < 450 &&
      (Math.abs(raw.x - this.lastRaw.x) > 0.32 || Math.abs(raw.y - this.lastRaw.y) > 0.25)
    ) {
      if (
        !this.jump ||
        Math.abs(raw.x - this.jump.x) > 0.065 ||
        Math.abs(raw.y - this.jump.y) > 0.065
      ) {
        this.jump = { ...raw };
        return false;
      }
    }
    this.jump = null;
    this.raw = raw;
    this.lastRaw = raw;
    this.lastSeen = now;
    if (!this.calibrated) {
      this.samples.push({ ...raw, time: now });
      this.samples = this.samples.filter((s) => now - s.time <= 1400).slice(-9);
      const xs = this.samples.map((s) => s.x),
        ys = this.samples.map((s) => s.y);
      if (
        this.samples.length >= 4 &&
        now - this.samples[0].time >= 550 &&
        Math.max(...xs) - Math.min(...xs) < 0.065 &&
        Math.max(...ys) - Math.min(...ys) < 0.065
      ) {
        this.neutral = { x: median(xs), y: median(ys) };
        this.calibrated = true;
        this.history = [];
      }
      return true;
    }
    let filtered = raw;
    if (this.sampleWindow > 1) {
      this.history.push(raw);
      if (this.history.length > this.sampleWindow) this.history.shift();
      filtered = {
        x: median(this.history.map(sample => sample.x)),
        y: median(this.history.map(sample => sample.y)),
      };
    }
    const x = filtered.x - this.neutral.x;
    const y = filtered.y - this.neutral.y;
    for (const [axis, value, on, off, gain, limit] of [
      ['yaw', x, this.yawOn, this.yawOff, this.gain, 1.35],
      ['pitch', y, this.pitchOn, this.pitchOff, this.gain * 0.6, 0.32],
    ]) {
      if (!this.active[axis] && Math.abs(value) >= on) this.active[axis] = true;
      if (this.active[axis] && Math.abs(value) <= off) this.active[axis] = false;
      const target = this.active[axis]
        ? Math.sign(value) * Math.max(0, Math.abs(value) - off) * gain
        : 0;
      this.target[axis] = clamp(target * (axis === 'yaw' && this.reverse ? -1 : 1), -limit, limit);
    }
    return true;
  }
  update(delta) {
    const dt = clamp(delta, 0, 0.1);
    for (const axis of ['yaw', 'pitch']) {
      const desired = this.enabled && this.calibrated ? this.target[axis] : 0;
      const error = desired - this.value[axis];
      const response = (6 + Math.min(15, Math.abs(error) * 34)) * this.responseScale;
      this.value[axis] += error * (1 - Math.exp(-dt * response));
      if (Math.abs(this.value[axis]) < 0.00005) this.value[axis] = 0;
    }
    return this.value;
  }
}

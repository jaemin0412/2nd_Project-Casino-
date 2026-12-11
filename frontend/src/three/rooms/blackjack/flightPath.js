import * as T from 'three';

/** Conservative envelope sampled across the complete flight clip, including outstretched limbs. */
export function flightEnvelope(model, mixer, orbit) {
  const box = new T.Box3(),
    all = new T.Box3(),
    duration = model.animations[0]?.duration || 0;
  orbit.position.set(0, 0, 0);
  orbit.rotation.set(0, 0, 0);
  for (let i = 0; i <= 24; i++) {
    mixer?.setTime((duration * i) / 24);
    orbit.updateMatrixWorld(true);
    box.setFromObject(model, true);
    all.union(box);
  }
  mixer?.setTime(0);
  orbit.updateMatrixWorld(true);
  return {
    radius:
      Math.hypot(
        Math.max(Math.abs(all.min.x), Math.abs(all.max.x)),
        Math.max(Math.abs(all.min.z), Math.abs(all.max.z)),
      ) + 0.3,
    below: Math.max(0, -all.min.y) + 0.18,
    above: Math.max(0, all.max.y) + 0.18,
  };
}

export class SafeFlightPath {
  constructor({ group, model, orbit, mixer, size, radius, height, period, centerZ = -0.8 }) {
    this.group = group;
    this.model = model;
    this.orbit = orbit;
    this.size = size;
    this.centerZ = centerZ;
    this.period = period;
    this.angle = 0;
    this.direction = 1;
    this.blocked = false;
    this.envelope = flightEnvelope(model, mixer, orbit);
    this.box = new T.Box3();
    this.point = new T.Vector3();
    this.last = new T.Vector3();
    this.destination = new T.Vector3();
    this.obstacles = [];
    // Visual light beams, signs and magic particles are not physical obstacles.
    this.collectObstacles();
    const e = this.envelope,
      maximum = Math.min(
        radius,
        size.width / 2 - e.radius - 0.35,
        size.depth / 2 - e.radius - 0.35 - Math.abs(centerZ),
      );
    this.radius = 0;
    this.height = T.MathUtils.clamp(height, e.below + 0.4, size.height - e.above - 0.4);
    const heights = [0, 0.5, -0.5, 1, -1, 1.5, -1.5].map((d) =>
      T.MathUtils.clamp(height + d, e.below + 0.4, size.height - e.above - 0.4),
    );
    for (const y of heights) {
      for (let r = maximum; r >= Math.max(3.0, e.radius + 1.4); r -= 0.25) {
        let safe = true;
        for (let i = 0; i < 256; i++) {
          this.at((i / 256) * Math.PI * 2, r, y, this.point);
          if (!this.clear(this.point)) {
            safe = false;
            break;
          }
        }
        if (safe) {
          this.radius = r;
          this.height = y;
          break;
        }
      }
      if (this.radius) break;
    }
    this.safe = !!this.radius;
    if (this.safe) this.at(0, this.radius, this.height, this.last);
    else {
      this.radius = maximum;
      for (let i = 0; i < 256; i++) {
        this.at((i / 256) * Math.PI * 2, maximum, this.height, this.point);
        if (this.clear(this.point)) {
          this.last.copy(this.point);
          this.angle = (i / 256) * Math.PI * 2;
          this.safe = true;
          this.blocked = true;
          break;
        }
      }
    }
    orbit.visible = this.safe;
    if (this.safe) orbit.position.copy(this.last);
  }
  collectObstacles() {
    this.obstacles = [];
    this.rootCount = this.group.children.length;
    for (const object of this.group.children) {
      if (
        object === this.orbit ||
        object.name === 'blackjack-hero-effects' ||
        object.isLight ||
        object.userData.nonSolid
      )
        continue;
      object.traverse((o) => {
        if (o.isMesh && !o.isSprite && !o.userData.nonSolid) {
          const box = new T.Box3().setFromObject(o);
          if (!box.isEmpty()) this.obstacles.push({ object: o, box });
        }
      });
    }
  }
  at(angle, radius, height, out) {
    return out.set(
      Math.cos(angle) * radius,
      height + Math.sin(angle * 2) * 0.1,
      Math.sin(angle) * radius + this.centerZ,
    );
  }
  clear(point) {
    const e = this.envelope,
      s = this.size;
    if (
      point.x - e.radius < -s.width / 2 + 0.2 ||
      point.x + e.radius > s.width / 2 - 0.2 ||
      point.z - e.radius < -s.depth / 2 + 0.2 ||
      point.z + e.radius > s.depth / 2 - 0.2 ||
      point.y - e.below < 0.2 ||
      point.y + e.above > s.height - 0.2
    )
      return false;
    this.box.min.set(point.x - e.radius, point.y - e.below, point.z - e.radius);
    this.box.max.set(point.x + e.radius, point.y + e.above, point.z + e.radius);
    return !this.obstacles.some((o) => this.box.intersectsBox(o.box));
  }
  update(dt) {
    if (!this.safe) return;
    this.group.updateMatrixWorld(true);
    if (this.rootCount !== this.group.children.length) this.collectObstacles();
    for (const obstacle of this.obstacles) obstacle.box.setFromObject(obstacle.object);
    const next = this.angle + ((dt * Math.PI * 2) / this.period) * this.direction;
    this.at(next, this.radius, this.height, this.destination);
    const distance = this.destination.distanceTo(this.last),
      steps = Math.max(1, Math.ceil(distance / 0.1));
    let safe = true;
    for (let i = 1; i <= steps; i++) {
      this.point.lerpVectors(this.last, this.destination, i / steps);
      if (!this.clear(this.point)) {
        safe = false;
        break;
      }
    }
    if (safe) {
      this.angle = next;
      this.at(next, this.radius, this.height, this.last);
      this.orbit.position.copy(this.last);
      this.orbit.rotation.y = -next;
      this.blocked = false;
    } else this.blocked = true;
  }
  status() {
    return {
      safe: this.safe,
      blocked: this.blocked,
      radius: this.radius,
      height: this.height,
      envelope: this.envelope,
      inside: this.clear(this.last),
    };
  }
}

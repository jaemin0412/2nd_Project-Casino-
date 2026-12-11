import * as T from 'three';

// Two-bone analytic IK: fixed shoulder, outward elbow pole, bounded reach.
// Unlike the previous CCD loop, this cannot flip the elbow on successive passes.
export class DealerRig {
  constructor(root, targets) {
    this.targets = targets;
    this.root = root;
    this.rest = new Map();
    this.arms = {};
    this.clock = 0;
    this.greeting = -Infinity;
    this.lastGreeting = -Infinity;
    this.personSince = null;
    this.absentSince = 0;
    this.greeted = false;
    root.traverse((o) => {
      if (o.isBone) this.rest.set(o, o.quaternion.clone());
    });
    const find = (s) => {
      let b;
      root.traverse((o) => {
        if (o.isBone && o.name.endsWith(s)) b = o;
      });
      return b;
    };
    root.updateMatrixWorld(true);
    for (const side of ['Right', 'Left']) {
      const upper = find(side + 'Arm'),
        lower = find(side + 'ForeArm'),
        hand = find(side + 'Hand');
      if (!upper || !lower || !hand) continue;
      this.arms[side] = {
        upper,
        lower,
        hand,
        a: upper
          .getWorldPosition(new T.Vector3())
          .distanceTo(lower.getWorldPosition(new T.Vector3())),
        b: lower
          .getWorldPosition(new T.Vector3())
          .distanceTo(hand.getWorldPosition(new T.Vector3())),
        palm: hand.getWorldQuaternion(new T.Quaternion()),
      };
    }
    for (const [side, arm] of Object.entries(this.arms)) {
      arm.contactBones = [
        find(side + 'HandIndex3') || find(side + 'HandMiddle3') || arm.hand,
        find(side + 'HandThumb3') || find(side + 'HandPinky3') || arm.hand,
      ];
      const point = this.contact(side);
      arm.contactLocal = point
        .sub(arm.hand.getWorldPosition(new T.Vector3()))
        .applyQuaternion(arm.palm.clone().invert());
    }
    this.spine = find('Spine1');
    this.chest = find('Spine2');
    this.neck = find('Neck');
    this.head = find('Head');
  }
  presence(present) {
    this.personPresent = present;
    if (present) {
      this.absentSince = 0;
      this.personSince ??= this.clock;
    } else {
      this.personSince = null;
      this.absentSince ||= this.clock;
      if (this.clock - this.absentSince > 5) this.greeted = false;
    }
  }
  orient(joint, child, target, limit, alpha) {
    const origin = joint.getWorldPosition(new T.Vector3()),
      from = child.getWorldPosition(new T.Vector3()).sub(origin),
      to = target.clone().sub(origin);
    if (from.lengthSq() < 1e-9 || to.lengthSq() < 1e-9) return;
    const q = new T.Quaternion()
      .setFromUnitVectors(from.normalize(), to.normalize())
      .multiply(joint.getWorldQuaternion(new T.Quaternion()));
    q.premultiply(joint.parent.getWorldQuaternion(new T.Quaternion()).invert());
    const rest = this.rest.get(joint),
      relative = rest.clone().invert().multiply(q),
      angle = relative.angleTo(new T.Quaternion());
    if (angle > limit) q.copy(rest).multiply(new T.Quaternion().slerp(relative, limit / angle));
    joint.quaternion.slerp(q, alpha);
    joint.updateMatrixWorld(true);
  }
  contact(side) {
    const arm = this.arms[side];
    if (!arm) return null;
    const points = arm.contactBones || [arm.hand];
    const p = new T.Vector3();
    for (const b of points) p.add(b.getWorldPosition(new T.Vector3()));
    return p.multiplyScalar(1 / points.length);
  }
  solve(side, target, alpha) {
    const arm = this.arms[side];
    if (!arm) return;
    const { upper, lower, hand, a, b } = arm,
      origin = upper.getWorldPosition(new T.Vector3());
    const wristTarget = target.clone().sub(arm.contactLocal.clone().applyQuaternion(arm.palm));
    const dir = wristTarget.sub(origin);
    const distance = T.MathUtils.clamp(dir.length(), Math.abs(a - b) + 0.045, (a + b) * 0.94);
    dir.normalize();
    const end = origin.clone().addScaledVector(dir, distance),
      sign = side === 'Right' ? -1 : 1;
    const pole = new T.Vector3(sign * 0.9, -0.45, 0.05);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const along = (a * a - b * b + distance * distance) / (2 * distance),
      height = Math.sqrt(Math.max(0, a * a - along * along));
    const elbow = origin.clone().addScaledVector(dir, along).addScaledVector(pole, height);
    this.orient(upper, lower, elbow, 1.35, alpha);
    this.orient(lower, hand, end, 1.75, alpha);
    const palm = hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(arm.palm);
    hand.quaternion.slerp(palm, alpha * 0.65);
    hand.updateMatrixWorld(true);
  }
  pose(bone, x, y, z, alpha) {
    if (!bone) return;
    const q = this.rest
      .get(bone)
      .clone()
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(x, y, z)));
    bone.quaternion.slerp(q, alpha);
  }
  update(phase, elapsed, delta) {
    this.clock += delta;
    if (this.personPresent === false && this.absentSince && this.clock - this.absentSince > 5)
      this.greeted = false;
    const idle = ['BETTING', 'WAITING', 'RESULT'].includes(phase),
      alpha = 1 - Math.exp(-delta * 9);
    if (
      idle &&
      !this.greeted &&
      this.personSince !== null &&
      this.clock - this.personSince > 0.8 &&
      this.clock - this.lastGreeting > 20
    ) {
      this.greeting = this.clock;
      this.lastGreeting = this.clock;
      this.greeted = true;
    }
    const greet = idle
      ? Math.max(0, Math.sin(Math.min(1, (this.clock - this.greeting) / 1.65) * Math.PI))
      : 0;
    const breathing = Math.sin(this.clock * 1.5) * 0.008,
      look = idle ? Math.sin(this.clock * 0.23) * 0.07 : Math.sin(elapsed * 1.6) * 0.035,
      lean = idle ? 0 : 0.055;
    this.pose(this.spine, breathing + greet * 0.07 + lean, look * 0.1, 0, alpha);
    this.pose(
      this.chest,
      greet * 0.05 + lean * 0.6,
      look * 0.15,
      Math.sin(this.clock * 0.35) * 0.006,
      alpha,
    );
    this.pose(this.neck, greet * 0.11, look * 0.25, 0, alpha);
    this.pose(this.head, greet * 0.14 + (idle ? 0 : 0.07), look, 0, alpha);
    this.root.updateMatrixWorld(true);
    const targets = this.targets(phase, elapsed);
    for (const side of ['Right', 'Left']) this.solve(side, targets[side], alpha);
  }
}

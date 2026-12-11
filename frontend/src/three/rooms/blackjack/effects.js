import * as T from 'three';

export function spellCircle(radius = 1, color = 0xffb44f) {
  const group = new T.Group(),
    material = new T.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
  for (const r of [radius, radius * 0.91, radius * 0.7]) {
    const points = Array.from(
      { length: 129 },
      (_, i) =>
        new T.Vector3(
          Math.cos((i / 128) * Math.PI * 2) * r,
          Math.sin((i / 128) * Math.PI * 2) * r,
          0,
        ),
    );
    group.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(points), material));
  }
  const points = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2,
      r = radius * 0.8;
    for (const [u, v] of [
      [-0.018, 0],
      [0, 0.07],
      [0.018, 0],
      [0.018, 0],
      [-0.018, 0],
      [0, -0.05],
    ])
      points.push(
        new T.Vector3(
          Math.cos(a) * (r + v) - Math.sin(a) * u,
          Math.sin(a) * (r + v) + Math.cos(a) * u,
          0,
        ),
      );
  }
  group.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(points), material));
  for (const offset of [0, Math.PI]) {
    const p = Array.from({ length: 4 }, (_, i) => {
      const a = (i / 3) * Math.PI * 2 + offset;
      return new T.Vector3(Math.cos(a) * radius * 0.66, Math.sin(a) * radius * 0.66, 0);
    });
    group.add(new T.Line(new T.BufferGeometry().setFromPoints(p), material));
  }
  return group;
}

export function createBlackjackEffects(parent) {
  const root = new T.Group();
  root.name = 'blackjack-hero-effects';
  parent.add(root);
  const halo = spellCircle(2.05);
  halo.position.set(0, 9, -1.25);
  root.add(halo);
  const ceiling = spellCircle(3.6, 0xd6ac66);
  ceiling.position.set(0, 12.3, -0.8);
  ceiling.rotation.x = Math.PI / 2;
  root.add(ceiling);
  const palms = [-1, 1].map((sign) => {
    const ring = spellCircle(0.52);
    ring.position.set(sign * 0.95, 8.75, -0.1);
    root.add(ring);
    return ring;
  });
  const flames = [-1, 1].map(() => {
    const flame = new T.Mesh(
      new T.ConeGeometry(0.095, 0.65, 12),
      new T.MeshBasicMaterial({
        color: 0x8fe8ff,
        transparent: true,
        opacity: 0.83,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    root.add(flame);
    return flame;
  });
  const trailPositions = new Float32Array(42 * 3),
    trail = new T.Line(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({
        color: 0x5abbe9,
        transparent: true,
        opacity: 0.34,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
  trail.geometry.setAttribute('position', new T.BufferAttribute(trailPositions, 3));
  trail.frustumCulled = false;
  root.add(trail);
  const boltPositions = new Float32Array(3 * 2 * 3 * 32),
    bolt = new T.LineSegments(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({
        color: 0xb4e7ff,
        transparent: true,
        opacity: 0.9,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
  bolt.geometry.setAttribute('position', new T.BufferAttribute(boltPositions, 3));
  bolt.frustumCulled = false;
  root.add(bolt);
  const core = new T.InstancedMesh(
    new T.CylinderGeometry(0.018, 0.018, 1, 5),
    new T.MeshBasicMaterial({ color: 0xd6f5ff, toneMapped: false }),
    96,
  );
  core.frustumCulled = false;
  root.add(core);
  const segmentMatrix = new T.Matrix4(),
    segmentA = new T.Vector3(),
    segmentB = new T.Vector3(),
    segmentDirection = new T.Vector3(),
    segmentScale = new T.Vector3(),
    segmentRotation = new T.Quaternion();
  const flash = new T.PointLight(0x8fcaff, 0, 9);
  flash.position.set(8.0, 3.5, -2.6);
  flash.castShadow = false;
  root.add(flash);
  const charge = spellCircle(1.15, 0x72bfff);
  charge.rotation.x = -Math.PI / 2;
  charge.position.set(8.4, 0.13, -2.8);
  root.add(charge);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#d8e5cfb0');
  g.addColorStop(0.45, '#b0c8a548');
  g.addColorStop(1, '#a8c59800');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const smokeMap = new T.CanvasTexture(c);
  const steam = Array.from({ length: 6 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map: smokeMap, transparent: true, opacity: 0, depthWrite: false }),
    );
    root.add(sprite);
    return sprite;
  });
  const forward = new T.Vector3(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0);
  let trailReady = false;
  const start = new T.Vector3(8.9, 11.7, -3.2),
    hammer = new T.Vector3(7.6, 1.56, -3.5),
    ground = new T.Vector3(7.0, 0.15, -3.2);
  function lightning(time) {
    const cycle = time % 7.5,
      on = cycle > 1.1 && cycle < 1.67;
    bolt.visible = on;
    core.visible = on;
    const pulse = on ? Math.pow(Math.max(0, Math.sin((cycle - 1.1) * 47)), 2) : 0;
    flash.intensity = on ? 12 + pulse * 45 : 0;
    charge.rotation.z = time * 0.25;
    if (!on) return;
    bolt.material.opacity = 0.4 + 0.6 * pulse;
    for (let branch = 0; branch < 3; branch++)
      for (let i = 0; i < 32; i++)
        for (let end = 0; end < 2; end++) {
          const t = (i + end) / 32,
            a = branch === 0 ? start : hammer,
            b = branch === 0 ? hammer : ground,
            spread = Math.sin(t * Math.PI) * (branch === 0 ? 0.36 : 0.24),
            n = Math.sin((i + end) * 19.7 + Math.floor(time * 18) * 3.1 + branch * 7);
          const k = (branch * 32 * 2 + i * 2 + end) * 3;
          boltPositions[k] = T.MathUtils.lerp(a.x, b.x, t) + n * spread;
          boltPositions[k + 1] = T.MathUtils.lerp(a.y, b.y, t);
          boltPositions[k + 2] =
            T.MathUtils.lerp(a.z, b.z, t) + Math.cos((i + end) * 13.1 + time * 24) * spread;
        }
    bolt.geometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < 96; i++) {
      segmentA.fromArray(boltPositions, i * 6);
      segmentB.fromArray(boltPositions, i * 6 + 3);
      segmentDirection.subVectors(segmentB, segmentA);
      segmentScale.set(1, segmentDirection.length(), 1);
      segmentRotation.setFromUnitVectors(up, segmentDirection.normalize());
      segmentA.add(segmentB).multiplyScalar(0.5);
      segmentMatrix.compose(segmentA, segmentRotation, segmentScale);
      core.setMatrixAt(i, segmentMatrix);
    }
    core.instanceMatrix.needsUpdate = true;
  }
  return {
    root,
    update(time, dt, flight, footPositions) {
      halo.rotation.z = time * 0.12;
      ceiling.rotation.z = -time * 0.055;
      palms.forEach((ring, i) => {
        ring.rotation.z = (i ? 1 : -1) * time * 0.6;
        ring.position.y = 8.75 + Math.sin(time * 0.9) * 0.13;
      });
      if (flight) {
        forward.set(-Math.sin(flight.angle), 0, Math.cos(flight.angle)).negate();
        q.setFromUnitVectors(up, forward);
        flames.forEach((flame, i) => {
          flame.visible = !!footPositions?.[i];
          if (!footPositions?.[i]) return;
          flame.position.copy(footPositions[i]).addScaledVector(forward, 0.23);
          flame.quaternion.copy(q);
          flame.scale.y = 0.75 + Math.sin(time * 25 + i) * 0.2;
        });
        if (!trailReady) {
          for (let i = 0; i < 42; i++) {
            trailPositions[i * 3] = flight.position.x;
            trailPositions[i * 3 + 1] = flight.position.y;
            trailPositions[i * 3 + 2] = flight.position.z;
          }
          trailReady = true;
        }
        trailPositions.copyWithin(3, 0, trailPositions.length - 3);
        trailPositions[0] = flight.position.x;
        trailPositions[1] = flight.position.y;
        trailPositions[2] = flight.position.z;
        trail.geometry.attributes.position.needsUpdate = true;
      }
      lightning(time);
      steam.forEach((s, i) => {
        const p = (time * 0.6 + i / 6) % 1,
          puff = Math.max(0, Math.sin(time * 2.5));
        s.position.set(
          -8.0 + (i % 2 ? 1 : -1) * (0.12 + p * 0.17),
          3.38 + p * 0.58,
          -2.15 + p * 0.32,
        );
        s.scale.setScalar(0.1 + p * 0.46);
        s.material.opacity = (1 - p) * 0.3 * puff;
      });
    },
    dispose() {
      smokeMap.dispose();
    },
  };
}

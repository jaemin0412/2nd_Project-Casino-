import * as THREE from 'three';

export function buildVipLoungeStage(group) {
  const stageGroup = new THREE.Group();
  stageGroup.name = 'vip-stage-effects';

  // 무대 주변 금빛 부유 파티클 (70개)
  const particleCount = 70;
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = -19.5 + Math.random() * 4.2;
    positions[i * 3 + 1] = 0.7 + Math.random() * 4.0;
    positions[i * 3 + 2] = -4.5 + Math.random() * 6.0;
    speeds[i] = 0.16 + Math.random() * 0.25;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xfde047,
    size: 0.08,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  particles.frustumCulled = false;

  let lastTime = performance.now() * 0.001;
  particles.onBeforeRender = () => {
    const now = performance.now() * 0.001;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;

    const posAttr = particleGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = posAttr.getY(i) + speeds[i] * dt;
      if (y > 4.8) y = 0.7;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  };

  stageGroup.add(particles);
  group.add(stageGroup);
}
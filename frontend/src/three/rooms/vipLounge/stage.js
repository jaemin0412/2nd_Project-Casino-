import * as THREE from 'three';

export function buildVipLoungeStage(group) {
  const stageGroup = new THREE.Group();
  stageGroup.name = 'vip-stage-effects';

  // 확장된 좌측 공연장 무대 중심 (-17.8, 1.9, -1.5)
  const stageCenter = new THREE.Vector3(-17.8, 1.9, -1.5);

  const targetLeft = new THREE.Object3D();
  targetLeft.position.copy(stageCenter);
  const targetRight = new THREE.Object3D();
  targetRight.position.copy(stageCenter);
  stageGroup.add(targetLeft, targetRight);

  const spotLeft = new THREE.SpotLight(0xffd27d, 55, 18, Math.PI / 5.5, 0.65, 1.5);
  spotLeft.position.set(-14.5, 6.4, -4.0);
  spotLeft.target = targetLeft;

  const spotRight = new THREE.SpotLight(0xff9eb5, 45, 18, Math.PI / 5.5, 0.65, 1.5);
  spotRight.position.set(-14.5, 6.4, 1.0);
  spotRight.target = targetRight;

  stageGroup.add(spotLeft, spotRight);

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

    targetLeft.position.set(
      stageCenter.x + Math.sin(now * 0.7) * 0.6,
      stageCenter.y,
      stageCenter.z + Math.cos(now * 0.6) * 1.1
    );
    targetRight.position.set(
      stageCenter.x + Math.cos(now * 0.65) * 0.6,
      stageCenter.y,
      stageCenter.z - Math.sin(now * 0.55) * 1.1
    );

    spotLeft.intensity = 52 + Math.sin(now * 1.4) * 9;
    spotRight.intensity = 42 + Math.cos(now * 1.2) * 8;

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
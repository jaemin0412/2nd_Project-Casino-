import * as THREE from 'three';

export function buildVipLoungeStage(group) {
  const stageGroup = new THREE.Group();
  stageGroup.name = 'vip-stage-effects';

  // 무대 중심 및 가수 위치 기준
  const stageCenter = new THREE.Vector3(-11.5, 1.8, -1.5);

  // 1. 스포트라이트 2기 (골드 & 로즈 핑크) + 타겟
  const targetLeft = new THREE.Object3D();
  targetLeft.position.copy(stageCenter);
  const targetRight = new THREE.Object3D();
  targetRight.position.copy(stageCenter);
  stageGroup.add(targetLeft, targetRight);

  const spotLeft = new THREE.SpotLight(0xffd27d, 45, 16, Math.PI / 6, 0.65, 1.5);
  spotLeft.position.set(-9.2, 6.2, -3.6);
  spotLeft.target = targetLeft;

  const spotRight = new THREE.SpotLight(0xff9eb5, 38, 16, Math.PI / 6, 0.65, 1.5);
  spotRight.position.set(-9.2, 6.2, 0.6);
  spotRight.target = targetRight;

  stageGroup.add(spotLeft, spotRight);

  // 2. 볼류메트릭 빛줄기 (반투명 콘)
  const createLightBeam = (color, originPos) => {
    const beamGeo = new THREE.ConeGeometry(1.9, 6.2, 24, 1, true);
    // 콘의 꼭짓점이 원점(0,0,0)에 오도록 이동
    beamGeo.translate(0, -3.1, 0);
    beamGeo.rotateX(-Math.PI / 2);

    const beamMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(originPos);
    beam.lookAt(stageCenter);
    return beam;
  };

  const beamLeft = createLightBeam(0xffd27d, spotLeft.position);
  const beamRight = createLightBeam(0xff9eb5, spotRight.position);
  stageGroup.add(beamLeft, beamRight);

  // 3. 무대 주변 부유하는 금빛 파티클 (60개)
  const particleCount = 60;
  const positions = new Float32Array(particleCount * 3);
  const speeds = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = -13.2 + Math.random() * 4.2;     // X: 무대 주변
    positions[i * 3 + 1] = 0.6 + Math.random() * 3.8;   // Y: 바닥~상단
    positions[i * 3 + 2] = -4.2 + Math.random() * 5.4;  // Z: 무대 폭
    speeds[i] = 0.15 + Math.random() * 0.25;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xfde047,
    size: 0.07,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  particles.frustumCulled = false;

  // 4. 프레임마다 자동 업데이트 (CasinoScene.vue 수정 불필요)
  let lastTime = performance.now() * 0.001;
  particles.onBeforeRender = () => {
    const now = performance.now() * 0.001;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;

    // 스포트라이트 부드러운 좌우 스윙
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

    beamLeft.lookAt(targetLeft.position);
    beamRight.lookAt(targetRight.position);

    // 조명 밝기 은은한 호흡 효과
    spotLeft.intensity = 42 + Math.sin(now * 1.4) * 8;
    spotRight.intensity = 35 + Math.cos(now * 1.2) * 7;

    // 파티클 상승 및 리셋
    const posAttr = particleGeo.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = posAttr.getY(i) + speeds[i] * dt;
      if (y > 4.6) y = 0.6;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  };

  stageGroup.add(particles);
  group.add(stageGroup);
}
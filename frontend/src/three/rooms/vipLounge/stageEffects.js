import * as THREE from 'three';

const STAGE_AUDIO_POS = new THREE.Vector3(-11.0, 1.5, -3.5);

/**
 * Web Audio API 기반 은은한 VIP 라운지 재즈 피아노 공간 음향
 * (무대에 가까워질수록 선명하게 들림)
 */
function createLoungeJazzAudio() {
  let ctx = null;
  let masterGain = null;
  let chordTimer = null;
  let chordIdx = 0;
  let disposed = false;

  const chords = [
    [146.83, 220.0, 261.63, 329.63, 392.0],
    [196.0, 246.94, 329.63, 392.0, 440.0],
    [130.81, 196.0, 246.94, 293.66, 329.63],
    [110.0, 174.61, 207.65, 261.63, 329.63],
  ];

  const playChord = () => {
    if (disposed || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const notes = chords[chordIdx % chords.length];
    chordIdx++;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);

      const start = now + i * 0.055;
      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(i === 0 ? 0.18 : 0.08, start + 0.12);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, start + 3.4);

      osc.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(start);
      osc.stop(start + 3.5);
    });
  };

  const unlockAndStart = () => {
    if (disposed) return;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.05;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!chordTimer) {
      playChord();
      chordTimer = setInterval(playChord, 3200);
    }
  };

  window.addEventListener('pointerdown', unlockAndStart);
  window.addEventListener('keydown', unlockAndStart);
  unlockAndStart();

  return {
    updateVolumeByDistance(dist) {
      if (!masterGain || !ctx) return;
      const t = THREE.MathUtils.clamp(1 - (dist - 5) / 17, 0, 1);
      const targetVol = 0.03 + t * t * 0.21;
      masterGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.15);
    },
    dispose() {
      disposed = true;
      clearInterval(chordTimer);
      window.removeEventListener('pointerdown', unlockAndStart);
      window.removeEventListener('keydown', unlockAndStart);
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}

/**
 * VIP 라운지 무대 공간 음향 런타임 (스포트라이트/빛줄기 제거)
 */
/**
 * 벽난로 3개 불티 파티클 + 일렁이는 화로 조명 생성
 */
function createFireplaceEffects(group) {
  const fxGroup = new THREE.Group();
  fxGroup.name = 'vip-fireplace-effects';

  const zList = [5.0, 7.5, 10.0];
  const lights = [];
  const countPerFire = 22;
  const totalCount = zList.length * countPerFire;
  const positions = new Float32Array(totalCount * 3);
  const speeds = new Float32Array(totalCount);
  const origins = [];

  zList.forEach((fz, fIdx) => {
    // 화로 내부 일렁이는 포인트 라이트
    const fireLight = new THREE.PointLight(0xff6b2b, 14, 7.5);
    fireLight.position.set(-14.55, 0.72, fz);
    fxGroup.add(fireLight);
    lights.push({ light: fireLight, phase: fIdx * 2.1 });

    // 불티 파티클 초기 위치
    for (let i = 0; i < countPerFire; i++) {
      const idx = fIdx * countPerFire + i;
      origins.push({ x: -14.85, z: fz });
      positions[idx * 3] = -14.85 + (Math.random() - 0.5) * 0.45;
      positions[idx * 3 + 1] = 0.25 + Math.random() * 1.1;
      positions[idx * 3 + 2] = fz + (Math.random() - 0.5) * 0.65;
      speeds[idx] = 0.45 + Math.random() * 0.65;
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xff8c3a,
    size: 0.085,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const embers = new THREE.Points(geo, mat);
  fxGroup.add(embers);
  group.add(fxGroup);

  return {
    update(dt, elapsed) {
      lights.forEach(({ light, phase }) => {
        light.intensity =
          12 + Math.sin(elapsed * 7.5 + phase) * 2.8 + Math.cos(elapsed * 13.0 + phase) * 1.4;
      });

      const pos = geo.attributes.position;
      for (let i = 0; i < totalCount; i++) {
        let y = pos.getY(i) + speeds[i] * dt;
        if (y > 1.45) {
          y = 0.22;
          pos.setX(i, origins[i].x + (Math.random() - 0.5) * 0.42);
          pos.setZ(i, origins[i].z + (Math.random() - 0.5) * 0.62);
        } else {
          pos.setX(i, pos.getX(i) + Math.sin(elapsed * 4 + i) * 0.002);
        }
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      group.remove(fxGroup);
    },
  };
}

/**
 * 공연장 무대 주변 골드 더스트 파티클
 */
function createStageDustEffects(group) {
  const count = 48;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = -11.4 + (Math.random() - 0.5) * 4.4;
    positions[i * 3 + 1] = 0.9 + Math.random() * 3.6;
    positions[i * 3 + 2] = -2.2 + (Math.random() - 0.5) * 7.5;
    speeds[i] = 0.14 + Math.random() * 0.2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xfde68a,
    size: 0.065,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const dust = new THREE.Points(geo, mat);
  dust.name = 'vip-stage-gold-dust';
  group.add(dust);

  return {
    update(dt, elapsed) {
      const pos = geo.attributes.position;
      for (let i = 0; i < count; i++) {
        let y = pos.getY(i) + speeds[i] * dt;
        if (y > 4.6) y = 0.9;
        pos.setY(i, y);
        pos.setZ(i, pos.getZ(i) + Math.sin(elapsed * 1.2 + i) * 0.0018);
      }
      pos.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      group.remove(dust);
    },
  };
}

/**
 * VIP 라운지 런타임 (재즈 공간 음향 + 벽난로 불꽃 + 무대 골드 더스트)
 */
export function createVipStageRuntime({ group, camera }) {
  const audio = createLoungeJazzAudio();
  const fireplaceFx = group ? createFireplaceEffects(group) : null;
  const stageDustFx = group ? createStageDustEffects(group) : null;
  let elapsed = 0;

  return {
    update(delta = 0.016) {
      elapsed += delta;
      if (camera) {
        const dist = camera.position.distanceTo(STAGE_AUDIO_POS);
        audio.updateVolumeByDistance(dist);
      }
      fireplaceFx?.update(delta, elapsed);
      stageDustFx?.update(delta, elapsed);
    },
    dispose() {
      audio.dispose();
      fireplaceFx?.dispose();
      stageDustFx?.dispose();
    },
  };
}
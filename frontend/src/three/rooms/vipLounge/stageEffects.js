import { audioOutput } from "../../../settings/audioMixer.js";
import * as THREE from 'three';

const STAGE_AUDIO_POS = new THREE.Vector3(-16.8, 1.5, -1.5);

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
      masterGain.connect(audioOutput(ctx, 'music'));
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
      const t = THREE.MathUtils.clamp(1 - (dist - 5) / 18, 0, 1);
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
 * 확장된 벽난로 3기(x: -21.2, z: 5.5, 8.5, 11.5) 불티 파티클 + 일렁이는 화로 조명
 */
function createFireplaceEffects(group) {
  const fxGroup = new THREE.Group();
  fxGroup.name = 'vip-fireplace-effects';

  const zList = [5.5, 8.5, 11.5];
  const lights = [];
  const countPerFire = 24;
  const totalCount = zList.length * countPerFire;
  const positions = new Float32Array(totalCount * 3);
  const speeds = new Float32Array(totalCount);
  const origins = [];

  zList.forEach((fz, fIdx) => {
    const fireLight = new THREE.PointLight(0xff6b2b, 18, 10.5);
    fireLight.position.set(-19.8, 0.95, fz);
    fxGroup.add(fireLight);
    lights.push({ light: fireLight, phase: fIdx * 2.1 });

    for (let i = 0; i < countPerFire; i++) {
      const idx = fIdx * countPerFire + i;
      origins.push({ x: -20.5, z: fz });
      positions[idx * 3] = -20.5 + (Math.random() - 0.5) * 0.5;
      positions[idx * 3 + 1] = 0.3 + Math.random() * 1.2;
      positions[idx * 3 + 2] = fz + (Math.random() - 0.5) * 0.7;
      speeds[idx] = 0.45 + Math.random() * 0.65;
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xff8c3a,
    size: 0.09,
    transparent: true,
    opacity: 0.9,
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
          16 + Math.sin(elapsed * 7.5 + phase) * 3.2 + Math.cos(elapsed * 13.0 + phase) * 1.6;
      });

      const pos = geo.attributes.position;
      for (let i = 0; i < totalCount; i++) {
        let y = pos.getY(i) + speeds[i] * dt;
        if (y > 1.65) {
          y = 0.25;
          pos.setX(i, origins[i].x + (Math.random() - 0.5) * 0.45);
          pos.setZ(i, origins[i].z + (Math.random() - 0.5) * 0.65);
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
 * 확장된 좌측 공연장 무대(x: -17.8, z: -1.5) 주변 골드 더스트 파티클
 */
function createStageDustEffects(group) {
  const count = 56;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = -17.8 + (Math.random() - 0.5) * 4.4;
    positions[i * 3 + 1] = 0.9 + Math.random() * 3.8;
    positions[i * 3 + 2] = -1.5 + (Math.random() - 0.5) * 7.5;
    speeds[i] = 0.14 + Math.random() * 0.2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xfde68a,
    size: 0.07,
    transparent: true,
    opacity: 0.75,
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
        if (y > 4.8) y = 0.9;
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
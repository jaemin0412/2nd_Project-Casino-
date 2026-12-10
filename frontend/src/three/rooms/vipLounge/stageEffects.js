import * as THREE from 'three';

const STAGE_AUDIO_POS = new THREE.Vector3(-11.0, 1.5, -3.5);

/**
 * 스포트라이트 + 반투명 빛줄기(볼류메트릭 콘) 생성
 */
function createStageSpot(group, { from, to, color, intensity, coneOpacity = 0.075 }) {
  const target = new THREE.Object3D();
  target.position.set(...to);
  group.add(target);

  const light = new THREE.SpotLight(color, intensity, 18, Math.PI / 5.5, 0.65, 1.3);
  light.position.set(...from);
  light.target = target;
  group.add(light);

  // 빛줄기 시각 효과 (반투명 원뿔)
  const startVec = new THREE.Vector3(...from);
  const endVec = new THREE.Vector3(...to);
  const dist = startVec.distanceTo(endVec);

  const coneGeo = new THREE.ConeGeometry(1.75, dist, 28, 1, true);
  coneGeo.translate(0, -dist / 2, 0);
  coneGeo.rotateX(-Math.PI / 2);

  const coneMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: coneOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.copy(startVec);
  cone.lookAt(endVec);
  group.add(cone);

  return { light, target, cone, baseTo: endVec.clone(), baseIntensity: intensity };
}

/**
 * Web Audio API 기반 은은한 VIP 라운지 재즈 피아노 공간 음향
 * (별도 MP3 없이 즉시 동작하며, 무대에 가까워질수록 선명하게 들림)
 */
function createLoungeJazzAudio() {
  let ctx = null;
  let masterGain = null;
  let chordTimer = null;
  let chordIdx = 0;
  let disposed = false;

  // 재즈 라운지 코드 진행 (Dm9 → G13 → Cmaj9 → A7alt)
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
      // 무대 5m 이내 최대 볼륨(0.24), 22m 이상에서는 은은한 배경음(0.03)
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
 * VIP 라운지 무대 스포트라이트 + 공간 음향 런타임
 */
export function createVipStageRuntime({ group, camera }) {
  // 1. 무대 위 가수 스포트라이트 (따뜻한 앰버 골드)
  const singerSpot = createStageSpot(group, {
    from: [-8.2, 6.2, -1.5],
    to: [-11.5, 1.5, -1.5],
    color: 0xffd28a,
    intensity: 110,
    coneOpacity: 0.085,
  });

  // 2. 피아니스트 스포트라이트 (은은한 로열 블루/바이올렛)
  const pianistSpot = createStageSpot(group, {
    from: [-7.5, 6.0, -7.2],
    to: [-10.4, 1.1, -7.2],
    color: 0x93c5fd,
    intensity: 85,
    coneOpacity: 0.065,
  });

  const audio = createLoungeJazzAudio();
  let elapsed = 0;

  return {
    update(delta) {
      elapsed += delta;

      // 가수 스포트라이트: 미세하게 좌우로 흔들리며 호흡
      const swayZ = Math.sin(elapsed * 0.9) * 0.35;
      singerSpot.target.position.set(
        singerSpot.baseTo.x,
        singerSpot.baseTo.y,
        singerSpot.baseTo.z + swayZ
      );
      singerSpot.cone.lookAt(singerSpot.target.position);
      singerSpot.light.intensity = singerSpot.baseIntensity + Math.sin(elapsed * 2.2) * 12;

      // 피아니스트 스포트라이트: 잔잔한 맥동
      pianistSpot.light.intensity = pianistSpot.baseIntensity + Math.cos(elapsed * 1.6) * 8;

      // 플레이어와 무대 거리 기반 볼륨 조절
      if (camera) {
        const dist = camera.position.distanceTo(STAGE_AUDIO_POS);
        audio.updateVolumeByDistance(dist);
      }
    },
    dispose() {
      audio.dispose();
    },
  };
}
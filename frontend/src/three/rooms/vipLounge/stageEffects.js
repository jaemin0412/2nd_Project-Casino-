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
export function createVipStageRuntime({ camera }) {
  const audio = createLoungeJazzAudio();

  return {
    update() {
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
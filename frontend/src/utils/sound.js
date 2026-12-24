import { audioOutput } from '../settings/audioMixer.js';

let audioCtx = null;
let muted = false;

function getCtx() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
  if (muted) return;
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(audioOutput(ctx));
    osc.start(start);
    osc.stop(start + duration);
  } catch {
    // 브라우저 오디오 정책으로 차단된 경우 무시
  }
}

export const sound = {
  isMuted: () => muted,
  toggleMute() {
    muted = !muted;
    return muted;
  },
  chipClick() {
    playTone(1400, 0.05, 'triangle', 0.12);
    playTone(2100, 0.04, 'sine', 0.08, 0.02);
  },
  dealOrSpin() {
    for (let i = 0; i < 4; i++) {
      playTone(320 + i * 90, 0.06, 'square', 0.05, i * 0.07);
    }
  },
  slotStop(index) {
    playTone(150 + 30 * index, 0.09, 'triangle', 0.20);
    playTone(430 + 65 * index, 0.036, 'square', 0.06);
  },
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playTone(freq, 0.22, 'triangle', 0.14, i * 0.09);
    });
  },
  lose() {
    playTone(260, 0.18, 'sawtooth', 0.07, 0);
    playTone(190, 0.26, 'sawtooth', 0.07, 0.12);
  },
};
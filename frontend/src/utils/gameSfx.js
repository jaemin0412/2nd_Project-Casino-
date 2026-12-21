import { roomMusicVolume } from '../composables/useRoomMusic.js';

const BASE = import.meta.env.BASE_URL || '/';
const VOICE_BASE = 'models/voice';
const cache = new Map();
const lastPlayedAt = new Map();

function getMasterGain() {
  const v = typeof roomMusicVolume?.value === 'number' ? roomMusicVolume.value / 100 : 0.7;
  return Math.max(0, Math.min(1, v));
}

function playAudio(fileName, { volume = 1, cooldownMs = 60, rate = 1 } = {}) {
  const master = getMasterGain();
  if (master <= 0.001) return;

  const now = performance.now();
  const prev = lastPlayedAt.get(fileName) ?? 0;
  if (now - prev < cooldownMs) return;
  lastPlayedAt.set(fileName, now);

  const url = `${BASE}${VOICE_BASE}/${fileName}`;
  let baseAudio = cache.get(url);
  if (!baseAudio) {
    baseAudio = new Audio(url);
    baseAudio.preload = 'auto';
    cache.set(url, baseAudio);
  }

  const inst = baseAudio.cloneNode();
  inst.volume = Math.max(0, Math.min(1, master * volume));
  inst.playbackRate = rate;
  void inst.play().catch(() => {});
}

export const gameSfx = {
  deal(count = 1) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        playAudio('card_deal.mp3', {
          volume: 0.85,
          cooldownMs: 30,
          rate: 0.96 + Math.random() * 0.08,
        });
      }, i * 85);
    }
  },
  potCollect() {
    playAudio('chip_stack.mp3', { volume: 0.95, cooldownMs: 200 });
  },
  action(type) {
    const key = String(type || '').toUpperCase();

    if (key === 'CHECK') {
      playAudio('check.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'CALL') {
      playAudio('chip_bet.mp3', { volume: 0.8 });
      playAudio('call.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'RAISE' || key === 'BET') {
      playAudio('chip_bet.mp3', { volume: 0.9 });
      playAudio('raise.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'FOLD') {
      playAudio('fold_slide.mp3', { volume: 0.8 });
      playAudio('fold.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'DIE') {
      playAudio('fold_slide.mp3', { volume: 0.8 });
      playAudio('die.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'ALL_IN' || key === 'ALLIN') {
      playAudio('chip_bet.mp3', { volume: 0.95 });
      playAudio('allin.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'HALF') {
      playAudio('chip_bet.mp3', { volume: 0.9 });
      playAudio('half.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'DOUBLE' || key === 'DDADANG') {
      playAudio('chip_bet.mp3', { volume: 0.95 });
      playAudio('double.mp3', { volume: 1, cooldownMs: 250 });
    } else if (key === 'TRIPLE') {
      playAudio('chip_bet.mp3', { volume: 0.95 });
      playAudio('triple.mp3', { volume: 1, cooldownMs: 250 });
    }
  },
};
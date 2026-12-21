import { roomMusicVolume } from '../composables/useRoomMusic.js';

const BASE = import.meta.env.BASE_URL || '/';
const VOICE_BASE = 'models/voice';
const cache = new Map();
const lastPlayedAt = new Map();
const failedUrls = new Set();

function getMasterGain() {
  const raw = roomMusicVolume?.value;
  if (typeof raw !== 'number' || Number.isNaN(raw)) return 0.7;
  const normalized = raw > 1 ? raw / 100 : raw;
  return Math.max(0, Math.min(1, normalized));
}

function playSynthFallback(kind, volume = 0.25) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'fold' || kind === 'die') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(130, ctx.currentTime + 0.16);
    } else if (kind === 'half') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(680, ctx.currentTime + 0.12);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
    }

    gain.gain.setValueAtTime(Math.max(0.03, volume * 0.22), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // 무시
  }
}

function buildUrl(fileName) {
  const cleanBase = BASE.endsWith('/') ? BASE : `${BASE}/`;
  return `${cleanBase}${VOICE_BASE}/${fileName}`;
}

function tryPlayCandidates(candidates, { volume = 1, cooldownMs = 60, rate = 1, synthKind = 'click' } = {}) {
  const master = getMasterGain();
  if (master <= 0.001) return;

  const cacheKey = candidates.join('|');
  const now = performance.now();
  const prev = lastPlayedAt.get(cacheKey) ?? 0;
  if (now - prev < cooldownMs) return;
  lastPlayedAt.set(cacheKey, now);

  const playFromIndex = (idx) => {
    if (idx >= candidates.length) {
      playSynthFallback(synthKind, master * volume);
      return;
    }

    const fileName = candidates[idx];
    const url = buildUrl(fileName);
    if (failedUrls.has(url)) {
      playFromIndex(idx + 1);
      return;
    }

    let baseAudio = cache.get(url);
    if (!baseAudio) {
      baseAudio = new Audio(url);
      baseAudio.preload = 'auto';
      cache.set(url, baseAudio);
    }

    const inst = baseAudio.cloneNode();
    inst.volume = Math.max(0, Math.min(1, master * volume));
    inst.playbackRate = rate;

    let handled = false;
    const onFail = () => {
      if (handled) return;
      handled = true;
      failedUrls.add(url);
      playFromIndex(idx + 1);
    };

    inst.addEventListener('error', onFail, { once: true });
    void inst.play().catch(() => {
      onFail();
    });
  };

  playFromIndex(0);
}

function normalizeAction(type) {
  const raw = String(type || '').trim().toUpperCase().replace(/[\s-]/g, '_');
  if (raw === 'DDADANG' || raw === 'DDA_DANG' || raw === 'DOUBLE') return 'DOUBLE';
  if (raw === 'ALLIN' || raw === 'ALL_IN') return 'ALL_IN';
  return raw;
}

export const gameSfx = {
  deal(count = 1) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        tryPlayCandidates(['card_deal.mp3'], {
          volume: 0.85,
          cooldownMs: 30,
          rate: 0.96 + Math.random() * 0.08,
          synthKind: 'deal',
        });
      }, i * 85);
    }
  },

  potCollect() {
    tryPlayCandidates(['chip_stack.mp3', 'chip_bet.mp3'], {
      volume: 0.95,
      cooldownMs: 200,
      synthKind: 'half',
    });
  },

  action(type) {
    const key = normalizeAction(type);

    switch (key) {
      case 'CHECK':
        tryPlayCandidates(['check.mp3'], { volume: 1, cooldownMs: 250, synthKind: 'click' });
        break;
      case 'CALL':
        tryPlayCandidates(['chip_bet.mp3'], { volume: 0.8, cooldownMs: 120, synthKind: 'deal' });
        tryPlayCandidates(['call.mp3'], { volume: 1, cooldownMs: 250, synthKind: 'click' });
        break;
      case 'RAISE':
      case 'BET':
        tryPlayCandidates(['chip_bet.mp3'], { volume: 0.9, cooldownMs: 120, synthKind: 'deal' });
        tryPlayCandidates(['raise.mp3'], { volume: 1, cooldownMs: 250, synthKind: 'half' });
        break;
      case 'HALF':
        tryPlayCandidates(['half.mp3'], {
          volume: 1,
          cooldownMs: 80,
          synthKind: 'half',
        });
        setTimeout(() => {
          tryPlayCandidates(['chip_bet.mp3'], {
            volume: 0.75,
            cooldownMs: 80,
            synthKind: 'deal',
          });
        }, 120);
        break;
      case 'DOUBLE':
        tryPlayCandidates(['chip_bet.mp3'], { volume: 0.95, cooldownMs: 120, synthKind: 'deal' });
        tryPlayCandidates(['double.mp3', 'raise.mp3'], {
          volume: 1,
          cooldownMs: 250,
          synthKind: 'half',
        });
        break;
      case 'TRIPLE':
        tryPlayCandidates(['chip_bet.mp3'], { volume: 0.95, cooldownMs: 120, synthKind: 'deal' });
        tryPlayCandidates(['triple.mp3', 'raise.mp3'], { volume: 1, cooldownMs: 250, synthKind: 'half' });
        break;
      case 'DIE':
        tryPlayCandidates(['die.mp3', 'fold.mp3'], {
          volume: 1,
          cooldownMs: 250,
          synthKind: 'die',
        });
        break;
      case 'FOLD':
        tryPlayCandidates(['fold.mp3', 'die.mp3'], {
          volume: 1,
          cooldownMs: 250,
          synthKind: 'fold',
        });
        break;
      case 'ALL_IN':
        tryPlayCandidates(['chip_bet.mp3'], { volume: 0.95, cooldownMs: 120, synthKind: 'deal' });
        tryPlayCandidates(['allin.mp3', 'raise.mp3'], { volume: 1, cooldownMs: 250, synthKind: 'half' });
        break;
      default:
        break;
    }
  },
};
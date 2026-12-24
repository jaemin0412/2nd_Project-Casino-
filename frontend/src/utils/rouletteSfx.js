import { sound } from './sound.js';
import { setMediaVolume } from '../settings/audioMixer.js';

function createClip(file, volume) {
  const url = new URL(import.meta.env.BASE_URL + 'audio/sfx/roulette/' + file, document.baseURI);
  const clip = new Audio(url.href);
  clip.preload = 'auto';
  setMediaVolume(clip, volume);
  return clip;
}

function replay(clip) {
  if (sound.isMuted()) return;
  clip.currentTime = 0;
  void clip.play().catch(() => {});
}

let chip;

export function playRouletteChip() {
  if (sound.isMuted()) return;
  chip ??= createClip('chip-place.wav', 0.55);
  chip.playbackRate = 0.95 + Math.random() * 0.12;
  replay(chip);
}

export function createRouletteBallSfx() {
  const roll = createClip('ball-roll.wav', 0.38);
  const rattle = createClip('ball-rattle.wav', 0.48);
  const pocket = createClip('ball-pocket.wav', 0.62);
  roll.loop = true;

  return {
    startRoll() {
      roll.playbackRate = 1;
      replay(roll);
    },
    slowRoll() {
      roll.playbackRate = 0.7;
    },
    rattle() {
      roll.pause();
      replay(rattle);
    },
    land() {
      roll.pause();
      rattle.pause();
      replay(pocket);
    },
    stop() {
      roll.pause();
      rattle.pause();
      pocket.pause();
    },
  };
}

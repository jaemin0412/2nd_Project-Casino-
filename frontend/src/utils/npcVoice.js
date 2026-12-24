import { setMediaVolume } from '../settings/audioMixer.js';

const voiceFiles = {
  'entrance-room': 'doorman-welcome.mp3',
  'roulette-room': 'roulette-guide.mp3',
  'baccarat-room': 'baccarat-guide.mp3',
  'blackjack-room': 'blackjack-guide.mp3',
  'slot-room': 'slot-guide.mp3',
  'poker-room': 'dice-guide.mp3',
  'roulette-dealer-start': 'dealer-start.mp3',
  'roulette-bet-success': 'dealer-bet-success.mp3',
  'roulette-bet-failed': 'dealer-bet-failed.mp3',
};

let currentVoice = null;
let waitingForInput = null;

export function stopNpcVoice() {
  waitingForInput?.abort();
  waitingForInput = null;
  currentVoice?.pause();
  currentVoice = null;
}

export function playNpcVoice(roomId, { retryOnInput = false } = {}) {
  if (!Object.hasOwn(voiceFiles, roomId)) return false;

  const file = voiceFiles[roomId];
  const url = new URL(import.meta.env.BASE_URL + 'audio/npc/' + file, document.baseURI).href;
  if (currentVoice?.src === url && !currentVoice.paused) return true;

  stopNpcVoice();
  const voice = new Audio(url);
  setMediaVolume(voice, 0.8);
  currentVoice = voice;
  voice.play().catch((error) => {
    if (currentVoice !== voice) return;
    currentVoice = null;

    if (retryOnInput && error.name === 'NotAllowedError') {
      waitingForInput = new AbortController();
      const options = { signal: waitingForInput.signal, capture: true };
      const retry = () => playNpcVoice(roomId);
      window.addEventListener('pointerdown', retry, options);
      window.addEventListener('keydown', retry, options);
      return;
    }

    console.warn('NPC 안내 음성 재생 실패', error);
  });
  return true;
}

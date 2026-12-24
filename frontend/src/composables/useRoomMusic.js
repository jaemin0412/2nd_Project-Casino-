import { computed, onMounted, onUnmounted } from 'vue';
import { preferences, setPreferences } from '../settings/preferences.js';
import { setMediaVolume } from '../settings/audioMixer.js';

export const roomMusicVolume = computed({
  get: () => preferences.value.music,
  set: music => setPreferences({ music }),
});

const tracks = {
  'entrance-room': 'entrance.mp3',
  'lobby-room': 'lobby.mp3',
  'vip-lounge-room': 'vip-lounge.mp3',
  'vip-pool-room': 'vip-pool.mp3',
};

const VIP_POOL_ROOM = 'vip-pool-room';
const POOL_ENTRANCE_GAIN = .70;
const POOL_TRACK_GAIN = .85;
const STAGE_Z = -18.6;
const ENTRANCE_DISTANCE = 15.2 - STAGE_Z;
const STAGE_FRONT_DISTANCE = 5.5;

export function vipPoolDistanceGain(x, z) {
  const distance = Math.hypot(x, z - STAGE_Z);
  const approach = Math.min(1, Math.max(0,
    (ENTRANCE_DISTANCE - distance) / (ENTRANCE_DISTANCE - STAGE_FRONT_DISTANCE),
  ));
  const smoothApproach = approach * approach * (3 - 2 * approach);
  return POOL_ENTRANCE_GAIN + (1 - POOL_ENTRANCE_GAIN) * smoothApproach;
}

export function useRoomMusic() {
  const audio = new Audio();
  audio.loop = true;
  let mix = 1;
  let fadeFrame = 0;
  let ducks = 0;
  let roomGain = 1;
  let currentRoomId = null;
  const applyVolume = () => { setMediaVolume(audio, mix * roomGain, 'music'); };

  function updateListenerPosition(position, deltaSeconds) {
    if (currentRoomId !== VIP_POOL_ROOM) return;
    const target = POOL_TRACK_GAIN * vipPoolDistanceGain(position.x, position.z);
    const difference = target - roomGain;
    if (Math.abs(difference) < .0005) return;
    roomGain += difference * (1 - Math.exp(-deltaSeconds * 4));
    applyVolume();
  }
  applyVolume();

  function duckMusic() {
    ducks++;
    cancelAnimationFrame(fadeFrame);
    mix = .12;
    applyVolume();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--ducks > 0) return;
      const start = performance.now();
      function fade(now) {
        const progress = Math.min(1, (now - start) / 850);
        mix = .12 + .88 * progress;
        applyVolume();
        if (progress < 1) fadeFrame = requestAnimationFrame(fade);
      }
      fadeFrame = requestAnimationFrame(fade);
    };
  }
  audio.preload = 'none';

  let currentTrack = null;

  function tryPlay() {
    if (!currentTrack || !audio.paused) return;

    audio.play().catch((error) => {
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
        console.warn('방 배경음악 재생 실패', error);
      }
    });
  }

  function setRoomMusic(roomId) {
    const nextTrack = tracks[roomId] ?? null;
    if (currentTrack === nextTrack) return;

    audio.pause();
    currentTrack = nextTrack;
    currentRoomId = roomId;
    roomGain = roomId === VIP_POOL_ROOM ? POOL_TRACK_GAIN * POOL_ENTRANCE_GAIN : 1;
    applyVolume();

    if (!nextTrack) {
      audio.removeAttribute('src');
      audio.load();
      return;
    }

    audio.src = import.meta.env.BASE_URL + 'audio/bgm/' + nextTrack;
    tryPlay();
  }

  onMounted(() => {
    window.addEventListener('pointerdown', tryPlay);
    window.addEventListener('keydown', tryPlay);
  });

  onUnmounted(() => {
    window.removeEventListener('pointerdown', tryPlay);
    window.removeEventListener('keydown', tryPlay);
    cancelAnimationFrame(fadeFrame);
    setRoomMusic(null);
  });

  return { setRoomMusic, duckMusic, updateListenerPosition };
}
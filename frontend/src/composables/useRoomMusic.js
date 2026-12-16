import { onMounted, onUnmounted, ref, watch } from 'vue';

export const roomMusicVolume = ref(25);

const tracks = {
  'entrance-room': 'entrance.mp3',
  'lobby-room': 'lobby.mp3',
  'vip-lounge-room': 'vip-lounge.mp3',
};

export function useRoomMusic() {
  const audio = new Audio();
  audio.loop = true;
    watch(roomMusicVolume, (percent) => {
    audio.volume = percent / 100;
  }, { immediate: true });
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
    setRoomMusic(null);
  });

  return setRoomMusic;
}
import { audioOutput } from "../../settings/audioMixer.js";
import api from '../../api';

// "Vending machine" by Emma7073, CC0 1.0.
// https://freesound.org/people/Emma7073/sounds/250194/
const DROP_URL = import.meta.env.BASE_URL + 'audio/sfx/vending-drop.mp3';

function playCanDrop(audio, buffer, duckMusic) {
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audioOutput(audio));
  return new Promise((resolve, reject) => {
    const restoreMusic = duckMusic();
    source.onended = () => {
      restoreMusic();
      resolve();
    };
    try {
      source.start();
    } catch (error) {
      restoreMusic();
      reject(error);
    }
  });
}

export function createVendingPurchase({ onPurchase, onError, duckMusic }) {
  let pending = false;
  let recording;

  function loadRecording(audio) {
    recording ??= fetch(DROP_URL)
      .then(response => {
        if (!response.ok) throw new Error('Vending recording unavailable');
        return response.arrayBuffer();
      })
      .then(bytes => audio.decodeAudioData(bytes))
      .catch(() => {
        recording = undefined;
        return null;
      });
    return recording;
  }

  return async () => {
    if (pending) return;
    pending = true;
    let audio;
    let audioReady;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        audio = new Audio();
        audioReady = Promise.all([
          audio.resume().catch(() => {}),
          loadRecording(audio),
        ]);
      }
    } catch {
      // Browser audio is optional for vending purchases.
    }

    try {
      const { data } = await api.post('/chips/vending');
      onPurchase(data.data.balanceAfter);
      const [, buffer] = (await audioReady) || [];
      if (buffer && audio?.state === 'running') {
        await playCanDrop(audio, buffer, duckMusic).catch(() => {});
      }
    } catch (error) {
      onError(error.response?.data?.message || '자판기를 이용할 수 없습니다. 잠시 후 다시 시도하세요.');
    } finally {
      void audio?.close().catch(() => {});
      pending = false;
    }
  };
}


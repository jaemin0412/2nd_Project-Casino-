import { onUnmounted, ref, watch } from 'vue';
import { sound } from '../../../utils/sound.js';

const SLOT_ICONS = {
  SEVEN: '7️⃣',
  DIAMOND: '💎',
  BAR: '🅱️',
  BELL: '🔔',
  CHERRY: '🍒',
  LEMON: '🍋',
};

export function useSlotStage(props) {
  const displayReels = ref(['SEVEN', 'DIAMOND', 'SEVEN']);
  const stoppedCount = ref(3);
  let stopTimer;
  let complete;

  function cancelPresentation() {
    clearTimeout(stopTimer);
    stoppedCount.value = displayReels.value.length;
    complete?.();
    complete = undefined;
  }

  watch(() => props.gameCode === 'SLOT' && props.playing, (playing) => {
    cancelPresentation();
    if (playing) stoppedCount.value = 0;
  });

  function presentResult(reels) {
    if (!Array.isArray(reels) || reels.length !== displayReels.value.length) return;

    return new Promise((resolve) => {
      complete = resolve;
      let index = 0;
      function stopNext() {
        displayReels.value[index] = reels[index];
        sound.slotStop(index);
        stoppedCount.value = ++index;
        if (index === reels.length) {
          stopTimer = setTimeout(cancelPresentation, 200);
        } else {
          stopTimer = setTimeout(stopNext, 280);
        }
      }
      stopTimer = setTimeout(stopNext, 150);
    });
  }

  onUnmounted(cancelPresentation);
  return { SLOT_ICONS, displayReels, stoppedCount, presentResult };
}

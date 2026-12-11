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

export function useSlotStage(props, multiline) {
  const initialReels = () => multiline.value
    ? [
        ['SEVEN', 'DIAMOND', 'BELL'], ['BAR', 'CHERRY', 'LEMON'], ['LEMON', 'SEVEN', 'DIAMOND'],
        ['BELL', 'DIAMOND', 'BAR'], ['CHERRY', 'BELL', 'SEVEN'],
      ]
    : ['SEVEN', 'DIAMOND', 'SEVEN'];
  const displayReels = ref(initialReels());
  const stoppedCount = ref(displayReels.value.length);
  const bonusProgress = ref(null);
  let stopTimer;
  let complete;

  function cancelPresentation() {
    clearTimeout(stopTimer);
    stoppedCount.value = displayReels.value.length;
    bonusProgress.value = null;
    complete?.();
    complete = undefined;
  }

  watch(() => props.gameCode === 'SLOT' && props.playing, (playing) => {
    cancelPresentation();
    if (playing) stoppedCount.value = 0;
  });

  watch(multiline, () => {
    displayReels.value = initialReels();
    cancelPresentation();
  });

  function presentResult(result) {
    let reels = result?.reels;
    if (multiline.value) {
      const grid = result?.grid;
      if (!Array.isArray(grid) || grid.length !== 3 ||
        !grid.every((row) => Array.isArray(row) && row.length === displayReels.value.length)) return;
      reels = grid[0].map((_, column) => grid.map((row) => row[column]));
    }
    if (!Array.isArray(reels) || reels.length !== displayReels.value.length) return;

    const bonusReels = result.variant === 'FREE_SPINS' && Array.isArray(result.freeSpins)
      ? result.freeSpins.map((spin) => spin.reels).filter((strip) => Array.isArray(strip) && strip.length === reels.length)
      : [];
    const spins = [reels, ...bonusReels];

    return new Promise((resolve) => {
      complete = resolve;
      let spinIndex = 0;
      let index = 0;
      function startBonusSpin() {
        spinIndex++;
        index = 0;
        bonusProgress.value = { current: spinIndex, total: bonusReels.length };
        stoppedCount.value = 0;
        sound.dealOrSpin();
        stopTimer = setTimeout(stopNext, 750);
      }

      function stopNext() {
        displayReels.value[index] = spins[spinIndex][index];
        sound.slotStop(index);
        stoppedCount.value = ++index;
        if (index === reels.length) {
          stopTimer = spinIndex + 1 < spins.length
            ? setTimeout(startBonusSpin, 450)
            : setTimeout(cancelPresentation, 200);
        } else {
          stopTimer = setTimeout(stopNext, multiline.value ? 200 : 280);
        }
      }
      stopTimer = setTimeout(stopNext, 150);
    });
  }

  onUnmounted(cancelPresentation);
  return { SLOT_ICONS, displayReels, stoppedCount, bonusProgress, presentResult };
}

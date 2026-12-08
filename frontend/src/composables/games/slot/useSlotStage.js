import { computed, ref, watch, onUnmounted } from 'vue';
export function useSlotStage(props) {
const SLOT_ICONS = {
  SEVEN: '7️⃣',
  DIAMOND: '💎',
  BAR: '🅱️',
  BELL: '🔔',
  CHERRY: '🍒',
  LEMON: '🍋',
};

const SLOT_KEYS = Object.keys(SLOT_ICONS);

const displayReels = ref(['SEVEN', 'DIAMOND', 'SEVEN']);

let slotTimer = null;

watch(
  () => props.playing,
  (isPlaying) => {
    if (slotTimer) {
      clearInterval(slotTimer);
      slotTimer = null;
    }
    if (isPlaying && props.gameCode === 'SLOT') {
      slotTimer = setInterval(() => {
        displayReels.value = [
          SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
          SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
          SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
        ];
      }, 75);
    } else if (props.lastResult?.parsed?.reels) {
      displayReels.value = props.lastResult.parsed.reels;
    }
  }
);

watch(
  () => props.lastResult,
  (res) => {
    if (props.gameCode === 'SLOT' && res?.parsed?.reels) {
      displayReels.value = res.parsed.reels;
    }
  }
);

onUnmounted(() => {
  if (slotTimer) clearInterval(slotTimer);
});
return { SLOT_ICONS, displayReels };
}

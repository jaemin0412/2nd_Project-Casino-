import {ref,computed,watch,onMounted,onBeforeUnmount} from 'vue';
import {sound} from '../../utils/sound';
import {CHIP_DENOMS,formatChipText,getPlacedChipStyle} from '../../games/common/chips.js';
import {useRouletteBetting} from '../games/roulette/useRouletteBetting.js';
import {useBaccaratRoadmap} from '../games/baccarat/useBaccaratRoadmap.js';
export function useTableBetting(props,emit) {
const betAmount = ref(500);

const activeChip = ref(500);

const selectedOption = ref('SPIN');

const isMuted = ref(sound.isMuted());

const showResultPopup = ref(false);

let popupTimer = null;

watch(
  () => props.gameCode,
  (code) => {
    if (code === 'BACCARAT') selectedOption.value = 'PLAYER';
    else if (code === 'ROULETTE') selectedOption.value = 'RED';
    else selectedOption.value = 'SPIN';
    showResultPopup.value = false;
  },
  { immediate: true }
);

watch(
  () => props.lastResult,
  (res) => {
    if (!res) return;
    showResultPopup.value = true;
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => {
      showResultPopup.value = false;
    }, 2600);
  }
);

const popupPayout = computed(() => {
  const r = props.lastResult;
  if (!r) return 0;
  if (typeof r.payout === 'number') return r.payout;
  if (typeof r.winAmount === 'number') return r.winAmount;
  if (typeof r.parsed?.payout === 'number') return r.parsed.payout;
  const match = `${r.headline || ''} ${r.detail || ''}`.match(/\+?\s*([\d,]+)/);
  return match ? Number(match[1].replace(/,/g, '')) : betAmount.value * 2;
});

function selectOption(opt) {
  if (props.playing) return;
  sound.chipClick();
  selectedOption.value = opt;
}

function selectChip(amt) {
  if (props.playing) return;
  sound.chipClick();
  activeChip.value = amt;
  betAmount.value = amt;
}

function adjustBet(delta) {
  if (props.playing) return;
  sound.chipClick();
  betAmount.value = Math.max(100, Math.min(100000, Number(betAmount.value) + delta));
}

function resetBet() {
  if (props.playing) return;
  sound.chipClick();
  betAmount.value = activeChip.value;
}

function toggleMute() {
  isMuted.value = sound.toggleMute();
}

function submitPlay() {
  if (props.playing) return;
  sound.dealOrSpin();
  emit('play', {
    betOption: selectedOption.value,
    betAmount: Number(betAmount.value),
  });
}

function onKeyDown(e) {
  if (props.gameCode === 'ROULETTE' || e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') {
    e.preventDefault();
    submitPlay();
  } else if (e.code === 'ArrowUp' || e.code === 'Equal') {
    e.preventDefault();
    adjustBet(500);
  } else if (e.code === 'ArrowDown' || e.code === 'Minus') {
    e.preventDefault();
    adjustBet(-500);
  } else if (e.code === 'KeyR') {
    resetBet();
  } else if (e.code === 'Escape') {
    emit('stand-up');
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown));

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
  clearTimeout(popupTimer);
});
const {RED_NUMBERS,ROULETTE_GRID_NUMBERS,DOZEN_BETS,OUTSIDE_BETS,winningRouletteNumber,placeRouletteChip}=useRouletteBetting({props,betAmount,activeChip,selectedOption,sound});
const {baccaratRoadmap}=useBaccaratRoadmap(props);
return {betAmount,activeChip,selectedOption,isMuted,showResultPopup,CHIP_DENOMS,RED_NUMBERS,ROULETTE_GRID_NUMBERS,DOZEN_BETS,OUTSIDE_BETS,popupPayout,winningRouletteNumber,baccaratRoadmap,formatChipText,getPlacedChipStyle,selectOption,placeRouletteChip,selectChip,adjustBet,resetBet,toggleMute,submitPlay,onKeyDown};
}
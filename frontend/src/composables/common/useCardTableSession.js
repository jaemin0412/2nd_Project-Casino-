import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { sound } from '../../utils/sound';
import { CHIP_DENOMS } from '../../games/common/chips.js';
import { useBlackjackGame } from '../games/blackjack/useBlackjackGame.js';
import { usePokerGame } from '../games/poker/usePokerGame.js';
export function useCardTableSession(props,emit) {


const betAmount = ref(500);

const phase = ref('BETTING');

const settling = ref(false);

const resultBanner = ref(null);

async function settleRound(delta, title, sub, tone, memo) {
  phase.value = 'RESULT';
  resultBanner.value = { title, sub, tone };
  if (tone === 'win') sound.win();
  else if (tone === 'lose') sound.lose();
  else sound.chipClick();

  if (delta !== 0) {
    settling.value = true;
    emit('settle', {
      delta,
      memo,
      done: () => {
        settling.value = false;
      },
    });
  }
}
const context={props,betAmount,phase,resultBanner,settleRound,sound};
const {bjPlayerHand,bjDealerHand,bjRevealDealer,bjDoubled,bjPlayerScore,bjDealerDisplayScore,startBlackjack,bjHit,bjStand,bjDoubleDown}=useBlackjackGame(context);
const {pkPlayerHand,pkDealerHand,pkCommunity,pkRevealDealer,pkPot,pkPlayerEval,pkDealerEval,startPoker,pkCallShowdown,pkFold}=usePokerGame(context);
const phaseLabel = computed(() => {
  if (phase.value === 'BETTING') return '베팅 단계';
  if (phase.value === 'PLAYING') return 'HIT / STAND / DOUBLE 선택';
  if (phase.value === 'FLOP') return '플랍 공개 · CALL 또는 FOLD 선택';
  return '라운드 종료';
});

function selectChip(amt) {
  sound.chipClick();
  betAmount.value = amt;
}

function adjustBet(delta) {
  sound.chipClick();
  betAmount.value = Math.max(100, Math.min(100000, Number(betAmount.value) + delta));
}

function startRound() {
  if (settling.value || props.chipBalance < betAmount.value) return;
  if (props.gameCode === 'BLACKJACK') startBlackjack();
  else startPoker();
}

function handleExit() {
  emit('close');
}

function onKeyDown(e) {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape') {
    e.preventDefault();
    handleExit();
  } else if (e.code === 'Space' && (phase.value === 'BETTING' || phase.value === 'RESULT')) {
    e.preventDefault();
    startRound();
  }
}

watch(
  () => props.gameCode,
  () => {
    phase.value = 'BETTING';
    resultBanner.value = null;
    bjPlayerHand.value = [];
    bjDealerHand.value = [];
    pkPlayerHand.value = [];
    pkDealerHand.value = [];
    pkCommunity.value = [];
    pkPot.value = 0;
  }
);

onMounted(() => window.addEventListener('keydown', onKeyDown));

onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown));
return { CHIP_DENOMS, betAmount, phase, settling, resultBanner, settleRound, phaseLabel, selectChip, adjustBet, startRound, handleExit, onKeyDown, bjPlayerHand, bjDealerHand, bjRevealDealer, bjDoubled, bjPlayerScore, bjDealerDisplayScore, startBlackjack, bjHit, bjStand, bjDoubleDown, pkPlayerHand, pkDealerHand, pkCommunity, pkRevealDealer, pkPot, pkPlayerEval, pkDealerEval, startPoker, pkCallShowdown, pkFold };
}
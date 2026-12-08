import { ref, computed } from 'vue';
import { createShuffledDeck } from '../../../games/common/deck.js';
import { compareTuples, evaluateBestHand } from '../../../games/poker/rules.js';
export function usePokerGame({props,betAmount,phase,resultBanner,settleRound,sound}) {
let deck=[];
const pkPlayerHand = ref([]);

const pkDealerHand = ref([]);

const pkCommunity = ref([]);

const pkRevealDealer = ref(false);

const pkPot = ref(0);

const pkPlayerEval = computed(() =>
  pkPlayerHand.value.length && pkCommunity.value.length >= 3
    ? evaluateBestHand([...pkPlayerHand.value, ...pkCommunity.value])
    : null
);

const pkDealerEval = computed(() =>
  pkDealerHand.value.length && pkCommunity.value.length >= 5
    ? evaluateBestHand([...pkDealerHand.value, ...pkCommunity.value])
    : null
);

function startPoker() {
  deck = createShuffledDeck();
  pkPlayerHand.value = [deck.pop(), deck.pop()];
  pkDealerHand.value = [deck.pop(), deck.pop()];
  pkCommunity.value = [deck.pop(), deck.pop(), deck.pop()]; // 플랍 3장
  pkRevealDealer.value = false;
  pkPot.value = betAmount.value * 2;
  resultBanner.value = null;
  phase.value = 'FLOP';
  sound.dealOrSpin();
}

function pkCallShowdown() {
  if (phase.value !== 'FLOP') return;
  if (props.chipBalance < betAmount.value * 2) return;

  sound.dealOrSpin();
  pkCommunity.value.push(deck.pop(), deck.pop()); // 턴 & 리버
  pkRevealDealer.value = true;
  const totalWager = betAmount.value * 2;
  pkPot.value = totalWager * 2;

  const pBest = evaluateBestHand([...pkPlayerHand.value, ...pkCommunity.value]);
  const dBest = evaluateBestHand([...pkDealerHand.value, ...pkCommunity.value]);
  const cmp = compareTuples(pBest.tuple, dBest.tuple);

  if (cmp > 0) {
    settleRound(
      totalWager,
      `WIN! ${pBest.name} 승리`,
      `딜러(${dBest.name}) 격파 · +${totalWager.toLocaleString()} CHIPS 순이익`,
      'win',
      `POKER WIN (${pBest.name})`
    );
  } else if (cmp < 0) {
    settleRound(
      -totalWager,
      `LOSE — 딜러 ${dBest.name}`,
      `내 족보: ${pBest.name} · -${totalWager.toLocaleString()} CHIPS`,
      'lose',
      `POKER LOSE (${dBest.name})`
    );
  } else {
    settleRound(
      0,
      `SPLIT POT (${pBest.name})`,
      '동일 족보 무승부 — 베팅 금액 유지',
      'push',
      'POKER SPLIT'
    );
  }
}

function pkFold() {
  if (phase.value !== 'FLOP') return;
  pkRevealDealer.value = true;
  settleRound(
    -betAmount.value,
    'FOLD (기권)',
    `ANTE -${betAmount.value.toLocaleString()} CHIPS`,
    'lose',
    'POKER FOLD'
  );
}
return { pkPlayerHand, pkDealerHand, pkCommunity, pkRevealDealer, pkPot, pkPlayerEval, pkDealerEval, startPoker, pkCallShowdown, pkFold };
}
import { ref, computed } from 'vue';
import { createShuffledDeck } from '../../../games/common/deck.js';
import { calcBjScore } from '../../../games/blackjack/rules.js';
export function useBlackjackGame({props,betAmount,phase,resultBanner,settleRound,sound}) {
let deck=[];
const bjPlayerHand = ref([]);

const bjDealerHand = ref([]);

const bjRevealDealer = ref(false);

const bjDoubled = ref(false);

const bjPlayerScore = computed(() => (bjPlayerHand.value.length ? calcBjScore(bjPlayerHand.value) : 0));

const bjDealerDisplayScore = computed(() => {
  if (!bjDealerHand.value.length) return '-';
  if (!bjRevealDealer.value) return `${calcBjScore([bjDealerHand.value[0]])} + ?`;
  return calcBjScore(bjDealerHand.value);
});

function startBlackjack() {
  deck = createShuffledDeck();
  bjPlayerHand.value = [deck.pop(), deck.pop()];
  bjDealerHand.value = [deck.pop(), deck.pop()];
  bjRevealDealer.value = false;
  bjDoubled.value = false;
  resultBanner.value = null;
  phase.value = 'PLAYING';
  sound.dealOrSpin();

  const pScore = calcBjScore(bjPlayerHand.value);
  const dScore = calcBjScore(bjDealerHand.value);
  if (pScore === 21) {
    bjRevealDealer.value = true;
    if (dScore === 21) {
      settleRound(0, 'PUSH (무승부)', '플레이어·딜러 모두 블랙잭입니다.', 'push', 'BLACKJACK PUSH');
    } else {
      const winProfit = Math.floor(betAmount.value * 1.5);
      settleRound(
        winProfit,
        `BLACKJACK! +${winProfit.toLocaleString()} CHIPS`,
        '내추럴 21 (3:2 배당 지급)',
        'win',
        'BLACKJACK NATURAL WIN'
      );
    }
  }
}

function bjHit() {
  if (phase.value !== 'PLAYING') return;
  sound.dealOrSpin();
  bjPlayerHand.value.push(deck.pop());
  const pScore = calcBjScore(bjPlayerHand.value);
  if (pScore > 21) {
    bjRevealDealer.value = true;
    const wager = bjDoubled.value ? betAmount.value * 2 : betAmount.value;
    settleRound(-wager, `BUST! (${pScore})`, `-${wager.toLocaleString()} CHIPS`, 'lose', 'BLACKJACK BUST');
  } else if (pScore === 21) {
    bjStand();
  }
}

function bjStand() {
  if (phase.value !== 'PLAYING') return;
  bjRevealDealer.value = true;
  while (calcBjScore(bjDealerHand.value) < 17) {
    bjDealerHand.value.push(deck.pop());
  }

  const pScore = calcBjScore(bjPlayerHand.value);
  const dScore = calcBjScore(bjDealerHand.value);
  const wager = bjDoubled.value ? betAmount.value * 2 : betAmount.value;

  if (dScore > 21) {
    settleRound(
      wager,
      `WIN! 딜러 버스트 (${dScore})`,
      `+${wager.toLocaleString()} CHIPS 순이익`,
      'win',
      'BLACKJACK WIN'
    );
  } else if (pScore > dScore) {
    settleRound(
      wager,
      `WIN! (${pScore} vs ${dScore})`,
      `+${wager.toLocaleString()} CHIPS 순이익`,
      'win',
      'BLACKJACK WIN'
    );
  } else if (pScore < dScore) {
    settleRound(
      -wager,
      `LOSE (${pScore} vs ${dScore})`,
      `-${wager.toLocaleString()} CHIPS`,
      'lose',
      'BLACKJACK LOSE'
    );
  } else {
    settleRound(0, `PUSH (${pScore} vs ${dScore})`, '무승부 — 베팅 금액 유지', 'push', 'BLACKJACK PUSH');
  }
}

function bjDoubleDown() {
  if (phase.value !== 'PLAYING' || bjPlayerHand.value.length !== 2) return;
  if (props.chipBalance < betAmount.value * 2) return;
  bjDoubled.value = true;
  sound.dealOrSpin();
  bjPlayerHand.value.push(deck.pop());
  const pScore = calcBjScore(bjPlayerHand.value);
  if (pScore > 21) {
    bjRevealDealer.value = true;
    const wager = betAmount.value * 2;
    settleRound(-wager, `DOUBLE BUST! (${pScore})`, `-${wager.toLocaleString()} CHIPS`, 'lose', 'BLACKJACK DOUBLE BUST');
  } else {
    bjStand();
  }
}
return { bjPlayerHand, bjDealerHand, bjRevealDealer, bjDoubled, bjPlayerScore, bjDealerDisplayScore, startBlackjack, bjHit, bjStand, bjDoubleDown };
}
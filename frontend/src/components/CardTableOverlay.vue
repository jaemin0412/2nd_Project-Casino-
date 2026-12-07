<template>
  <div class="card-stage-overlay" :class="gameCode === 'POKER' ? 'theme-poker' : 'theme-blackjack'">
    <!-- 상단 상태 배너 -->
    <div class="stage-topbar">
      <div class="phase-pill">
        <span class="dot" :class="{ busy: phase === 'PLAYING' || phase === 'FLOP' }"></span>
        <strong>{{ gameCode === 'BLACKJACK' ? 'AUREUM BLACKJACK' : 'AUREUM TEXAS HOLD\'EM' }}</strong>
        <span class="sep">|</span>
        <span class="state-text">{{ phaseLabel }}</span>
      </div>
      <button type="button" class="exit-btn" @click="handleExit">
        ESC 테이블 나가기
      </button>
    </div>

    <!-- ==================== 1. 블랙잭 무대 ==================== -->
    <div v-if="gameCode === 'BLACKJACK'" class="table-felt">
      <div class="zone-block">
        <div class="zone-header">
          <span class="zone-title">DEALER</span>
          <span class="score-badge">{{ bjDealerDisplayScore }}</span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in bjDealerHand"
            :key="'d-' + idx"
            class="playing-card"
            :class="{ red: card.red, hidden: idx === 1 && !bjRevealDealer }"
          >
            <template v-if="idx === 1 && !bjRevealDealer">
              <span class="card-back-logo">A</span>
            </template>
            <template v-else>
              <span class="card-rank">{{ card.label }}</span>
              <span class="card-suit">{{ card.suit }}</span>
            </template>
          </div>
          <div v-if="!bjDealerHand.length" class="card-placeholder">DEALER</div>
        </div>
      </div>

      <div v-if="resultBanner" class="result-strip" :class="resultBanner.tone">
        <strong>{{ resultBanner.title }}</strong>
        <span>{{ resultBanner.sub }}</span>
      </div>
      <div v-else class="felt-watermark">
        <span>BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON 17</span>
      </div>

      <div class="zone-block">
        <div class="zone-header">
          <span class="zone-title">PLAYER</span>
          <span class="score-badge player">{{ bjPlayerScore || '-' }}</span>
          <span v-if="bjDoubled" class="double-tag">DOUBLE ×2</span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in bjPlayerHand"
            :key="'p-' + idx"
            class="playing-card"
            :class="{ red: card.red }"
          >
            <span class="card-rank">{{ card.label }}</span>
            <span class="card-suit">{{ card.suit }}</span>
          </div>
          <div v-if="!bjPlayerHand.length" class="card-placeholder">PLAYER</div>
        </div>
      </div>
    </div>

    <!-- ==================== 2. 포커 (카지노 홀덤) 무대 ==================== -->
    <div v-else class="table-felt poker-felt">
      <div class="zone-block compact">
        <div class="zone-header">
          <span class="zone-title">DEALER HAND</span>
          <span v-if="pkRevealDealer && pkDealerEval" class="hand-rank-badge dealer">
            {{ pkDealerEval.name }}
          </span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in pkDealerHand"
            :key="'pkd-' + idx"
            class="playing-card"
            :class="{ red: card.red, hidden: !pkRevealDealer }"
          >
            <template v-if="!pkRevealDealer">
              <span class="card-back-logo">A</span>
            </template>
            <template v-else>
              <span class="card-rank">{{ card.label }}</span>
              <span class="card-suit">{{ card.suit }}</span>
            </template>
          </div>
          <div v-if="!pkDealerHand.length" class="card-placeholder">DEALER</div>
        </div>
      </div>

      <!-- 커뮤니티 카드 5장 -->
      <div class="community-block">
        <span class="community-label">COMMUNITY CARDS · POT {{ pkPot.toLocaleString() }} CHIPS</span>
        <div class="card-hand">
          <div
            v-for="slot in 5"
            :key="'comm-' + slot"
            class="playing-card"
            :class="pkCommunity[slot - 1] ? { red: pkCommunity[slot - 1].red } : 'empty-slot'"
          >
            <template v-if="pkCommunity[slot - 1]">
              <span class="card-rank">{{ pkCommunity[slot - 1].label }}</span>
              <span class="card-suit">{{ pkCommunity[slot - 1].suit }}</span>
            </template>
            <template v-else>
              <span class="slot-index">{{ slot <= 3 ? 'FLOP' : slot === 4 ? 'TURN' : 'RIVER' }}</span>
            </template>
          </div>
        </div>
        <div v-if="resultBanner" class="result-strip" :class="resultBanner.tone">
          <strong>{{ resultBanner.title }}</strong>
          <span>{{ resultBanner.sub }}</span>
        </div>
      </div>

      <div class="zone-block compact">
        <div class="zone-header">
          <span class="zone-title">YOUR HAND</span>
          <span v-if="pkPlayerEval" class="hand-rank-badge player">
            {{ pkPlayerEval.name }}
          </span>
        </div>
        <div class="card-hand">
          <div
            v-for="(card, idx) in pkPlayerHand"
            :key="'pkp-' + idx"
            class="playing-card"
            :class="{ red: card.red }"
          >
            <span class="card-rank">{{ card.label }}</span>
            <span class="card-suit">{{ card.suit }}</span>
          </div>
          <div v-if="!pkPlayerHand.length" class="card-placeholder">PLAYER</div>
        </div>
      </div>
    </div>

    <!-- ==================== 하단 베팅 & 액션 패널 ==================== -->
    <div class="bottom-panel">
      <!-- 대기/정산 상태: 칩 선택 + 딜 시작 -->
      <template v-if="phase === 'BETTING' || phase === 'RESULT'">
        <div class="bet-summary">
          <span class="bet-label">{{ gameCode === 'POKER' ? 'ANTE BET' : 'CURRENT BET' }}</span>
          <strong class="bet-value">{{ betAmount.toLocaleString() }} <small>CHIPS</small></strong>
          <span class="balance-note">보유: {{ chipBalance.toLocaleString() }}</span>
        </div>

        <div class="bet-controls">
          <div class="chip-rack">
            <button
              v-for="chip in CHIP_DENOMS"
              :key="chip.value"
              type="button"
              class="casino-chip"
              :class="{ active: betAmount === chip.value }"
              :style="{ backgroundColor: chip.color, color: chip.text }"
              @click="selectChip(chip.value)"
            >
              {{ chip.value >= 1000 ? `${chip.value / 1000}K` : chip.value }}
            </button>
          </div>

          <div class="adjust-group">
            <button type="button" class="adj-btn" @click="adjustBet(-500)">-500</button>
            <button type="button" class="adj-btn" @click="adjustBet(500)">+500</button>
            <button
              type="button"
              class="primary-action-btn"
              :disabled="settling || chipBalance < betAmount"
              @click="startRound"
            >
              {{ phase === 'RESULT' ? '다시 딜 (SPACE)' : '게임 시작 (SPACE)' }}
            </button>
          </div>
        </div>
      </template>

      <!-- 블랙잭 진행 중 액션 -->
      <template v-else-if="gameCode === 'BLACKJACK' && phase === 'PLAYING'">
        <div class="action-bar">
          <button type="button" class="act-btn hit" :disabled="settling" @click="bjHit">
            HIT (카드 받기)
          </button>
          <button type="button" class="act-btn stand" :disabled="settling" @click="bjStand">
            STAND (멈추기)
          </button>
          <button
            type="button"
            class="act-btn double"
            :disabled="settling || bjPlayerHand.length !== 2 || chipBalance < betAmount * 2"
            @click="bjDoubleDown"
          >
            DOUBLE (×2 · {{ (betAmount * 2).toLocaleString() }})
          </button>
        </div>
      </template>

      <!-- 포커 진행 중 액션 (플랍 후 CALL / FOLD) -->
      <template v-else-if="gameCode === 'POKER' && phase === 'FLOP'">
        <div class="action-bar">
          <button
            type="button"
            class="act-btn hit"
            :disabled="settling || chipBalance < betAmount * 2"
            @click="pkCallShowdown"
          >
            CALL & SHOWDOWN (+{{ betAmount.toLocaleString() }} CHIPS)
          </button>
          <button type="button" class="act-btn fold" :disabled="settling" @click="pkFold">
            FOLD (기권 · -{{ betAmount.toLocaleString() }})
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { sound } from '../utils/sound';

const props = defineProps({
  gameCode: { type: String, required: true }, // 'BLACKJACK' | 'POKER'
  chipBalance: { type: Number, default: 0 },
});

const emit = defineEmits(['close', 'settle']);

const CHIP_DENOMS = [
  { value: 100, color: '#e2e8f0', text: '#0f172a' },
  { value: 500, color: '#7c3aed', text: '#ffffff' },
  { value: 1000, color: '#dc2626', text: '#ffffff' },
  { value: 5000, color: '#d4af37', text: '#111111' },
];

const SUITS = [
  { symbol: '♠', red: false },
  { symbol: '♥', red: true },
  { symbol: '♦', red: true },
  { symbol: '♣', red: false },
];

const RANKS = [
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
  { value: 6, label: '6' },
  { value: 7, label: '7' },
  { value: 8, label: '8' },
  { value: 9, label: '9' },
  { value: 10, label: '10' },
  { value: 11, label: 'J' },
  { value: 12, label: 'Q' },
  { value: 13, label: 'K' },
  { value: 14, label: 'A' },
];

const betAmount = ref(500);
const phase = ref('BETTING'); // 'BETTING' | 'PLAYING' | 'FLOP' | 'RESULT'
const settling = ref(false);
const resultBanner = ref(null);

// 공통 덱
let deck = [];
function createShuffledDeck() {
  const cards = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      cards.push({ rank: r.value, label: r.label, suit: s.symbol, red: s.red });
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// ==================== 블랙잭 상태 & 로직 ====================
const bjPlayerHand = ref([]);
const bjDealerHand = ref([]);
const bjRevealDealer = ref(false);
const bjDoubled = ref(false);

function calcBjScore(hand) {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    if (c.rank === 14) {
      total += 11;
      aces += 1;
    } else if (c.rank >= 10) {
      total += 10;
    } else {
      total += c.rank;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

const bjPlayerScore = computed(() => (bjPlayerHand.value.length ? calcBjScore(bjPlayerHand.value) : 0));
const bjDealerDisplayScore = computed(() => {
  if (!bjDealerHand.value.length) return '-';
  if (!bjRevealDealer.value) return `${calcBjScore([bjDealerHand.value[0]])} + ?`;
  return calcBjScore(bjDealerHand.value);
});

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

// ==================== 포커 (카지노 홀덤) 상태 & 족보 판정 ====================
const pkPlayerHand = ref([]);
const pkDealerHand = ref([]);
const pkCommunity = ref([]);
const pkRevealDealer = ref(false);
const pkPot = ref(0);

const HAND_NAMES = [
  '하이카드',
  '원 페어',
  '투 페어',
  '트리플',
  '스트레이트',
  '플러시',
  '풀 하우스',
  '포카드',
  '스트레이트 플러시',
  '로열 스트레이트 플러시',
];

function compareTuples(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function evaluateFive(cards) {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  const countMap = {};
  for (const r of ranks) countMap[r] = (countMap[r] || 0) + 1;
  const groups = Object.entries(countMap)
    .map(([r, cnt]) => ({ rank: Number(r), cnt }))
    .sort((a, b) => b.cnt - a.cnt || b.rank - a.rank);

  const unique = [...new Set(ranks)];
  let straightHigh = 0;
  if (unique.length === 5) {
    if (unique[0] - unique[4] === 4) {
      straightHigh = unique[0];
    } else if (unique[0] === 14 && unique[1] === 5 && unique[4] === 2) {
      straightHigh = 5;
    }
  }

  let tuple;
  let nameIdx;
  if (isFlush && straightHigh > 0) {
    nameIdx = straightHigh === 14 ? 9 : 8;
    tuple = [nameIdx, straightHigh];
  } else if (groups[0].cnt === 4) {
    nameIdx = 7;
    tuple = [7, groups[0].rank, groups[1].rank];
  } else if (groups[0].cnt === 3 && groups[1].cnt === 2) {
    nameIdx = 6;
    tuple = [6, groups[0].rank, groups[1].rank];
  } else if (isFlush) {
    nameIdx = 5;
    tuple = [5, ...ranks];
  } else if (straightHigh > 0) {
    nameIdx = 4;
    tuple = [4, straightHigh];
  } else if (groups[0].cnt === 3) {
    nameIdx = 3;
    tuple = [3, groups[0].rank, groups[1].rank, groups[2].rank];
  } else if (groups[0].cnt === 2 && groups[1].cnt === 2) {
    nameIdx = 2;
    tuple = [2, groups[0].rank, groups[1].rank, groups[2].rank];
  } else if (groups[0].cnt === 2) {
    nameIdx = 1;
    tuple = [1, groups[0].rank, groups[1].rank, groups[2].rank, groups[3].rank];
  } else {
    nameIdx = 0;
    tuple = [0, ...ranks];
  }

  return { tuple, name: HAND_NAMES[nameIdx] };
}

function evaluateBestHand(cards) {
  if (cards.length < 5) return null;
  let best = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluateFive([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || compareTuples(ev.tuple, best.tuple) > 0) {
              best = ev;
            }
          }
        }
      }
    }
  }
  return best;
}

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

// ==================== 공통 조작 ====================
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
</script>

<style scoped>
.card-stage-overlay {
  position: fixed;
  inset: 0;
  z-index: 35;
  padding: 76px 28px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  background: radial-gradient(circle at 50% 42%, #114c37 0%, #08231a 60%, #05080b 100%);
}
.theme-poker {
  background: radial-gradient(circle at 50% 42%, #4a141d 0%, #240a10 58%, #07060a 100%);
}

.stage-topbar {
  width: min(960px, 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.phase-pill {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(10, 14, 20, 0.85);
  border: 1px solid rgba(212, 175, 55, 0.55);
  color: #f8fafc;
  font-size: 13px;
}
.phase-pill .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 8px #4ade80;
}
.phase-pill .dot.busy {
  background: #facc15;
  box-shadow: 0 0 10px #facc15;
}
.phase-pill .sep { color: rgba(255, 255, 255, 0.25); }
.phase-pill .state-text { color: #fde047; font-weight: 700; }

.exit-btn {
  padding: 8px 16px;
  border-radius: 9px;
  border: 1px solid rgba(248, 113, 113, 0.5);
  background: rgba(15, 23, 42, 0.82);
  color: #fca5a5;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.exit-btn:hover { background: rgba(127, 29, 29, 0.55); }

/* 중앙 펠트 테이블 */
.table-felt {
  width: min(960px, 100%);
  flex: 1;
  padding: 22px 28px;
  border-radius: 26px;
  border: 3px solid rgba(212, 175, 55, 0.55);
  background: radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.05), rgba(0, 0, 0, 0.28));
  box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.55), 0 18px 42px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
.zone-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.zone-header {
  display: flex;
  align-items: center;
  gap: 10px;
}
.zone-title {
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 2px;
  color: #f5d77f;
}
.score-badge {
  padding: 3px 12px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #ffffff;
  font-size: 14px;
  font-weight: 900;
}
.score-badge.player { border-color: #fde047; color: #fde047; }
.double-tag {
  padding: 2px 8px;
  border-radius: 6px;
  background: #d4af37;
  color: #111;
  font-size: 11px;
  font-weight: 900;
}
.hand-rank-badge {
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}
.hand-rank-badge.player {
  background: rgba(250, 204, 21, 0.2);
  border: 1px solid #facc15;
  color: #fde047;
}
.hand-rank-badge.dealer {
  background: rgba(248, 113, 113, 0.2);
  border: 1px solid #f87171;
  color: #fecaca;
}

.community-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.community-label {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.6px;
  color: #f5d77f;
}

.card-hand {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}
.playing-card {
  width: 74px;
  height: 106px;
  border-radius: 10px;
  background: linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%);
  color: #0f172a;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-weight: 900;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.55);
  animation: dealIn 0.2s ease-out;
}
.playing-card.red { color: #dc2626; }
.playing-card.hidden {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border: 2px solid #d4af37;
  color: #fde047;
}
.playing-card.empty-slot {
  background: rgba(0, 0, 0, 0.28);
  border: 2px dashed rgba(212, 175, 55, 0.35);
  box-shadow: none;
}
.card-rank { font-size: 24px; line-height: 1; }
.card-suit { font-size: 28px; line-height: 1.1; }
.card-back-logo { font-size: 30px; font-weight: 900; letter-spacing: 1px; }
.slot-index { font-size: 11px; color: rgba(245, 215, 127, 0.6); font-weight: 800; }
.card-placeholder {
  width: 160px;
  height: 106px;
  border-radius: 12px;
  border: 2px dashed rgba(212, 175, 55, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(245, 215, 127, 0.5);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 2px;
}
@keyframes dealIn {
  from { transform: translateY(-16px) scale(0.92); opacity: 0.4; }
  to { transform: translateY(0) scale(1); opacity: 1; }
}

.felt-watermark {
  padding: 6px 18px;
  border-radius: 999px;
  border: 1px solid rgba(212, 175, 55, 0.28);
  color: rgba(245, 215, 127, 0.72);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 1.6px;
}

.result-strip {
  padding: 10px 24px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  text-align: center;
}
.result-strip.win {
  background: rgba(21, 128, 61, 0.42);
  border: 1px solid #4ade80;
  color: #dcfce7;
}
.result-strip.lose {
  background: rgba(127, 29, 29, 0.48);
  border: 1px solid #f87171;
  color: #fee2e2;
}
.result-strip.push {
  background: rgba(180, 83, 9, 0.38);
  border: 1px solid #fbbf24;
  color: #fef3c7;
}
.result-strip strong { font-size: 17px; }
.result-strip span { font-size: 12px; opacity: 0.92; }

/* 하단 베팅/액션 도크 */
.bottom-panel {
  width: min(960px, 100%);
  padding: 14px 20px;
  border-radius: 16px;
  background: rgba(10, 14, 20, 0.92);
  border: 1px solid rgba(212, 175, 55, 0.45);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.bet-summary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
}
.bet-label { font-size: 11px; font-weight: 800; color: #94a3b8; letter-spacing: 1px; }
.bet-value { font-size: 20px; font-weight: 900; color: #fde047; }
.bet-value small { font-size: 11px; color: #f5d77f; }
.balance-note { font-size: 12px; color: #cbd5e1; }

.bet-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.chip-rack { display: flex; gap: 10px; }
.casino-chip {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 3px dashed rgba(255, 255, 255, 0.7);
  font-size: 11px;
  font-weight: 900;
  cursor: pointer;
  transition: transform 0.12s, box-shadow 0.12s;
}
.casino-chip.active {
  transform: translateY(-3px) scale(1.08);
  box-shadow: 0 0 14px rgba(250, 204, 21, 0.9);
}

.adjust-group { display: flex; align-items: center; gap: 8px; }
.adj-btn {
  padding: 10px 14px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  font-weight: 700;
  cursor: pointer;
}
.primary-action-btn {
  padding: 11px 24px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #d4af37, #fde047);
  color: #0f172a;
  font-size: 15px;
  font-weight: 900;
  cursor: pointer;
}
.primary-action-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.action-bar {
  display: flex;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}
.act-btn {
  min-width: 170px;
  padding: 13px 22px;
  border-radius: 11px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  font-size: 15px;
  font-weight: 900;
  cursor: pointer;
  transition: transform 0.1s;
}
.act-btn:hover:not(:disabled) { transform: translateY(-2px); }
.act-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.act-btn.hit {
  background: linear-gradient(135deg, #d4af37, #fde047);
  color: #0f172a;
  border-color: #fde047;
}
.act-btn.stand {
  background: #1d4ed8;
  color: #ffffff;
  border-color: #60a5fa;
}
.act-btn.double {
  background: #7c3aed;
  color: #ffffff;
  border-color: #c084fc;
}
.act-btn.fold {
  background: rgba(153, 27, 27, 0.85);
  color: #fee2e2;
  border-color: #f87171;
}
</style>
// src/three/rooms/holdem/useSeotdaEngine.js
import { ref, computed, onBeforeUnmount } from 'vue';
import { createShuffledHwatuDeck } from './hwatuDeck.js';
import {
  evaluateSeotdaHand,
  resolveSeotdaShowdown,
  decideSeotdaBotAction,
} from './evaluateSeotdaHand.js';
import { HOLDEM_BOTS } from './botAi.js';

const ANTE = 500;
const BB = 1000;
const MAX_RAISES_PER_STREET = 3;

function getBestPairFromThree(cards = []) {
  if (!Array.isArray(cards) || cards.length < 2) {
    return { ...evaluateSeotdaHand(cards), pair: cards };
  }
  if (cards.length === 2) {
    return { ...evaluateSeotdaHand(cards), pair: cards };
  }
  const combos = [
    [cards[0], cards[1]],
    [cards[0], cards[2]],
    [cards[1], cards[2]],
  ];
  let best = null;
  for (const pair of combos) {
    const ev = evaluateSeotdaHand(pair);
    if (!best || ev.score > best.ev.score) best = { ev, pair };
  }
  return { ...best.ev, pair: best.pair };
}

export function useSeotdaEngine(getChipBalance, emit) {
  const seats = ref([]);
  const deck = ref([]);
  const street = ref('IDLE'); // IDLE | BETTING_1 | PICK_PAIR | PICK_OPEN | BETTING_FINAL | SHOWDOWN | FINISHED
  const roundNumber = ref(0);
  const currentBet = ref(0);
  const activeTurnIdx = ref(-1);
  const dealerIdx = ref(0);
  const firstActorIdx = ref(-1);
  const handNumber = ref(0);
  const handStartBalance = ref(0);
  const isSettling = ref(false);

  const needsHandPick = ref(false);
  const needsOpenPick = ref(false);
  const pickedPairIndices = ref([]);
  const openCardIndex = ref(0);

  const resultBanner = ref(null);
  const winnerShowcase = ref(null);
  const logs = ref([]);
  const thrownChips = ref([]);
  const potChipStacks = ref([]);

  let currentBotCount = HOLDEM_BOTS.length;
  let raiseCount = 0;
  let botTimer = null;
  let streetTimer = null;
  let chipSeq = 1;

  const clearTimers = () => {
    clearTimeout(botTimer);
    clearTimeout(streetTimer);
    botTimer = null;
    streetTimer = null;
  };

  const pushLog = (msg) => {
    logs.value = [msg, ...logs.value].slice(0, 40);
  };

  const syncHumanBalance = () => {
    const me = seats.value.find((s) => s.isHuman);
    if (me) emit('sync-balance', Math.max(0, Number(me.stack || 0)));
  };

  function spawnThrownChips(fromSeatId, amount, kind = 'CALL') {
    if (!amount || amount <= 0) return;
    const id = chipSeq++;
    const tier = kind === 'RAISE' || amount >= 3000 ? 'gold' : kind === 'CALL' || amount >= 1000 ? 'blue' : 'red';
    const baseDiscs = Math.max(1, Math.ceil(amount / 1000));
    const chipCount = Math.min(9, kind === 'RAISE' ? baseDiscs + 2 : baseDiscs);
    const stackCount = Math.min(8, kind === 'RAISE' ? Math.max(3, baseDiscs + 1) : Math.max(1, baseDiscs));

    thrownChips.value = [...thrownChips.value, { id, fromSeatId, amount, kind, tier, chipCount }];
    potChipStacks.value = [...potChipStacks.value.slice(-18), { id, amount, kind, tier, stackCount }];

    setTimeout(() => {
      thrownChips.value = thrownChips.value.filter((item) => item.id !== id);
    }, 680);
  }

  const totalPot = computed(() =>
    seats.value.reduce((acc, s) => acc + (s.potContribution || 0), 0),
  );
  const humanSeat = computed(() => seats.value.find((s) => s.isHuman) || null);
  const callAmount = computed(() => {
    const me = humanSeat.value;
    if (!me || me.folded || me.isEmpty) return 0;
    return Math.max(0, Math.min(me.stack, currentBet.value - (me.roundBet || 0)));
  });
  const isHumanTurn = computed(() => {
    const me = humanSeat.value;
    if (
      !me ||
      me.folded ||
      me.isEmpty ||
      activeTurnIdx.value < 0 ||
      isSettling.value ||
      needsHandPick.value ||
      needsOpenPick.value
    ) {
      return false;
    }
    return seats.value[activeTurnIdx.value]?.id === me.id;
  });

  const myHandEval = computed(() => {
    const me = humanSeat.value;
    if (!me || me.isEmpty || !me.cards?.length) return null;
    if (me.selectedCards?.length === 2) return evaluateSeotdaHand(me.selectedCards);
    return getBestPairFromThree(me.cards);
  });

  function initSeats(botCount = currentBotCount) {
    currentBotCount = Math.max(0, Math.min(HOLDEM_BOTS.length, Number(botCount ?? 4)));
    const startChips = Math.max(0, Number(getChipBalance() || 0));

    const humanSlot = {
      id: 'human',
      name: '나 (PLAYER)',
      isHuman: true,
      isBot: false,
      isEmpty: false,
      avatar: '★',
      stack: startChips,
      cards: [],
      selectedCards: [],
      openCardIdx: 0,
      folded: false,
      acted: false,
      roundBet: 0,
      potContribution: 0,
      lastAction: '대기 중',
      handLabel: '',
      deltaText: '',
    };

    const botSlots = HOLDEM_BOTS.slice(0, currentBotCount).map((b) => ({
      id: b.id,
      name: b.name,
      isHuman: false,
      isBot: true,
      isEmpty: false,
      style: b.style,
      avatar: b.avatar,
      stack: b.baseStack,
      cards: [],
      selectedCards: [],
      openCardIdx: 0,
      folded: false,
      acted: false,
      roundBet: 0,
      potContribution: 0,
      lastAction: '대기 중',
      handLabel: '',
      deltaText: '',
    }));

    const emptyCount = Math.max(0, HOLDEM_BOTS.length - currentBotCount);
    const emptySlots = Array.from({ length: emptyCount }, (_, idx) => ({
      id: `empty-${idx + 1}`,
      name: '빈 좌석',
      isHuman: false,
      isBot: false,
      isEmpty: true,
      avatar: '+',
      stack: 0,
      cards: [],
      selectedCards: [],
      openCardIdx: 0,
      folded: true,
      acted: true,
      roundBet: 0,
      potContribution: 0,
      lastAction: '빈 좌석',
      handLabel: '',
      deltaText: '',
    }));

    seats.value = [humanSlot, ...botSlots, ...emptySlots];
  }

  function findNextActor(fromIdx) {
    const n = seats.value.length;
    for (let step = 1; step <= n; step++) {
      const idx = (fromIdx + step) % n;
      const s = seats.value[idx];
      if (!s.isEmpty && !s.folded && s.stack > 0 && (!s.acted || s.roundBet < currentBet.value)) {
        return idx;
      }
    }
    return -1;
  }

  function finishWithWinner(winners, pot, summary, revealAll = false) {
    const primaryWinner = winners[0];
    const each = Math.floor(pot / winners.length);
    const rem = pot - each * winners.length;

    winners.forEach((w, i) => {
      const gained = each + (i === 0 ? rem : 0);
      w.stack += gained;
      w.lastAction = `WIN +${gained.toLocaleString()}`;
    });

    syncHumanBalance();

    const me = humanSeat.value;
    const delta = (me?.stack ?? 0) - handStartBalance.value;
    if (me && delta !== 0) me.deltaText = `${delta > 0 ? '+' : ''}${delta.toLocaleString()}`;

    const winnerCards = revealAll && primaryWinner
      ? (primaryWinner.selectedCards?.length === 2 ? primaryWinner.selectedCards : primaryWinner.cards.slice(0, 2))
      : [];

    winnerShowcase.value = {
      winnerIds: winners.map((w) => w.id),
      winnerName: winners.map((w) => w.name).join(' & '),
      handLabel: primaryWinner?.handLabel || '다이 승리',
      pot,
      cards: winnerCards,
      delta,
    };

    resultBanner.value = {
      title: delta > 0 ? '🎉 축하합니다! 판돈 획득' : delta < 0 ? '아쉬운 패배' : '무승부 / 변동 없음',
      subtitle: summary,
      delta,
    };

    if (delta !== 0) {
      isSettling.value = true;
      emit('settle', {
        delta,
        memo: `SEOTDA3 ${delta > 0 ? 'WIN' : 'LOSE'}: ${summary}`,
        skipLocalSync: true,
        done: () => {
          isSettling.value = false;
        },
      });
    }
  }

  function showdown() {
    clearTimers();
    street.value = 'SHOWDOWN';
    activeTurnIdx.value = -1;

    const alive = seats.value.filter((s) => !s.isEmpty && !s.folded);
    const rankedRaw = alive.map((s) => {
      const pair = s.selectedCards?.length === 2 ? s.selectedCards : getBestPairFromThree(s.cards).pair;
      s.selectedCards = pair;
      return { seat: s, ev: evaluateSeotdaHand(pair) };
    });

    const resolved = resolveSeotdaShowdown(rankedRaw);
    resolved.forEach((r) => {
      r.seat.handLabel = r.finalLabel;
    });

    const topScore = resolved[0].finalScore;
    const winners = resolved.filter((r) => r.finalScore === topScore).map((r) => r.seat);
    const pot = totalPot.value;
    const label = winners.map((w) => `${w.name} [${w.handLabel}]`).join(', ');
    pushLog(`쇼다운 승자: ${label} · 판돈 ${pot.toLocaleString()}`);
    finishWithWinner(winners, pot, label, true);
  }

  function queueBotTurn() {
    clearTimeout(botTimer);
    if (needsHandPick.value || needsOpenPick.value) return;
    const idx = activeTurnIdx.value;
    if (idx < 0 || isSettling.value || street.value === 'FINISHED' || street.value === 'SHOWDOWN') return;
    const actor = seats.value[idx];
    if (!actor || actor.isHuman || actor.isEmpty) return;

    botTimer = setTimeout(() => {
      if (activeTurnIdx.value !== idx || isSettling.value || needsHandPick.value || needsOpenPick.value) return;
      const pair = actor.selectedCards?.length === 2 ? actor.selectedCards : getBestPairFromThree(actor.cards).pair;
      const act = decideSeotdaBotAction({ ...actor, cards: pair }, currentBet.value, BB, {
        raiseCount,
        maxRaises: MAX_RAISES_PER_STREET,
      });
      applyTurn(idx, act.type, act.amount);
    }, 550);
  }

  function advanceAfterFirstBetting() {
    clearTimers();
    raiseCount = 0;
    currentBet.value = 0;

    for (const s of seats.value) {
      s.roundBet = 0;
      s.acted = s.isEmpty || s.folded || s.stack <= 0;
      if (!s.isEmpty && !s.folded && s.cards.length < 3 && deck.value.length > 0) {
        s.cards.push(deck.value.pop());
      }
      if (!s.isEmpty && !s.folded) {
        const best = getBestPairFromThree(s.cards);
        s.selectedCards = best.pair;
        s.openCardIdx = best.pair[1]?.isKwang || best.pair[1]?.isYul ? 1 : 0;
      }
    }

    roundNumber.value = 2;
    pushLog('3번째 패 배분 완료 · 3장 중 유리한 2장을 선택하세요');

    const humanPlayable = Boolean(humanSeat.value && !humanSeat.value.folded && !humanSeat.value.isEmpty);
    if (humanPlayable) {
      pickedPairIndices.value = [];
      needsHandPick.value = true;
      needsOpenPick.value = false;
      street.value = 'PICK_PAIR';
      return;
    }

    startFinalBettingRound();
  }

  function startFinalBettingRound() {
    raiseCount = 0;
    currentBet.value = 0;
    for (const s of seats.value) {
      s.roundBet = 0;
      s.acted = s.isEmpty || s.folded || s.stack <= 0;
    }

    const activeActors = seats.value.filter((s) => !s.isEmpty && !s.folded && s.stack > 0).length;
    if (activeActors < 2) {
      streetTimer = setTimeout(showdown, 450);
      return;
    }

    street.value = 'BETTING_FINAL';
    const nextIdx = findNextActor(dealerIdx.value);
    firstActorIdx.value = nextIdx;
    activeTurnIdx.value = nextIdx;
    pushLog('최종 베팅 라운드 시작');
    if (nextIdx === -1) {
      showdown();
      return;
    }
    queueBotTurn();
  }

  function applyTurn(idx, type, raiseTo = 0) {
    const s = seats.value[idx];
    if (!s || s.isEmpty || s.folded) return;

    if (type === 'FOLD') {
      s.folded = true;
      s.acted = true;
      s.lastAction = '다이';
      pushLog(`${s.name} 다이`);
    } else if (type === 'CHECK') {
      s.acted = true;
      s.lastAction = '체크';
      pushLog(`${s.name} 체크`);
    } else if (type === 'CALL') {
      const need = Math.max(0, currentBet.value - (s.roundBet || 0));
      const pay = Math.min(s.stack, need);
      s.stack -= pay;
      s.roundBet = (s.roundBet || 0) + pay;
      s.potContribution = (s.potContribution || 0) + pay;
      s.acted = true;
      s.lastAction = s.stack === 0 ? `올인 ${pay.toLocaleString()}` : `콜 ${pay.toLocaleString()}`;
      if (s.isHuman && pay > 0) syncHumanBalance();
      if (pay > 0) spawnThrownChips(s.id, pay, 'CALL');
      pushLog(`${s.name} ${s.lastAction}`);
    } else if (type === 'RAISE') {
      const maxBet = (s.roundBet || 0) + s.stack;
      const target = Math.min(maxBet, Math.max(currentBet.value + BB, Number(raiseTo) || currentBet.value + BB));
      const diff = Math.max(0, target - (s.roundBet || 0));
      s.stack -= diff;
      s.roundBet = target;
      s.potContribution = (s.potContribution || 0) + diff;
      if (target > currentBet.value) {
        currentBet.value = target;
        raiseCount += 1;
        seats.value.forEach((other, oIdx) => {
          if (oIdx !== idx && !other.isEmpty && !other.folded && other.stack > 0) other.acted = false;
        });
      }
      s.acted = true;
      s.lastAction = s.stack === 0 ? `올인 ${target.toLocaleString()}` : `레이즈 ${target.toLocaleString()}`;
      if (s.isHuman && diff > 0) syncHumanBalance();
      if (diff > 0) spawnThrownChips(s.id, diff, 'RAISE');
      pushLog(`${s.name} ${s.lastAction}`);
    }

    const alive = seats.value.filter((item) => !item.isEmpty && !item.folded);
    if (alive.length === 1) {
      clearTimers();
      const win = alive[0];
      const pot = totalPot.value;
      street.value = 'FINISHED';
      activeTurnIdx.value = -1;
      pushLog(`${win.name} 다이 승리로 ${pot.toLocaleString()} 획득`);
      finishWithWinner([win], pot, `${win.name} 승리`, false);
      return;
    }

    const nextIdx = findNextActor(idx);
    if (nextIdx !== -1) {
      activeTurnIdx.value = nextIdx;
      queueBotTurn();
    } else if (street.value === 'BETTING_1') {
      advanceAfterFirstBetting();
    } else {
      showdown();
    }
  }

  // 3장 중 유리한 2장 선택
  function confirmPairSelection(indices) {
    const me = humanSeat.value;
    if (!me || !Array.isArray(me.cards) || indices.length !== 2) return;
    const [a, b] = indices;
    if (a === b || a < 0 || b < 0 || a >= me.cards.length || b >= me.cards.length) return;

    pickedPairIndices.value = [a, b];
    me.selectedCards = [me.cards[a], me.cards[b]];
    needsHandPick.value = false;
    needsOpenPick.value = true;
    street.value = 'PICK_OPEN';
    pushLog(`2장 선택: ${me.selectedCards.map((c) => c.short).join(' + ')}`);
  }

  // 선택한 2장 중 오픈패 1장 선택 후 최종 베팅 진입
  function selectOpenCard(idx) {
    const me = humanSeat.value;
    if (!me || !Array.isArray(me.selectedCards) || idx < 0 || idx >= me.selectedCards.length) return;
    me.openCardIdx = idx;
    openCardIndex.value = idx;
    needsOpenPick.value = false;
    pushLog(`오픈패 공개: ${me.selectedCards[idx].label}`);
    startFinalBettingRound();
  }

  function startHand(botCount) {
    clearTimers();
    thrownChips.value = [];
    potChipStacks.value = [];
    winnerShowcase.value = null;
    pickedPairIndices.value = [];
    openCardIndex.value = 0;
    raiseCount = 0;

    if (typeof botCount === 'number' || seats.value.length === 0) {
      initSeats(botCount ?? currentBotCount);
    }

    for (const s of seats.value) {
      if (s.isEmpty) {
        s.cards = [];
        s.selectedCards = [];
        s.folded = true;
        s.acted = true;
        s.roundBet = 0;
        s.potContribution = 0;
        s.handLabel = '';
        s.deltaText = '';
        s.lastAction = '빈 좌석';
        continue;
      }
      if (s.isHuman) {
        s.stack = Math.max(0, Number(getChipBalance() ?? s.stack));
      } else if (s.stack < BB) {
        s.stack = s.baseStack || 5000000;
      }
      s.cards = [];
      s.selectedCards = [];
      s.openCardIdx = 0;
      s.folded = s.stack <= 0;
      s.acted = s.folded;
      s.roundBet = 0;
      s.potContribution = 0;
      s.handLabel = '';
      s.deltaText = '';
      s.lastAction = s.folded ? '시드 부족' : '대기';
    }

    const playableSeats = seats.value.filter((s) => !s.isEmpty && !s.folded);
    if (playableSeats.length < 2) {
      resultBanner.value = { title: '칩 부족', subtitle: '플레이할 칩이 부족합니다.', delta: 0 };
      street.value = 'FINISHED';
      return;
    }

    handNumber.value += 1;
    roundNumber.value = 1;
    handStartBalance.value = humanSeat.value?.stack ?? 0;
    resultBanner.value = null;
    deck.value = createShuffledHwatuDeck();
    street.value = 'BETTING_1';

    const n = seats.value.length;
    let dealer = (handNumber.value - 1) % n;
    for (let i = 0; i < n; i++) {
      const cand = (dealer + i) % n;
      if (!seats.value[cand]?.isEmpty) {
        dealer = cand;
        break;
      }
    }
    dealerIdx.value = dealer;

    for (const s of seats.value) {
      if (!s.isEmpty && !s.folded) {
        const paid = Math.min(s.stack, ANTE);
        s.stack -= paid;
        s.roundBet = 0;
        s.potContribution = paid;
        s.lastAction = `기본 ${paid.toLocaleString()}`;
        if (s.isHuman && paid > 0) syncHumanBalance();
        if (paid > 0) spawnThrownChips(s.id, paid, 'BLIND');
        s.cards = [deck.value.pop(), deck.value.pop()];
        s.selectedCards = [...s.cards];
        s.openCardIdx = 0;
      }
    }

    currentBet.value = 0;
    const firstActor = findNextActor(dealer);
    firstActorIdx.value = firstActor;
    activeTurnIdx.value = firstActor;
    needsHandPick.value = false;
    needsOpenPick.value = false;
    pushLog(`--- 3장 섯다 핸드 #${handNumber.value} · 2장 배분 후 1차 베팅 ---`);

    if (firstActor === -1) {
      advanceAfterFirstBetting();
      return;
    }
    queueBotTurn();
  }

  function actHuman(type, mult = 2) {
    if (!isHumanTurn.value) return;
    const idx = seats.value.findIndex((s) => s.isHuman);
    const me = seats.value[idx];
    if (!me) return;

    if (type === 'DDANDANG') {
      const base = Math.max(BB, Number(currentBet.value || 0));
      applyTurn(idx, 'RAISE', (me.roundBet || 0) + base * 2);
      return;
    }
    if (type === 'HALF') {
      const halfAmt = Math.max(BB, Math.floor(totalPot.value / 2));
      applyTurn(idx, 'RAISE', (me.roundBet || 0) + halfAmt);
      return;
    }
    if (type === 'RAISE') {
      if (mult === 'ALLIN') {
        applyTurn(idx, 'RAISE', (me.roundBet || 0) + Math.max(0, Number(me.stack || 0)));
        return;
      }
      const base = Math.max(currentBet.value, BB);
      applyTurn(idx, 'RAISE', (me.roundBet || 0) + Math.max(BB, Math.round(base * Number(mult || 2))));
      return;
    }
    applyTurn(idx, type);
  }

  onBeforeUnmount(clearTimers);

  return {
    seats,
    street,
    roundNumber,
    currentBet,
    activeTurnIdx,
    dealerIdx,
    firstActorIdx,
    handNumber,
    isSettling,
    needsHandPick,
    needsOpenPick,
    pickedPairIndices,
    openCardIndex,
    resultBanner,
    winnerShowcase,
    logs,
    thrownChips,
    potChipStacks,
    totalPot,
    humanSeat,
    callAmount,
    isHumanTurn,
    myHandEval,
    startHand,
    confirmPairSelection,
    selectOpenCard,
    actHuman,
    cleanup: clearTimers,
  };
}
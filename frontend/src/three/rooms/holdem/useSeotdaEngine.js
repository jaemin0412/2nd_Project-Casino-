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
const PING_AMOUNT = 1000;
const MAX_RAISES_PER_STREET = 3;

function getRemainingPairAfterDiscard(cards = [], discardIndex = -1) {
  if (!Array.isArray(cards)) return [];
  if (cards.length <= 2) return [...cards];
  const dropIdx =
    Number.isInteger(discardIndex) && discardIndex >= 0 && discardIndex < cards.length
      ? discardIndex
      : cards.length - 1;
  return cards.filter((_, idx) => idx !== dropIdx);
}

function getBestPairFromThree(cards = []) {
  if (!Array.isArray(cards) || cards.length < 2) {
    return { ...evaluateSeotdaHand(cards), pair: cards || [], discardIdx: -1 };
  }
  if (cards.length === 2) {
    return { ...evaluateSeotdaHand(cards), pair: cards, discardIdx: -1 };
  }
  const combos = [
    { pair: [cards[0], cards[1]], discardIdx: 2 },
    { pair: [cards[0], cards[2]], discardIdx: 1 },
    { pair: [cards[1], cards[2]], discardIdx: 0 },
  ];
  let best = null;
  for (const item of combos) {
    const ev = evaluateSeotdaHand(item.pair);
    if (!best || ev.score > best.bestEv.score) {
      best = { bestEv: ev, pair: item.pair, discardIdx: item.discardIdx };
    }
  }
  return { ...best.bestEv, pair: best.pair, discardIdx: best.discardIdx };
}

export function useSeotdaEngine(getChipBalance, emit, options = {}) {
  const seats = ref([]);
  const deck = ref([]);
  const street = ref('IDLE'); // IDLE | BETTING_1 | DISCARD_ONE | BETTING_FINAL | SHOWDOWN | FINISHED
  const roundNumber = ref(0);
  const currentBet = ref(0);
  const lastRaiseAmount = ref(BB);
  const activeTurnIdx = ref(-1);
  const dealerIdx = ref(0);
  const firstActorIdx = ref(-1);
  const handNumber = ref(0);
  const handStartBalance = ref(0);
  const isSettling = ref(false);

  const needsDiscardOne = ref(false);
  const discardedCardIndex = ref(-1);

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
  let lastSettledHandNo = 0;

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
    const tier =
      kind === 'RAISE' || kind === 'HALF' || kind === 'ALLIN' || amount >= 3000
        ? 'gold'
        : kind === 'CALL' || kind === 'PING' || amount >= 1000
          ? 'blue'
          : 'red';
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
      needsDiscardOne.value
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
      seatIndex: 0,
      name: '나 (PLAYER)',
      isHuman: true,
      isBot: false,
      isEmpty: false,
      avatar: '★',
      stack: startChips,
      cards: [],
      selectedCards: [],
      discardedCard: null,
      folded: false,
      acted: false,
      roundBet: 0,
      potContribution: 0,
      lastAction: '대기 중',
      handLabel: '',
      deltaText: '',
    };

    const botSlots = HOLDEM_BOTS.slice(0, currentBotCount).map((b, i) => ({
      id: b.id,
      seatIndex: i + 1,
      name: b.name,
      isHuman: false,
      isBot: true,
      isEmpty: false,
      style: b.style,
      avatar: b.avatar,
      stack: b.baseStack,
      cards: [],
      selectedCards: [],
      discardedCard: null,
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
      seatIndex: currentBotCount + 1 + idx,
      name: '빈 좌석',
      isHuman: false,
      isBot: false,
      isEmpty: true,
      avatar: '+',
      stack: 0,
      cards: [],
      selectedCards: [],
      discardedCard: null,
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
      w.lastAction = '대기 중';
    });

    syncHumanBalance();

    const me = humanSeat.value;
    const delta = (me?.stack ?? 0) - handStartBalance.value;
    if (me && delta !== 0) me.deltaText = `${delta > 0 ? '+' : ''}${delta.toLocaleString()}`;

    const winnerCards =
      revealAll && primaryWinner
        ? primaryWinner.selectedCards?.length === 2
          ? primaryWinner.selectedCards
          : primaryWinner.cards.slice(0, 2)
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
      const pair =
        s.selectedCards?.length === 2 ? s.selectedCards : getBestPairFromThree(s.cards).pair;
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
    if (needsDiscardOne.value) return;
    const idx = activeTurnIdx.value;
    if (idx < 0 || isSettling.value || street.value === 'FINISHED' || street.value === 'SHOWDOWN') {
      return;
    }
    const actor = seats.value[idx];
    if (!actor || actor.isHuman || actor.isEmpty) return;

    botTimer = setTimeout(() => {
      if (activeTurnIdx.value !== idx || isSettling.value || needsDiscardOne.value) return;
      const pair =
        actor.selectedCards?.length === 2 ? actor.selectedCards : getBestPairFromThree(actor.cards).pair;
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
    lastRaiseAmount.value = BB;

    for (const s of seats.value) {
      s.roundBet = 0;
      s.acted = s.isEmpty || s.folded || s.stack <= 0;
      if (!s.isEmpty && !s.folded && s.cards.length < 3 && deck.value.length > 0) {
        s.cards.push(deck.value.pop());
      }
      if (!s.isEmpty && !s.folded && s.isBot) {
        const best = getBestPairFromThree(s.cards);
        s.discardedCard = s.cards[best.discardIdx] || null;
        s.selectedCards = best.pair;
      }
    }

    roundNumber.value = 2;
    pushLog('3번째 패 배분 완료 · 3장 중 버릴 1장을 선택하세요');

    const humanPlayable = Boolean(
      humanSeat.value && !humanSeat.value.folded && !humanSeat.value.isEmpty,
    );
    if (humanPlayable) {
      discardedCardIndex.value = -1;
      needsDiscardOne.value = true;
      street.value = 'DISCARD_ONE';
      return;
    }

    startFinalBettingRound();
  }

  function startFinalBettingRound() {
    raiseCount = 0;
    currentBet.value = 0;
    lastRaiseAmount.value = BB;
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
      s.lastAction = '대기 중';
      pushLog(`${s.name} 체크`);
    } else if (type === 'CALL') {
      const need = Math.max(0, currentBet.value - (s.roundBet || 0));
      const pay = Math.min(s.stack, need);
      s.stack -= pay;
      s.roundBet = (s.roundBet || 0) + pay;
      s.potContribution = (s.potContribution || 0) + pay;
      s.acted = true;
      s.lastAction = '대기 중';
      if (s.isHuman && pay > 0) syncHumanBalance();
      if (pay > 0) spawnThrownChips(s.id, pay, 'CALL');
      pushLog(`${s.name} 콜 ${pay.toLocaleString()}`);
    } else if (type === 'PING' || type === 'DDADANG' || type === 'HALF' || type === 'ALLIN' || type === 'RAISE') {
      const maxBet = (s.roundBet || 0) + s.stack;
      let target = Number(raiseTo) || currentBet.value + PING_AMOUNT;
      if (type === 'PING') {
        target = Math.min(maxBet, Math.max(currentBet.value, 0) + PING_AMOUNT);
      } else if (type === 'DDADANG') {
        const base = Math.max(BB, Number(lastRaiseAmount.value || BB));
        target = Math.min(maxBet, Math.max(currentBet.value, 0) + base * 2);
      } else if (type === 'HALF') {
        const halfAmt = Math.max(BB, Math.floor(totalPot.value / 2));
        target = Math.min(maxBet, Math.max(currentBet.value, 0) + halfAmt);
      } else if (type === 'ALLIN') {
        target = maxBet;
      } else {
        target = Math.min(maxBet, Math.max(currentBet.value + BB, target));
      }

      const diff = Math.max(0, target - (s.roundBet || 0));
      s.stack -= diff;
      s.roundBet = target;
      s.potContribution = (s.potContribution || 0) + diff;
      if (target > currentBet.value) {
        lastRaiseAmount.value = Math.max(BB, target - currentBet.value);
        currentBet.value = target;
        raiseCount += 1;
        seats.value.forEach((other, oIdx) => {
          if (oIdx !== idx && !other.isEmpty && !other.folded && other.stack > 0) other.acted = false;
        });
      }
      s.acted = true;
      s.lastAction = '대기 중';
      if (s.isHuman && diff > 0) syncHumanBalance();
      if (diff > 0) spawnThrownChips(s.id, diff, type === 'ALLIN' ? 'ALLIN' : type === 'HALF' ? 'HALF' : 'RAISE');
      pushLog(`${s.name} ${type} ${target.toLocaleString()}`);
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

  // 3장 중 버릴 1장 확정 -> 남은 2장으로 자동 족보 갱신 후 최종 베팅 진입
  function discardOneCard(discardIdx) {
    const me = humanSeat.value;
    if (!me || !Array.isArray(me.cards) || me.cards.length < 3) return false;
    const idx =
      Number.isInteger(discardIdx) && discardIdx >= 0 && discardIdx < me.cards.length
        ? discardIdx
        : me.cards.length - 1;

    const removed = me.cards[idx];
    const remaining = getRemainingPairAfterDiscard(me.cards, idx);

    discardedCardIndex.value = idx;
    me.discardedCard = removed || null;
    me.selectedCards = remaining;
    me.cards = remaining;
    me.handLabel = evaluateSeotdaHand(remaining).name;
    needsDiscardOne.value = false;

    pushLog(`버린 패: ${removed?.label || removed?.short || '1장'} · 남은 2장 [${me.handLabel}]`);
    startFinalBettingRound();
    return true;
  }

  // 서버 table:state 동기화 핸들러
  function applyServerState(state, socketMeta = {}) {
    if (!state || !Array.isArray(state.seats)) return;
    const myUserId = String(socketMeta.userId ?? '');
    const mySocketId = String(socketMeta.socketId ?? '');

    seats.value = state.seats.map((s) => {
      const isMe =
        s.type === 'human' &&
        ((mySocketId && String(s.socketId) === mySocketId) ||
          (myUserId && String(s.userId) === myUserId));
      const cards = Array.isArray(s.cards) ? s.cards : [];
      return {
        id: isMe ? 'human' : `seat-${s.seatIndex}`,
        seatIndex: s.seatIndex,
        name: s.nickname || (s.isEmpty ? '빈 좌석' : 'PLAYER'),
        isHuman: isMe,
        isBot: s.type === 'bot',
        isEmpty: s.type === 'empty',
        disconnected: Boolean(s.disconnected),
        queuedForNextHand: Boolean(s.queuedForNextHand),
        avatar: s.avatar || (s.isEmpty ? '+' : '🎴'),
        stack: Number(s.stack || 0),
        cards,
        selectedCards: cards.slice(0, 2),
        discardedCard: s.discardedCard || null,
        folded: Boolean(s.folded),
        acted: Boolean(s.acted),
        roundBet: Number(s.roundBet || 0),
        potContribution: Number(s.potContribution || 0),
        lastAction: s.isBot ? '대기 중' : s.lastAction || '대기 중',
        handLabel: s.handLabel || '',
        deltaText: '',
      };
    });

    if (state.game) {
      street.value = state.game.phase || state.game.street || 'IDLE';
      roundNumber.value = Number(state.game.roundNumber || 0);
      currentBet.value = Number(state.game.currentBet || 0);
      lastRaiseAmount.value = Number(state.game.lastRaiseAmount || BB);
      activeTurnIdx.value = Number(state.game.activeTurnIdx ?? -1);
      firstActorIdx.value = Number(state.game.firstActorIdx ?? -1);
      handNumber.value = Number(state.handNo || 0);
      logs.value = Array.isArray(state.game.logs) ? state.game.logs : [];
      winnerShowcase.value = state.game.winnerShowcase || null;
      resultBanner.value = state.game.resultBanner || null;
      needsDiscardOne.value =
        street.value === 'DISCARD_ONE' &&
        Boolean(humanSeat.value && !humanSeat.value.folded && (humanSeat.value.cards?.length || 0) >= 3);

      const mySettle = (state.game.settlements || []).find(
        (item) =>
          (mySocketId && String(item.socketId) === mySocketId) ||
          (myUserId && String(item.userId) === myUserId),
      );
      if (mySettle && Number(mySettle.handNo) > lastSettledHandNo && Number(mySettle.delta) !== 0) {
        lastSettledHandNo = Number(mySettle.handNo);
        isSettling.value = true;
        emit('settle', {
          delta: Number(mySettle.delta),
          memo: `SEOTDA MULTI HAND #${mySettle.handNo}`,
          done: () => {
            isSettling.value = false;
          },
        });
      }
    }
  }

  function startHand(botCount) {
    clearTimers();
    thrownChips.value = [];
    potChipStacks.value = [];
    winnerShowcase.value = null;
    discardedCardIndex.value = -1;
    raiseCount = 0;

    if (typeof botCount === 'number' || seats.value.length === 0) {
      initSeats(botCount ?? currentBotCount);
    }

    for (const s of seats.value) {
      if (s.isEmpty) {
        s.cards = [];
        s.selectedCards = [];
        s.discardedCard = null;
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
      s.discardedCard = null;
      s.folded = s.stack <= 0;
      s.acted = s.folded;
      s.roundBet = 0;
      s.potContribution = 0;
      s.handLabel = '';
      s.deltaText = '';
      s.lastAction = '대기 중';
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
        s.lastAction = '대기 중';
        if (s.isHuman && paid > 0) syncHumanBalance();
        if (paid > 0) spawnThrownChips(s.id, paid, 'BLIND');
        s.cards = [deck.value.pop(), deck.value.pop()];
        s.selectedCards = [...s.cards];
      }
    }

    currentBet.value = 0;
    lastRaiseAmount.value = BB;
    const firstActor = findNextActor(dealer);
    firstActorIdx.value = firstActor;
    activeTurnIdx.value = firstActor;
    needsDiscardOne.value = false;
    pushLog(`--- 3장 섯다 핸드 #${handNumber.value} · 2장 배분 후 1차 베팅 ---`);

    if (firstActor === -1) {
      advanceAfterFirstBetting();
      return;
    }
    queueBotTurn();
  }

  function actHuman(type, mult = 2) {
    if (options.socket?.connected) {
      const me = humanSeat.value;
      const raiseTo =
        type === 'ALLIN'
          ? (me?.roundBet || 0) + Math.max(0, Number(me?.stack || 0))
          : type === 'DDADANG'
            ? (me?.roundBet || 0) + Math.max(BB, Number(lastRaiseAmount.value || BB)) * 2
            : type === 'HALF'
              ? (me?.roundBet || 0) + Math.max(BB, Math.floor(totalPot.value / 2))
              : type === 'PING'
                ? (me?.roundBet || 0) + PING_AMOUNT
                : 0;
      options.socket.emit('table:action', {
        roomId: options.roomId,
        type,
        raiseTo,
      });
      return;
    }

    if (!isHumanTurn.value) return;
    const idx = seats.value.findIndex((s) => s.isHuman);
    const me = seats.value[idx];
    if (!me) return;

    if (type === 'FOLD') return applyTurn(idx, 'FOLD');
    if (type === 'CHECK') return applyTurn(idx, 'CHECK');
    if (type === 'CALL') return applyTurn(idx, 'CALL');
    if (type === 'PING') return applyTurn(idx, 'PING');
    if (type === 'DDANDANG') return applyTurn(idx, 'DDADANG');
    if (type === 'HALF') return applyTurn(idx, 'HALF');
    if (type === 'ALLIN') return applyTurn(idx, 'ALLIN');
    if (type === 'RAISE') {
      if (mult === 'ALLIN') return applyTurn(idx, 'ALLIN');
      const base = Math.max(currentBet.value, BB);
      return applyTurn(idx, 'RAISE', (me.roundBet || 0) + Math.max(BB, Math.round(base * Number(mult || 2))));
    }
  }

  onBeforeUnmount(clearTimers);

  return {
    seats,
    street,
    roundNumber,
    currentBet,
    lastRaiseAmount,
    activeTurnIdx,
    dealerIdx,
    firstActorIdx,
    handNumber,
    isSettling,
    needsDiscardOne,
    discardedCardIndex,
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
    discardOneCard,
    applyServerState,
    actHuman,
    cleanup: clearTimers,
  };
}
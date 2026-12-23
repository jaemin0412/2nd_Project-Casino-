// src/three/rooms/holdem/useHoldemEngine.js
import { ref, computed, onBeforeUnmount } from 'vue';
import { createShuffledDeck, evaluateBestHand, estimateWinProbability } from './deckAndEval.js';
import { HOLDEM_BOTS, decideBotAction } from './botAi.js';
import { gameSfx } from '../../../utils/gameSfx.js';

const SB = 500;
const BB = 1000;
const MAX_RAISES_PER_STREET = 3;

export function useHoldemEngine(getChipBalance, emit, options = {}) {
  const seats = ref([]);
  const deck = ref([]);
  const communityCards = ref([]);
  const street = ref('IDLE'); // IDLE | PREFLOP | FLOP | TURN | RIVER | SHOWDOWN | FINISHED
  const roundNumber = ref(0);
  const currentBet = ref(0);
  const activeTurnIdx = ref(-1);
  const dealerIdx = ref(0);
  const firstActorIdx = ref(-1);
  const handNumber = ref(0);
  const handStartBalance = ref(0);
  const isSettling = ref(false);
  const resultBanner = ref(null);
  const winnerShowcase = ref(null);
  const logs = ref([]);
  const thrownChips = ref([]);
  const potChipStacks = ref([]);
  const isMultiplayer = () => Boolean(options?.isMultiplayer?.());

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
    if (me) {
      emit('sync-balance', Math.max(0, Number(me.stack || 0)));
    }
  };

  function getChipTier(amount, kind) {
    if (kind === 'RAISE' || amount >= 3000) return 'gold';
    if (kind === 'CALL' || amount >= 1000) return 'blue';
    return 'red';
  }

  function spawnThrownChips(fromSeatId, amount, kind = 'CALL') {
    if (!amount || amount <= 0) return;
    const id = chipSeq++;
    const tier = getChipTier(amount, kind);
    const baseDiscs = Math.max(1, Math.ceil(amount / 1000));
    const chipCount = Math.min(9, kind === 'RAISE' ? baseDiscs + 2 : baseDiscs);
    const stackCount = Math.min(8, kind === 'RAISE' ? Math.max(3, baseDiscs + 1) : Math.max(1, baseDiscs));

    thrownChips.value = [
      ...thrownChips.value,
      { id, fromSeatId, amount, kind, tier, chipCount },
    ];
    potChipStacks.value = [
      ...potChipStacks.value.slice(-18),
      { id, amount, kind, tier, stackCount },
    ];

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
    if (!me || me.folded || me.isEmpty || activeTurnIdx.value < 0 || isSettling.value) return false;
    return seats.value[activeTurnIdx.value]?.id === me.id;
  });

  const myHandEval = computed(() => {
    const me = humanSeat.value;
    if (!me || me.isEmpty || !me.cards?.length) return null;
    return evaluateBestHand(me.cards, communityCards.value);
  });

  const winProbability = computed(() => {
    const me = humanSeat.value;
    if (!me || me.isEmpty || me.folded || !Array.isArray(me.cards) || me.cards.length < 2) {
      return null;
    }
    if (street.value === 'IDLE' || street.value === 'FINISHED' || street.value === 'SHOWDOWN') {
      return null;
    }
    const boardSig = (communityCards.value || []).map((c) => c?.label || '').join(',');
    const mySig = me.cards.map((c) => c?.label || '').join(',');
    void boardSig;
    void mySig;

    const opponentsCount = seats.value.filter(
      (s) => !s.isEmpty && !s.isHuman && !s.folded,
    ).length;
    if (opponentsCount <= 0) return 100;

    return estimateWinProbability(me.cards, communityCards.value, opponentsCount, 140);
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
    if (me && delta !== 0) {
      me.deltaText = `${delta > 0 ? '+' : ''}${delta.toLocaleString()}`;
    }

    winnerShowcase.value = {
      winnerName: winners.map((w) => w.name).join(' & '),
      handLabel: primaryWinner?.handLabel || '폴드 승리',
      pot,
      cards: revealAll && primaryWinner ? primaryWinner.cards : [],
      delta,
    };

    resultBanner.value = {
      title: delta > 0 ? '🎉 축하합니다! 팟 획득' : delta < 0 ? '아쉬운 패배' : '무승부 / 변동 없음',
      subtitle: summary,
      delta,
    };

    // 3) finishWithWinner: 멀티플레이에서는 서버 settlements만 반영하도록 로컬 settle 차단
    if (delta !== 0 && !isMultiplayer()) {
      isSettling.value = true;
      emit('settle', {
        delta,
        memo: `HOLDEM ${delta > 0 ? 'WIN' : 'LOSE'}: ${summary}`,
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
    const ranked = alive
      .map((s) => {
        const ev = evaluateBestHand(s.cards, communityCards.value);
        s.handLabel = ev.name;
        return { seat: s, ev };
      })
      .sort((a, b) => b.ev.score - a.ev.score);

    const topScore = ranked[0].ev.score;
    const winners = ranked.filter((r) => r.ev.score === topScore).map((r) => r.seat);
    const pot = totalPot.value;
    const label = winners.map((w) => `${w.name} [${w.handLabel}]`).join(', ');
    pushLog(`쇼다운 승자: ${label} · 팟 ${pot.toLocaleString()}`);
    finishWithWinner(winners, pot, label, true);
  }

  // 2) queueBotTurn / nextStreet: 멀티플레이 중에는 로컬 타이머 차단
  function queueBotTurn() {
    clearTimeout(botTimer);
    if (isMultiplayer()) return;
    const idx = activeTurnIdx.value;
    if (idx < 0 || isSettling.value || street.value === 'FINISHED' || street.value === 'SHOWDOWN') {
      return;
    }
    const actor = seats.value[idx];
    if (!actor || actor.isHuman || actor.isEmpty) return;

    botTimer = setTimeout(() => {
      if (isMultiplayer() || activeTurnIdx.value !== idx || isSettling.value) return;
      const act = decideBotAction(actor, communityCards.value, currentBet.value, BB, {
        raiseCount,
        maxRaises: MAX_RAISES_PER_STREET,
      });
      applyTurn(idx, act.type, act.amount);
    }, 550);
  }

  function nextStreet() {
    clearTimers();
    raiseCount = 0;

    for (const s of seats.value) {
      s.roundBet = 0;
      s.acted = s.isEmpty || s.folded || s.stack <= 0;
    }
    currentBet.value = 0;

    if (street.value === 'PREFLOP') {
      street.value = 'FLOP';
      roundNumber.value = 2;
      communityCards.value = [deck.value.pop(), deck.value.pop(), deck.value.pop()];
      pushLog(`플랍 오픈: ${communityCards.value.map((c) => c.label).join(' ')}`);
    } else if (street.value === 'FLOP') {
      street.value = 'TURN';
      roundNumber.value = 3;
      const c = deck.value.pop();
      communityCards.value = [...communityCards.value, c];
      pushLog(`턴 오픈: ${c.label}`);
    } else if (street.value === 'TURN') {
      street.value = 'RIVER';
      roundNumber.value = 4;
      const c = deck.value.pop();
      communityCards.value = [...communityCards.value, c];
      pushLog(`리버 오픈: ${c.label}`);
    } else {
      showdown();
      return;
    }

    const activeActors = seats.value.filter((s) => !s.isEmpty && !s.folded && s.stack > 0).length;
    if (activeActors < 2) {
      streetTimer = setTimeout(nextStreet, 450);
      return;
    }

    const nextIdx = findNextActor(dealerIdx.value);
    firstActorIdx.value = nextIdx;
    if (nextIdx === -1) {
      nextStreet();
      return;
    }
    activeTurnIdx.value = nextIdx;
    queueBotTurn();
  }

  function applyTurn(idx, type, raiseTo = 0) {
    const s = seats.value[idx];
    if (!s || s.isEmpty || s.folded) return;

    if (type === 'FOLD') {
      s.folded = true;
      s.acted = true;
      s.lastAction = '폴드';
      gameSfx.action('FOLD');
      pushLog(`${s.name} 폴드`);
    } else if (type === 'CHECK') {
      s.acted = true;
      s.lastAction = '체크';
      gameSfx.action('CHECK');
      pushLog(`${s.name} 체크`);
    } else if (type === 'CALL') {
      const need = Math.max(0, currentBet.value - (s.roundBet || 0));
      const pay = Math.min(s.stack, need);
      s.stack -= pay;
      s.roundBet = (s.roundBet || 0) + pay;
      s.potContribution = (s.potContribution || 0) + pay;
      s.acted = true;
      s.lastAction = s.stack === 0 ? `ALL-IN ${pay.toLocaleString()}` : `콜 ${pay.toLocaleString()}`;
      gameSfx.action(s.stack === 0 ? 'ALL_IN' : 'CALL');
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
      s.lastAction = s.stack === 0 ? `ALL-IN ${target.toLocaleString()}` : `레이즈 ${target.toLocaleString()}`;
      if (s.isHuman && diff > 0) syncHumanBalance();
      if (diff > 0) spawnThrownChips(s.id, diff, 'RAISE');
      gameSfx.action(s.stack === 0 ? 'ALL_IN' : 'RAISE');
      pushLog(`${s.name} ${s.lastAction}`);
    }

    const alive = seats.value.filter((item) => !item.isEmpty && !item.folded);
    if (alive.length === 1) {
      clearTimers();
      const win = alive[0];
      const pot = totalPot.value;
      street.value = 'FINISHED';
      activeTurnIdx.value = -1;
      pushLog(`${win.name} 폴드 승리로 ${pot.toLocaleString()} 칩 획득`);
      finishWithWinner([win], pot, `${win.name} 승리`, false);
      gameSfx.potCollect();
      return;
    }

    const nextIdx = findNextActor(idx);
    if (nextIdx !== -1) {
      activeTurnIdx.value = nextIdx;
      queueBotTurn();
    } else {
      nextStreet();
    }
  }

  function startHand(botCount) {
    gameSfx.deal(2);
    clearTimers();
    thrownChips.value = [];
    potChipStacks.value = [];
    winnerShowcase.value = null;

    if (typeof botCount === 'number' || seats.value.length === 0) {
      initSeats(botCount ?? currentBotCount);
    }

    for (const s of seats.value) {
      if (s.isEmpty) {
        s.cards = [];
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
        s.stack = s.baseStack || 10000;
      }
      s.cards = [];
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
    raiseCount = 0;
    handStartBalance.value = humanSeat.value?.stack ?? 0;
    resultBanner.value = null;
    deck.value = createShuffledDeck();
    communityCards.value = [];
    street.value = 'PREFLOP';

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

    const activeOrder = [];
    for (let step = 1; step <= n; step++) {
      const idx = (dealer + step) % n;
      const s = seats.value[idx];
      if (!s.isEmpty && !s.folded) activeOrder.push(idx);
    }

    const postBlind = (seatIdx, blindAmt, labelText) => {
      const s = seats.value[seatIdx];
      const pay = Math.min(s.stack, blindAmt);
      s.stack -= pay;
      s.roundBet = pay;
      s.potContribution = pay;
      s.lastAction = `${labelText} ${pay.toLocaleString()}`;
      if (s.isHuman && pay > 0) syncHumanBalance();
      if (pay > 0) spawnThrownChips(s.id, pay, 'BLIND');
      return pay;
    };

    if (activeOrder.length === 2) {
      postBlind(activeOrder[0], SB, 'SB');
      postBlind(activeOrder[1], BB, 'BB');
      currentBet.value = BB;
    } else if (activeOrder.length > 2) {
      postBlind(activeOrder[0], SB, 'SB');
      postBlind(activeOrder[1], BB, 'BB');
      currentBet.value = BB;
    } else {
      currentBet.value = 0;
    }

    for (const s of seats.value) {
      if (!s.isEmpty && !s.folded) {
        s.cards = [deck.value.pop(), deck.value.pop()];
      }
    }

    const bbPos = activeOrder.length >= 2 ? activeOrder[1] : dealer;
    const firstActor = findNextActor(bbPos);
    firstActorIdx.value = firstActor;
    const leaderName = firstActor >= 0 ? seats.value[firstActor]?.name : '없음';
    pushLog(`--- 핸드 #${handNumber.value} (PREFLOP) · AI ${currentBotCount}명 · 선: ${leaderName} ---`);

    if (firstActor === -1) {
      nextStreet();
      return;
    }
    activeTurnIdx.value = firstActor;
    queueBotTurn();
  }

  function actHuman(type, mult = 2) {
    if (!isHumanTurn.value) return;
    const idx = seats.value.findIndex((s) => s.isHuman);
    const me = seats.value[idx];
    if (!me) return;
    if (type === 'RAISE') {
      if (mult === 'ALLIN') {
        const allInTarget = (me.roundBet || 0) + Math.max(0, Number(me.stack || 0));
        applyTurn(idx, 'RAISE', allInTarget);
        return;
      }
      const base = Math.max(currentBet.value, BB);
      const target = (me.roundBet || 0) + Math.max(BB, Math.round(base * Number(mult || 2)));
      applyTurn(idx, 'RAISE', target);
    } else {
      applyTurn(idx, type);
    }
  }

  onBeforeUnmount(clearTimers);

  return {
    seats,
    deck,
    communityCards,
    street,
    roundNumber,
    currentBet,
    activeTurnIdx,
    dealerIdx,
    firstActorIdx,
    handNumber,
    isSettling,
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
    winProbability,
    startHand,
    actHuman,
    cleanup: clearTimers,
    stopLocalTimers: clearTimers,
  };
}
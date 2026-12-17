// src/three/rooms/holdem/useHoldemEngine.js
import { ref, computed, onBeforeUnmount } from 'vue';
import { createShuffledDeck, evaluateBestHand } from './deckAndEval.js';
import { HOLDEM_BOTS, decideBotAction } from './botAi.js';

const SB = 500;
const BB = 1000;

export function useHoldemEngine(getChipBalance, emit) {
  const seats = ref([]);
  const deck = ref([]);
  const communityCards = ref([]);
  const street = ref('IDLE');
  const currentBet = ref(0);
  const activeTurnIdx = ref(-1);
  const handNumber = ref(0);
  const handStartBalance = ref(0);
  const isSettling = ref(false);
  const resultBanner = ref(null);
  const logs = ref([]);
  const thrownChips = ref([]);
  const potChipStacks = ref([]);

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

  function getChipTier(amount, kind) {
    if (kind === 'RAISE' || amount >= 3000) return 'gold';
    if (kind === 'CALL' || amount >= 1000) return 'blue';
    return 'red';
  }

  function spawnThrownChips(fromSeatId, amount, kind = 'CALL') {
    if (!amount || amount <= 0) return;
    const id = chipSeq++;
    const tier = getChipTier(amount, kind);
    const baseDisocs = Math.max(1, Math.ceil(amount / 1000));
    const chipCount = Math.min(9, kind === 'RAISE' ? baseDisocs + 2 : baseDisocs);
    const stackCount = Math.min(8, kind === 'RAISE' ? Math.max(3, baseDisocs + 1) : Math.max(1, baseDisocs));

    thrownChips.value = [
      ...thrownChips.value,
      {
        id,
        fromSeatId,
        amount,
        kind,
        tier,
        chipCount,
      },
    ];

    potChipStacks.value = [
      ...potChipStacks.value.slice(-18),
      {
        id,
        amount,
        kind,
        tier,
        stackCount,
      },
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
    if (!me || me.folded) return 0;
    return Math.max(0, Math.min(me.stack, currentBet.value - (me.roundBet || 0)));
  });
  const isHumanTurn = computed(() => {
    const me = humanSeat.value;
    if (!me || me.folded || activeTurnIdx.value < 0 || isSettling.value) return false;
    return seats.value[activeTurnIdx.value]?.id === me.id;
  });
  const myHandEval = computed(() => {
    const me = humanSeat.value;
    if (!me || !me.cards?.length) return null;
    return evaluateBestHand(me.cards, communityCards.value);
  });

  function initSeats() {
    const startChips = Math.max(0, Number(getChipBalance() || 0));
    seats.value = [
      {
        id: 'human',
        name: '나 (PLAYER)',
        isHuman: true,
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
      },
      ...HOLDEM_BOTS.map((b) => ({
        id: b.id,
        name: b.name,
        isHuman: false,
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
      })),
    ];
  }

  function payBlind(seat, amt, tag) {
    const paid = Math.min(seat.stack, amt);
    seat.stack -= paid;
    seat.roundBet = (seat.roundBet || 0) + paid;
    seat.potContribution = (seat.potContribution || 0) + paid;
    seat.lastAction = `${tag} ${paid.toLocaleString()}`;
    if (paid > 0) {
      spawnThrownChips(seat.id, paid, 'BLIND');
    }
  }

  function findNextActor(fromIdx) {
    const n = seats.value.length;
    for (let step = 1; step <= n; step++) {
      const idx = (fromIdx + step) % n;
      const s = seats.value[idx];
      if (!s.folded && s.stack > 0 && (!s.acted || s.roundBet < currentBet.value)) {
        return idx;
      }
    }
    return -1;
  }

  function settleHand(summary) {
    const me = humanSeat.value;
    const delta = (me?.stack ?? 0) - handStartBalance.value;
    if (me && delta !== 0) {
      me.deltaText = `${delta > 0 ? '+' : ''}${delta.toLocaleString()}`;
    }
    resultBanner.value = {
      title: delta > 0 ? 'WINNER · 팟 획득' : delta < 0 ? '아쉬운 패배' : '무승부 / 변동 없음',
      subtitle: summary,
      delta,
    };
    if (delta !== 0) {
      isSettling.value = true;
      emit('settle', {
        delta,
        memo: `HOLDEM ${delta > 0 ? 'WIN' : 'LOSE'}: ${summary}`,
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

    const alive = seats.value.filter((s) => !s.folded);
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
    const each = Math.floor(pot / winners.length);
    const rem = pot - each * winners.length;

    winners.forEach((w, i) => {
      const gained = each + (i === 0 ? rem : 0);
      w.stack += gained;
      w.lastAction = `WIN +${gained.toLocaleString()}`;
    });

    const label = winners.map((w) => `${w.name} [${w.handLabel}]`).join(', ');
    pushLog(`쇼다운 승자: ${label} · 팟 ${pot.toLocaleString()}`);
    settleHand(label);
  }

  function queueBotTurn() {
    clearTimeout(botTimer);
    const idx = activeTurnIdx.value;
    if (idx < 0 || isSettling.value || street.value === 'FINISHED' || street.value === 'SHOWDOWN') {
      return;
    }
    const actor = seats.value[idx];
    if (!actor || actor.isHuman) return;

    botTimer = setTimeout(() => {
      if (activeTurnIdx.value !== idx || isSettling.value) return;
      const act = decideBotAction(actor, communityCards.value, currentBet.value, BB);
      applyTurn(idx, act.type, act.amount);
    }, 550);
  }

  function nextStreet() {
    clearTimers();
    for (const s of seats.value) {
      s.roundBet = 0;
      s.acted = s.folded || s.stack <= 0;
    }
    currentBet.value = 0;

    if (street.value === 'PREFLOP') {
      street.value = 'FLOP';
      communityCards.value.push(deck.value.pop(), deck.value.pop(), deck.value.pop());
      pushLog(`플랍: ${communityCards.value.map((c) => c.label).join(' ')}`);
    } else if (street.value === 'FLOP') {
      street.value = 'TURN';
      communityCards.value.push(deck.value.pop());
      pushLog(`턴: ${communityCards.value[3].label}`);
    } else if (street.value === 'TURN') {
      street.value = 'RIVER';
      communityCards.value.push(deck.value.pop());
      pushLog(`리버: ${communityCards.value[4].label}`);
    } else {
      showdown();
      return;
    }

    const activeActors = seats.value.filter((s) => !s.folded && s.stack > 0).length;
    if (activeActors < 2) {
      streetTimer = setTimeout(nextStreet, 450);
      return;
    }

    const nextIdx = findNextActor(0);
    if (nextIdx === -1) {
      nextStreet();
      return;
    }
    activeTurnIdx.value = nextIdx;
    queueBotTurn();
  }

  function applyTurn(idx, type, raiseTo = 0) {
    const s = seats.value[idx];
    if (!s || s.folded) return;

    if (type === 'FOLD') {
      s.folded = true;
      s.acted = true;
      s.lastAction = '폴드';
      pushLog(`${s.name} 폴드`);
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
      s.lastAction = s.stack === 0 ? `ALL-IN ${pay.toLocaleString()}` : `콜 ${pay.toLocaleString()}`;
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
        seats.value.forEach((other, oIdx) => {
          if (oIdx !== idx && !other.folded && other.stack > 0) other.acted = false;
        });
      }
      s.acted = true;
      s.lastAction = s.stack === 0 ? `ALL-IN ${target.toLocaleString()}` : `레이즈 ${target.toLocaleString()}`;
      if (diff > 0) spawnThrownChips(s.id, diff, 'RAISE');
      pushLog(`${s.name} ${s.lastAction}`);
    }

    const alive = seats.value.filter((item) => !item.folded);
    if (alive.length === 1) {
      clearTimers();
      const win = alive[0];
      const pot = totalPot.value;
      win.stack += pot;
      win.lastAction = `WIN +${pot.toLocaleString()}`;
      street.value = 'FINISHED';
      activeTurnIdx.value = -1;
      pushLog(`${win.name} 폴드 승리로 ${pot.toLocaleString()} 칩 획득`);
      settleHand(`${win.name} 승리`);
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

  function startHand() {
    clearTimers();
    thrownChips.value = [];
    potChipStacks.value = [];
    if (seats.value.length === 0) initSeats();

    for (const s of seats.value) {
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

    if (seats.value.filter((s) => !s.folded).length < 2) {
      resultBanner.value = { title: '칩 부족', subtitle: '플레이할 칩이 부족합니다.', delta: 0 };
      street.value = 'FINISHED';
      return;
    }

    handNumber.value += 1;
    handStartBalance.value = humanSeat.value?.stack ?? 0;
    resultBanner.value = null;
    deck.value = createShuffledDeck();
    communityCards.value = [];
    street.value = 'PREFLOP';

    const dealer = (handNumber.value - 1) % seats.value.length;
    const sb = seats.value[(dealer + 1) % seats.value.length];
    const bb = seats.value[(dealer + 2) % seats.value.length];
    if (sb && !sb.folded) payBlind(sb, SB, 'SB');
    if (bb && !bb.folded) payBlind(bb, BB, 'BB');
    currentBet.value = BB;

    for (const s of seats.value) {
      if (!s.folded) s.cards = [deck.value.pop(), deck.value.pop()];
    }

    pushLog(`--- 핸드 #${handNumber.value} 시작 · 블라인드(SB ${SB} / BB ${BB}) 팟 적립 ---`);
    const firstActor = findNextActor((dealer + 2) % seats.value.length);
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
    if (type === 'RAISE') {
      const base = Math.max(currentBet.value, BB);
      const target = (me.roundBet || 0) + Math.max(BB, Math.round(base * mult));
      applyTurn(idx, 'RAISE', target);
    } else {
      applyTurn(idx, type);
    }
  }

  onBeforeUnmount(clearTimers);

  return {
    seats,
    communityCards,
    street,
    currentBet,
    activeTurnIdx,
    handNumber,
    isSettling,
    resultBanner,
    logs,
    thrownChips,
    potChipStacks,
    totalPot,
    humanSeat,
    callAmount,
    isHumanTurn,
    myHandEval,
    startHand,
    actHuman,
    cleanup: clearTimers,
  };
}
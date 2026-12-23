<!-- src/three/rooms/holdem/HoldemGameView.vue -->
<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { isRedSuit } from './deckAndEval.js';
import { useHoldemEngine } from './useHoldemEngine.js';
import { useRoomGuards } from './useRoomGuards.js';
import HoldemSeatCard from './HoldemSeatCard.vue';
import HoldemActionDock from './HoldemActionDock.vue';
import HoldemRulesModal from './HoldemRulesModal.vue';
import SevenCardGameView from './SevenCardGameView.vue';
import SeotdaGameView from './SeotdaGameView.vue';

const props = defineProps({
  chipBalance: { type: Number, default: 0 },
  initialVariant: { type: String, default: 'HOLDEM' }, // 'HOLDEM' | 'SEVEN_CARD' | 'SEOTDA'
  roomId: { type: String, default: 'holdem-room-1' },
  socket: { type: Object, default: null },
  user: { type: Object, default: null },
});

const emit = defineEmits(['settle', 'sync-balance', 'exit', 'change-mode']);

const {
  roomNotice,
  waitingPlayers,
  viewerWaiting,
  handLocked,
  notifyRoomLock,
  syncQueueAndLock,
  bindGuardSocket,
} = useRoomGuards(() => props.socket);

function normalizeVariant(val) {
  const upper = String(val || 'HOLDEM').toUpperCase();
  if (upper === 'SEOTDA' || upper === '섯다') return 'SEOTDA';
  if (upper === 'SEVEN_CARD' || upper === 'SEVENCARD' || upper === '세븐포커') return 'SEVEN_CARD';
  return 'HOLDEM';
}

const pokerVariant = ref(normalizeVariant(props.initialVariant));
const baseRoomId = computed(() =>
  String(props.roomId || 'holdem-room-1').replace(/:(HOLDEM|SEOTDA|SEVEN_CARD)$/i, ''),
);
const scopedRoomId = computed(() => `${baseRoomId.value}:HOLDEM`);
const showHandGuide = ref(false);
const showRules = ref(false);
const selectedBotCount = ref(1);
const autoNextHand = ref(false);
const displayBalance = ref(Math.max(0, Number(props.chipBalance || 0)));
const serverTotalPot = ref(null);
const isSitting = ref(false);
const isStartingHand = ref(false);

let autoNextTimer = null;
let isRevertingVariant = false;
let lastSettledHandNo = 0;
let lastSeenHandNo = -1;
let hasInitialSync = false;
const prevRoundBets = new Map();

watch(
  () => props.chipBalance,
  (val) => {
    displayBalance.value = Math.max(0, Number(val || 0));
  },
);

watch(
  () => props.initialVariant,
  (val) => {
    const next = normalizeVariant(val);
    if (next !== pokerVariant.value) pokerVariant.value = next;
  },
);

const BB = 1000;

const HAND_RANKINGS = [
  { rank: 1, cat: 8, name: '로열 스트레이트 플러시', desc: '같은 무늬의 A, K, Q, J, 10' },
  { rank: 2, cat: 8, name: '스트레이트 플러시', desc: '같은 무늬로 이어지는 연속된 5장' },
  { rank: 3, cat: 7, name: '포카드', desc: '동일한 숫자의 카드 4장' },
  { rank: 4, cat: 6, name: '풀하우스', desc: '트리플(3장) + 원페어(2장)' },
  { rank: 5, cat: 5, name: '플러시', desc: '숫자 순서와 무관하게 같은 무늬 5장' },
  { rank: 6, cat: 4, name: '스트레이트', desc: '무늬와 무관하게 이어지는 연속 5장 (A-2-3-4-5 포함)' },
  { rank: 7, cat: 3, name: '트리플', desc: '동일한 숫자의 카드 3장' },
  { rank: 8, cat: 2, name: '투페어', desc: '서로 다른 숫자 페어 2쌍' },
  { rank: 9, cat: 1, name: '원페어', desc: '동일한 숫자의 카드 2장' },
  { rank: 10, cat: 0, name: '하이카드', desc: '메이드 족보가 없을 때 가장 높은 카드' },
];

const {
  seats,
  communityCards,
  street,
  roundNumber,
  currentBet,
  activeTurnIdx,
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
  cleanup,
} = useHoldemEngine(
  () => displayBalance.value,
  (eventName, payload) => {
    if (eventName === 'sync-balance') {
      displayBalance.value = Math.max(0, Number(payload || 0));
      emit('sync-balance', displayBalance.value);
      return;
    }
    emit(eventName, payload);
  },
  { isMultiplayer: () => Boolean(props.socket?.connected) },
);

const effectiveTotalPot = computed(() =>
  props.socket?.connected && typeof serverTotalPot.value === 'number'
    ? serverTotalPot.value
    : Number(totalPot.value || 0),
);

const isHandInProgress = computed(() => {
  const s = String(street.value || 'IDLE').toUpperCase();
  return !['IDLE', 'WAITING', 'SHOWDOWN', 'FINISHED', 'ENDED'].includes(s);
});

watch(pokerVariant, (next, prev) => {
  if (isRevertingVariant) {
    isRevertingVariant = false;
    return;
  }
  if (next === prev) return;
  if (isHandInProgress.value) {
    isRevertingVariant = true;
    pokerVariant.value = prev || 'HOLDEM';
    notifyRoomLock('라운드 진행 중에는 게임 모드를 변경할 수 없습니다.');
    return;
  }
  clearTimeout(autoNextTimer);
  if (prev === 'HOLDEM' && props.socket) {
    props.socket.off('table:state', handleTableState);
    if (props.socket.connected) {
      props.socket.emit('room:leave', {
        roomId: scopedRoomId.value,
        userId: getUserId(),
      });
    }
  }
  if (next === 'HOLDEM' && props.socket) {
    hasInitialSync = false;
    lastSeenHandNo = -1;
    prevRoundBets.clear();
    serverTotalPot.value = null;
    bindSocketSync();
  }
  const modeCode = next === 'SEOTDA' ? 'seotda' : next === 'SEVEN_CARD' ? 'sevencard' : 'holdem';
  emit('change-mode', modeCode);
});

const dedupedSeats = computed(() => {
  const byIdx = new Map();
  (seats.value || []).forEach((s, fallbackIdx) => {
    const idx = Number.isInteger(s?.seatIndex) ? s.seatIndex : fallbackIdx;
    if (!byIdx.has(idx)) {
      byIdx.set(idx, { ...s, seatIndex: idx });
    }
  });
  return Array.from(byIdx.values()).sort((a, b) => a.seatIndex - b.seatIndex);
});

const opponentSeats = computed(() => dedupedSeats.value.filter((s) => !s.isHuman));
const leftBots = computed(() => opponentSeats.value.slice(0, 2));
const rightBots = computed(() => opponentSeats.value.slice(2, 5));

const currentTurnName = computed(() => {
  const active = dedupedSeats.value.find((s) => s.seatIndex === activeTurnIdx.value);
  return active?.name || '대기/정산';
});
const firstActorName = computed(() => {
  const first = dedupedSeats.value.find((s) => s.seatIndex === firstActorIdx.value);
  return first?.name || '-';
});

const expectedPotAfterCall = computed(() => {
  const basePot = Number(effectiveTotalPot.value || 0);
  const need = Number(callAmount.value || 0);
  return basePot + (isHumanTurn.value ? need : 0);
});

function getUserId() {
  return props.user?.userId ?? props.user?.id ?? props.socket?.id ?? null;
}

function emitWithAck(eventName, payload, timeoutMs = 4500) {
  return new Promise((resolve) => {
    if (!props.socket?.connected) {
      resolve({ ok: false, reason: '소켓 연결이 끊어져 있습니다.' });
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, reason: '서버 응답 시간이 초과되었습니다.' });
    }, timeoutMs);

    props.socket.emit(eventName, payload, (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(res || { ok: false, reason: '서버 응답이 비어 있습니다.' });
    });
  });
}

async function sitFirstAvailableSeat() {
  if (isSitting.value || !props.socket?.connected) return { ok: false };
  const target =
    dedupedSeats.value.find((s) => s.isEmpty) ||
    dedupedSeats.value.find((s) => s.isBot);
  if (!target) {
    notifyRoomLock('착석 가능한 빈 좌석이 없습니다.');
    return { ok: false };
  }

  isSitting.value = true;
  try {
    const res = await emitWithAck('table:sit', {
      roomId: scopedRoomId.value,
      seatIndex: target.seatIndex,
      userId: getUserId(),
      nickname: props.user?.nickname || 'PLAYER',
      avatar: '★',
      stack: Number(displayBalance.value || 0),
      gameType: 'HOLDEM',
      aiCount: Number(selectedBotCount.value),
      replaceBot: true,
      autoStart: false,
    });
    if (!res?.ok) {
      notifyRoomLock(res?.reason || res?.message || '좌석 착석에 실패했습니다.');
      return { ok: false };
    }
    if (res?.queuedForNextHand) {
      notifyRoomLock('대기중... 다음 라운드부터 입장합니다.');
    }
    return res;
  } finally {
    isSitting.value = false;
  }
}

async function onStartOrNextHand() {
  clearTimeout(autoNextTimer);
  if (isStartingHand.value) return;

  if (props.socket?.connected) {
    isStartingHand.value = true;
    try {
      if (!humanSeat.value) {
        const sitRes = await sitFirstAvailableSeat();
        if (!sitRes?.ok || sitRes?.queuedForNextHand) return;
      }
      const res = await emitWithAck('table:start', {
        roomId: scopedRoomId.value,
        gameType: 'HOLDEM',
        aiCount: Number(selectedBotCount.value),
      });
      if (!res?.ok) {
        const msg = res?.reason || res?.message || '핸드를 시작할 수 없습니다.';
        notifyRoomLock(msg);
        console.warn('[HOLDEM] 핸드 시작 대기:', msg);
      }
    } finally {
      isStartingHand.value = false;
    }
    return;
  }

  startHand(Number(selectedBotCount.value));
}

watch(
  () => resultBanner.value,
  (banner) => {
    clearTimeout(autoNextTimer);
    if (!banner || !autoNextHand.value || isSettling.value) return;
    autoNextTimer = setTimeout(() => {
      if (!isSettling.value && !isStartingHand.value && resultBanner.value && pokerVariant.value === 'HOLDEM') {
        onStartOrNextHand();
      }
    }, 1800);
  },
);

async function onSitSeat(seat) {
  if (isSitting.value || !props.socket?.connected) return;
  const seatIndex = Number.isInteger(seat?.seatIndex)
    ? seat.seatIndex
    : dedupedSeats.value.findIndex((s) => s.id === seat?.id);
  if (seatIndex < 0) return;

  isSitting.value = true;
  try {
    const res = await emitWithAck('table:sit', {
      roomId: scopedRoomId.value,
      seatIndex,
      userId: getUserId(),
      nickname: props.user?.nickname || 'PLAYER',
      avatar: '★',
      stack: Number(displayBalance.value || 0),
      gameType: 'HOLDEM',
      aiCount: Number(selectedBotCount.value),
      replaceBot: true,
      autoStart: false,
    });
    if (!res?.ok) {
      notifyRoomLock(res?.reason || res?.message || '라운드 진행 중에는 좌석을 이동할 수 없습니다.');
      return;
    }
    if (res?.queuedForNextHand) {
      notifyRoomLock('대기중... 다음 라운드부터 입장합니다.');
    }
  } finally {
    isSitting.value = false;
  }
}

async function onChangeBotCount() {
  if (props.socket?.connected) {
    const res = await emitWithAck('table:setAiCount', {
      roomId: scopedRoomId.value,
      aiCount: Number(selectedBotCount.value),
    });
    if (!res?.ok) {
      if (typeof res?.aiCount === 'number') selectedBotCount.value = res.aiCount;
      notifyRoomLock(res?.reason || res?.message || '봇 추가/제거는 라운드 시작 전에만 가능합니다.');
      return;
    }
    if (typeof res.aiCount === 'number') {
      selectedBotCount.value = res.aiCount;
    }
    return;
  }
  startHand(Number(selectedBotCount.value));
}

function onTableAction(type, mult = 2) {
  if (!props.socket?.connected) {
    actHuman(type, mult);
    return;
  }
  const me = humanSeat.value;
  const raiseTo =
    type === 'RAISE'
      ? mult === 'ALLIN'
        ? Number(me?.roundBet || 0) + Number(me?.stack || 0)
        : Number(me?.roundBet || 0) +
          Math.max(BB, Math.round(Math.max(Number(currentBet.value || 0), BB) * Number(mult || 2)))
      : 0;

  props.socket.emit('table:action', { roomId: scopedRoomId.value, type, raiseTo }, (res) => {
    if (!res?.ok && res?.reason) {
      notifyRoomLock(res.reason);
      console.warn('[HOLDEM] 액션 거부:', res.reason);
    }
  });
}

function onExit() {
  clearTimeout(autoNextTimer);
  if (pokerVariant.value === 'HOLDEM' && props.socket?.connected) {
    props.socket.emit('room:leave', {
      roomId: scopedRoomId.value,
      userId: getUserId(),
    });
  }
  cleanup();
  emit('exit');
}

function handleKeydown(e) {
  if (pokerVariant.value !== 'HOLDEM') return;
  const tag = e.target?.tagName?.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
    return;
  }
  if (showRules.value || showHandGuide.value) {
    if (e.key === 'Escape') {
      showRules.value = false;
      showHandGuide.value = false;
    }
    return;
  }

  const key = e.key.toLowerCase();
  if (e.code === 'Space' && resultBanner.value && !isSettling.value && !isStartingHand.value) {
    e.preventDefault();
    onStartOrNextHand();
    return;
  }

  if (!isHumanTurn.value) return;

  if (key === 'f') {
    e.preventDefault();
    onTableAction('FOLD');
  } else if (key === 'c') {
    e.preventDefault();
    if (callAmount.value > 0) {
      onTableAction('CALL');
    } else {
      onTableAction('CHECK');
    }
  } else if (key === 'r') {
    e.preventDefault();
    onTableAction('RAISE', 2);
  }
}

function resolveMySettlement(settlements = [], mySeatIndex = -1) {
  const myUserId = String(getUserId() ?? '');
  const mySocketId = String(props.socket?.id ?? '');
  const myNickname = String(props.user?.nickname ?? '');

  return (Array.isArray(settlements) ? settlements : []).find((item) => {
    if (!item) return false;
    if (mySocketId && item.socketId && String(item.socketId) === mySocketId) return true;
    if (myUserId && item.userId && String(item.userId) === myUserId) return true;
    if (mySeatIndex >= 0 && Number.isInteger(item.seatIndex) && item.seatIndex === mySeatIndex) {
      return true;
    }
    if (myNickname && item.nickname && String(item.nickname) === myNickname) return true;
    return false;
  });
}

function pushThrownChips(fromSeatId, amount, kind = 'CALL') {
  const amt = Number(amount || 0);
  if (!fromSeatId || amt <= 0) return;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const chipCount = Math.min(5, Math.max(2, Math.ceil(amt / 1000)));
  thrownChips.value.push({ id, fromSeatId, amount: amt, kind, chipCount });
  setTimeout(() => {
    thrownChips.value = thrownChips.value.filter((item) => item.id !== id);
  }, 700);
}

function handleTableState(state) {
  if (!state || state.roomId !== scopedRoomId.value || !Array.isArray(state.seats)) return;
  const incomingVariant = normalizeVariant(state.gameType);
  if (incomingVariant !== 'HOLDEM') return;

  syncQueueAndLock(state);

  if (typeof state.totalPot === 'number') {
    serverTotalPot.value = Number(state.totalPot);
  }
  if (typeof state.aiCount === 'number') {
    selectedBotCount.value = state.aiCount;
  }

  const incomingHandNo = Number(state.handNo || 0);
  if (incomingHandNo !== lastSeenHandNo) {
    prevRoundBets.clear();
    lastSeenHandNo = incomingHandNo;
  }

  const isFirstSync = !hasInitialSync;
  hasInitialSync = true;

  const myUserId = String(getUserId() ?? '');
  const mySocketId = String(props.socket?.id ?? '');

  state.seats.forEach((s) => {
    const key = `${incomingHandNo}:${s.seatIndex}`;
    const prevBet = Number(prevRoundBets.get(key) ?? 0);
    const nextBet = Number(s.roundBet || 0);
    if (!isFirstSync && nextBet > prevBet && !s.isEmpty && s.type !== 'empty') {
      const isMe =
        s.type === 'human' &&
        ((mySocketId && String(s.socketId) === mySocketId) ||
          (myUserId && String(s.userId) === myUserId));
      const kind = String(s.lastAction || '').toUpperCase().includes('RAISE') ? 'RAISE' : 'CALL';
      pushThrownChips(isMe ? 'human' : `bot-${s.seatIndex}`, nextBet - prevBet, kind);
    }
    prevRoundBets.set(key, nextBet);
  });

  seats.value = state.seats.map((s) => {
    const isMe =
      s.type === 'human' &&
      ((mySocketId && String(s.socketId) === mySocketId) ||
        (myUserId && String(s.userId) === myUserId));
    return {
      id: isMe ? 'human' : `seat-${s.seatIndex}`,
      seatIndex: s.seatIndex,
      name: s.nickname || (s.isEmpty ? '빈 좌석' : 'PLAYER'),
      isHuman: isMe,
      isBot: s.type === 'bot',
      isEmpty: s.type === 'empty',
      disconnected: Boolean(s.disconnected),
      queuedForNextHand: Boolean(s.queuedForNextHand),
      avatar: s.avatar || (s.isEmpty ? '+' : '★'),
      stack: Number(s.stack || 0),
      cards: Array.isArray(s.cards) ? s.cards : [],
      folded: Boolean(s.folded),
      acted: Boolean(s.acted),
      roundBet: Number(s.roundBet || 0),
      potContribution: Number(s.potContribution || 0),
      lastAction: s.lastAction || (s.isEmpty ? '빈 좌석' : '대기 중'),
      handLabel: s.handLabel || '',
      deltaText: '',
    };
  });

  if (state.game) {
    street.value = state.game.street || 'IDLE';
    roundNumber.value = Number(state.game.roundNumber || 0);
    currentBet.value = Number(state.game.currentBet || 0);
    activeTurnIdx.value = Number(state.game.activeTurnIdx ?? -1);
    firstActorIdx.value = Number(state.game.firstActorIdx ?? -1);
    handNumber.value = incomingHandNo;
    communityCards.value = Array.isArray(state.game.communityCards) ? state.game.communityCards : [];
    logs.value = Array.isArray(state.game.logs) ? state.game.logs : [];
    winnerShowcase.value = state.game.winnerShowcase || null;

    const mySeat = seats.value.find((s) => s.isHuman);
    const mySettle = resolveMySettlement(state.game.settlements, mySeat?.seatIndex ?? -1);
    const rawBanner = state.game.resultBanner || null;
    const settledDelta = Number(mySettle?.delta ?? rawBanner?.delta ?? 0);

    resultBanner.value = rawBanner
      ? {
          ...rawBanner,
          delta: settledDelta,
        }
      : null;

    const settleHandNo = Number(state.handNo || mySettle?.handNo || 0);
    if (isFirstSync && ['SHOWDOWN', 'FINISHED', 'ENDED'].includes(String(street.value).toUpperCase())) {
      lastSettledHandNo = Math.max(lastSettledHandNo, settleHandNo);
    } else if (mySettle && settleHandNo > lastSettledHandNo && settledDelta !== 0) {
      lastSettledHandNo = settleHandNo;
      emit('settle', {
        delta: settledDelta,
        memo: `MULTI HAND #${settleHandNo}`,
      });
    }
  }
}

function bindSocketSync() {
  if (!props.socket || pokerVariant.value !== 'HOLDEM') return;
  props.socket.off('table:state', handleTableState);
  props.socket.on('table:state', handleTableState);
  bindGuardSocket();

  if (props.socket.connected) {
    props.socket.emit('room:join', {
      roomId: scopedRoomId.value,
      gameType: 'HOLDEM',
      aiCount: Number(selectedBotCount.value),
      user: {
        userId: getUserId(),
        nickname: props.user?.nickname || 'PLAYER',
      },
    });
    props.socket.emit('table:sync', {
      roomId: scopedRoomId.value,
      gameType: 'HOLDEM',
      aiCount: Number(selectedBotCount.value),
    });
  }
}

watch(
  () => props.socket,
  (nextSock, prevSock) => {
    if (prevSock) {
      prevSock.off('connect', bindSocketSync);
      prevSock.off('table:state', handleTableState);
    }
    if (nextSock) {
      nextSock.off('connect', bindSocketSync);
      nextSock.on('connect', bindSocketSync);
      if (pokerVariant.value === 'HOLDEM') {
        hasInitialSync = false;
        bindSocketSync();
      }
    }
  },
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  if (props.socket) {
    props.socket.off('connect', bindSocketSync);
    props.socket.on('connect', bindSocketSync);
    if (pokerVariant.value === 'HOLDEM') {
      bindSocketSync();
    }
  } else if (pokerVariant.value === 'HOLDEM') {
    startHand(Number(selectedBotCount.value));
  }
});

onBeforeUnmount(() => {
  clearTimeout(autoNextTimer);
  window.removeEventListener('keydown', handleKeydown);
  if (props.socket) {
    props.socket.off('connect', bindSocketSync);
    props.socket.off('table:state', handleTableState);
  }
  cleanup();
});
</script>

<template>
  <SevenCardGameView
    v-if="pokerVariant === 'SEVEN_CARD'"
    :chip-balance="displayBalance"
    :room-id="baseRoomId"
    :socket="props.socket"
    :user="props.user"
    @settle="(payload) => emit('settle', payload)"
    @sync-balance="(val) => { displayBalance = Math.max(0, Number(val || 0)); emit('sync-balance', displayBalance); }"
    @change-mode="(m) => { pokerVariant = normalizeVariant(m); }"
    @exit="onExit"
  />
  <SeotdaGameView
    v-else-if="pokerVariant === 'SEOTDA'"
    :mode="'seotda'"
    :chip-balance="displayBalance"
    :room-id="baseRoomId"
    :socket="props.socket"
    :user="props.user"
    @settle="(payload) => emit('settle', payload)"
    @sync-balance="(val) => { displayBalance = Math.max(0, Number(val || 0)); emit('sync-balance', displayBalance); }"
    @change-mode="(m) => { pokerVariant = normalizeVariant(m); }"
    @exit="onExit"
  />

  <div v-else class="holdem-view">
    <transition name="toast-fade">
      <div v-if="roomNotice" class="room-lock-toast" role="alert">{{ roomNotice }}</div>
    </transition>
    <div v-if="viewerWaiting" class="viewer-waiting-banner">
      대기중... 다음 라운드부터 입장합니다. (AI 만석 시 라운드 종료 후 자동 교체)
    </div>
    <div v-if="waitingPlayers.length" class="waiting-queue-bar">
      <span class="waiting-queue-title">다음 라운드 대기</span>
      <span v-for="w in waitingPlayers" :key="w.userId" class="waiting-queue-chip">
        {{ w.nickname }} · {{ w.status || '대기중...' }}
      </span>
    </div>
    <header class="top">
      <div class="left">
        <div class="title-col">
          <span class="tag">HOLD'EM POKER</span>
          <select
            v-model="pokerVariant"
            class="mode-dropdown"
            aria-label="포커 게임 모드 선택"
            :disabled="isHandInProgress || handLocked"
          >
            <option value="HOLDEM">텍사스 홀덤</option>
            <option value="SEVEN_CARD">세븐 포커</option>
            <option value="SEOTDA">섯다🎴</option>
          </select>
        </div>
        <span class="round-pill">ROUND {{ roundNumber }}/4 · {{ street }}</span>
        <span class="meta">HAND #{{ handNumber }}</span>
        <span class="turn-info">
          턴: <strong>{{ currentTurnName }}</strong> · 선: <strong>{{ firstActorName }}</strong>
        </span>
      </div>

      <div class="right">
        <label class="ai-select-wrap">
          <span>AI</span>
          <select v-model.number="selectedBotCount" @change="onChangeBotCount">
            <option :value="0">0명</option>
            <option :value="1">1명</option>
            <option :value="2">2명</option>
            <option :value="3">3명</option>
            <option :value="4">4명</option>
          </select>
        </label>
        <label class="auto-toggle" title="핸드 종료 후 1.8초 뒤 자동으로 다음 핸드를 시작합니다">
          <input v-model="autoNextHand" type="checkbox" />
          <span>자동 다음 핸드</span>
        </label>
        <span class="bal">보유 칩: <strong>{{ Number(displayBalance || 0).toLocaleString() }}</strong></span>
        <button class="guide-btn" @click="showHandGuide = true">📖 족보 보기</button>
        <button class="rules-btn" @click="showRules = true">📜 게임 룰</button>
        <button class="exit" @click="onExit">✕ 나가기</button>
      </div>
    </header>

    <main class="stage">
      <div class="col">
        <HoldemSeatCard
          v-for="s in leftBots"
          :key="s.id"
          :seat="s"
          :is-turn="s.seatIndex === activeTurnIdx"
          :is-first="s.seatIndex === firstActorIdx"
          :reveal-cards="street === 'SHOWDOWN'"
          @sit="onSitSeat"
        />
      </div>

      <section class="felt">
        <div class="pot-box">
          <div class="pot-row">
            <span class="pot-label">Total</span>
            <span class="pot-val">{{ effectiveTotalPot.toLocaleString() }} 칩</span>
          </div>
          <div class="pot-row sub">
            <span class="pot-label">Call</span>
            <span class="pot-call">{{ currentBet.toLocaleString() }} 칩</span>
          </div>
          <div class="pot-row sub">
            <span class="pot-label">선(FIRST)</span>
            <span class="pot-first">{{ firstActorName }}</span>
          </div>
          <div class="pot-row sub">
            <span class="pot-label">예상 팟</span>
            <span class="pot-expected">{{ expectedPotAfterCall.toLocaleString() }} 칩</span>
          </div>
        </div>

        <div class="pot-chips-area">
          <div class="tower-group">
            <div v-for="tIdx in 2" :key="tIdx" class="chip-tower">
              <span
                v-for="n in Math.min(9, Math.max(2, Math.floor(effectiveTotalPot / 1500) + tIdx))"
                :key="n"
                class="tower-disc"
                :class="tIdx === 1 ? 'emerald' : 'crimson'"
                :style="{
                  transform: `translateY(${-(n - 1) * 4}px)`,
                  zIndex: n,
                }"
              />
            </div>
          </div>

          <div class="coin-cluster">
            <div class="chip-coin red" :title="`POT ${effectiveTotalPot.toLocaleString()}`">
              <span>100</span>
            </div>
            <div class="chip-coin teal">
              <span>1K</span>
            </div>
            <div class="chip-coin dark">
              <span>10</span>
            </div>
            <div v-if="potChipStacks.length > 0" class="chip-coin gold">
              <span>+{{ potChipStacks.length }}</span>
            </div>
          </div>
        </div>

        <div
          v-for="tc in thrownChips"
          :key="tc.id"
          class="thrown-chip-burst"
          :class="[`from-${tc.fromSeatId}`, String(tc.kind || 'CALL').toLowerCase()]"
        >
          <span
            v-for="n in tc.chipCount"
            :key="n"
            class="burst-disc"
            :style="{
              '--dx': `${(n - (tc.chipCount + 1) / 2) * 14}px`,
              '--dy': `${-(n % 3) * 6}px`,
            }"
          />
          <span class="burst-label">
            {{ tc.kind === 'RAISE' ? '레이즈' : tc.kind === 'BLIND' ? '블라인드' : '콜' }} +{{ tc.amount.toLocaleString() }}
          </span>
        </div>

        <div class="street-caption">
          <span v-if="communityCards.length === 0">커뮤니티 카드 대기 (FLOP 3장 오픈 예정)</span>
          <span v-else-if="communityCards.length === 3">FLOP (3 / 5장 오픈)</span>
          <span v-else-if="communityCards.length === 4">TURN (4 / 5장 오픈)</span>
          <span v-else>RIVER (5 / 5장 오픈)</span>
        </div>

        <div class="comm">
          <div
            v-for="n in 5"
            :key="n"
            class="ccard"
            :class="{
              open: Boolean(communityCards[n - 1]),
              red: communityCards[n - 1] && isRedSuit(communityCards[n - 1].suit),
            }"
          >
            {{ communityCards[n - 1]?.label || '✦' }}
          </div>
        </div>

        <div v-if="street === 'IDLE' && !resultBanner" class="idle-cta">
          <span class="idle-hint">
            {{ !humanSeat ? '빈 좌석이나 아래 버튼으로 착석 후 시작하세요.' : '핸드를 시작할 준비가 되었습니다.' }}
          </span>
          <button
            class="b-btn start-btn"
            :disabled="isStartingHand || isSitting"
            @click="onStartOrNextHand"
          >
            {{ isStartingHand ? '시작 중...' : !humanSeat ? '착석 후 핸드 시작' : '핸드 시작' }}
          </button>
        </div>

        <div v-if="resultBanner" class="banner gold-celebrate">
          <div class="celebrate-badge">✦ ROUND WINNER · 축하합니다 ✦</div>
          <div class="b-title">{{ winnerShowcase?.winnerName || resultBanner.title }}</div>
          <div class="b-sub">{{ resultBanner.subtitle }}</div>

          <div v-if="winnerShowcase?.cards?.length" class="win-cards-stage">
            <div
              v-for="wc in winnerShowcase.cards"
              :key="wc.id"
              class="win-big-card"
              :class="{ red: isRedSuit(wc.suit) }"
            >
              {{ wc.label }}
            </div>
          </div>

          <div class="b-delta" :class="{ up: resultBanner.delta > 0, dn: resultBanner.delta < 0 }">
            {{ resultBanner.delta > 0 ? '+' : '' }}{{ Number(resultBanner.delta || 0).toLocaleString() }} CHIPS
          </div>
          <button class="b-btn" :disabled="isSettling || isStartingHand" @click="onStartOrNextHand">
            {{ isSettling ? '정산 중...' : isStartingHand ? '시작 중...' : '다음 핸드 시작' }}
          </button>
        </div>
      </section>

      <div class="col">
        <HoldemSeatCard
          v-for="s in rightBots"
          :key="s.id"
          :seat="s"
          :is-turn="s.seatIndex === activeTurnIdx"
          :is-first="s.seatIndex === firstActorIdx"
          :reveal-cards="street === 'SHOWDOWN'"
          @sit="onSitSeat"
        />
      </div>
    </main>

    <HoldemActionDock
      :logs="logs"
      :seat="humanSeat"
      :hand-eval="myHandEval"
      :win-probability="winProbability"
      :is-turn="isHumanTurn"
      :call-amount="callAmount"
      :current-bet="currentBet"
      :big-blind="1000"
      @action="onTableAction"
    />

    <div v-if="showHandGuide" class="guide-backdrop" @click.self="showHandGuide = false">
      <div class="guide-modal">
        <div class="guide-head">
          <div>
            <h3>텍사스 홀덤 족보 순위</h3>
            <p v-if="myHandEval" class="guide-current">
              현재 내 족보: <strong>{{ myHandEval.name }}</strong>
            </p>
          </div>
          <button class="guide-close" @click="showHandGuide = false">✕ 닫기</button>
        </div>

        <div class="guide-list">
          <div
            v-for="item in HAND_RANKINGS"
            :key="item.rank"
            class="guide-item"
            :class="{ current: myHandEval && myHandEval.cat === item.cat && !(item.rank === 1 && myHandEval.name !== '로열 스트레이트 플러시') }"
          >
            <span class="g-rank">{{ item.rank }}위</span>
            <div class="g-body">
              <div class="g-name">{{ item.name }}</div>
              <div class="g-desc">{{ item.desc }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <HoldemRulesModal :visible="showRules" @close="showRules = false" />
  </div>
</template>

<style scoped>
.holdem-view {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  z-index: 60;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 18px;
  color: #f8fafc;
  background: radial-gradient(circle at 50% 35%, #2b3548 0%, #171d29 65%, #0c0f16 100%);
}
.top {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(15, 20, 30, 0.92);
  border: 1px solid rgba(251, 191, 36, 0.35);
}
.left, .right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.title-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
}
.tag {
  padding: 4px 10px;
  border-radius: 6px;
  background: rgba(251, 191, 36, 0.18);
  border: 1px solid #fbbf24;
  color: #fde047;
  font-size: 13px;
  font-weight: 900;
}
.mode-dropdown {
  background: rgba(15, 23, 42, 0.94);
  color: #fde047;
  border: 1px solid rgba(251, 191, 36, 0.55);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
  outline: none;
}
.mode-dropdown:hover,
.mode-dropdown:focus {
  border-color: #fde047;
}
.mode-dropdown:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.round-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.18);
  border: 1px solid rgba(56, 189, 248, 0.5);
  color: #7dd3fc;
  font-size: 12px;
  font-weight: 800;
}
.meta { font-size: 13px; color: #cbd5e1; }
.turn-info { font-size: 12px; color: #e2e8f0; }
.turn-info strong { color: #fde047; }
.bal {
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(253, 224, 71, 0.35);
  font-size: 13px;
}
.bal strong { color: #fde047; }
.guide-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(251, 191, 36, 0.55);
  background: rgba(251, 191, 36, 0.16);
  color: #fde047;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.rules-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(56, 189, 248, 0.55);
  background: rgba(56, 189, 248, 0.15);
  color: #7dd3fc;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.exit {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(248, 113, 113, 0.55);
  background: rgba(239, 68, 68, 0.18);
  color: #fecaca;
  font-weight: 700;
  cursor: pointer;
}
.stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(430px, 1.15fr) minmax(420px, 0.9fr) minmax(430px, 1.15fr);
  gap: 16px;
  align-items: center;
  max-width: 1620px;
  width: 100%;
  margin: 0 auto;
}
.col {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.felt {
  position: relative;
  min-height: 310px;
  max-height: 380px;
  border-radius: 120px;
  background: radial-gradient(ellipse at center, #29364a 0%, #1b2433 78%, #121824 100%);
  border: 5px solid rgba(251, 191, 36, 0.45);
  box-shadow: inset 0 0 36px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px 20px;
}
.pot-box {
  min-width: 230px;
  padding: 8px 16px;
  border-radius: 10px;
  background: rgba(10, 14, 22, 0.85);
  border: 1px solid rgba(251, 191, 36, 0.4);
  z-index: 2;
}
.pot-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  font-size: 14px;
  font-weight: 800;
}
.pot-row.sub {
  margin-top: 2px;
  font-size: 12px;
  color: #cbd5e1;
}
.pot-label { color: #94a3b8; }
.pot-val { color: #fde047; font-size: 16px; font-weight: 900; }
.pot-call { color: #7dd3fc; }
.pot-first { color: #fde047; font-weight: 800; }
.pot-expected { color: #86efac; font-weight: 800; }

.pot-chips-area {
  min-height: 54px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 18px;
  padding-top: 8px;
  z-index: 2;
}
.tower-group {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.chip-tower {
  position: relative;
  width: 34px;
  height: 44px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.tower-disc {
  position: absolute;
  bottom: 0;
  width: 34px;
  height: 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.45);
  background-image: repeating-linear-gradient(
    90deg,
    transparent 0px,
    transparent 5px,
    rgba(255, 255, 255, 0.75) 5px,
    rgba(255, 255, 255, 0.75) 7px
  );
}
.tower-disc.emerald { background-color: #15803d; }
.tower-disc.crimson { background-color: #991b1b; }

.coin-cluster {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 4px;
}
.chip-coin {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 900;
  color: #ffffff;
  border: 2px dashed rgba(255, 255, 255, 0.88);
  box-shadow: 0 5px 12px rgba(0, 0, 0, 0.6), inset 0 0 0 3px rgba(0, 0, 0, 0.25);
}
.chip-coin.red { background: radial-gradient(circle at 35% 30%, #f87171, #b91c1c); }
.chip-coin.teal { background: radial-gradient(circle at 35% 30%, #2dd4bf, #0f766e); }
.chip-coin.dark { background: radial-gradient(circle at 35% 30%, #475569, #1e293b); }
.chip-coin.gold { background: radial-gradient(circle at 35% 30%, #fde047, #ca8a04); color: #0f172a; }

.thrown-chip-burst {
  position: absolute;
  left: 50%;
  top: 44%;
  z-index: 8;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: flyToCenter 0.65s cubic-bezier(0.2, 0.85, 0.3, 1) forwards;
}
.thrown-chip-burst.from-bot-0,
.thrown-chip-burst.from-bot-1 { --sx: -260px; --sy: -90px; }
.thrown-chip-burst.from-bot-2 { --sx: -260px; --sy: 70px; }
.thrown-chip-burst.from-bot-3 { --sx: 260px; --sy: -90px; }
.thrown-chip-burst.from-bot-4 { --sx: 260px; --sy: 70px; }
.thrown-chip-burst.from-human { --sx: 0px; --sy: 190px; }
.burst-disc {
  position: absolute;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px dashed #ffffff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.6);
  background: radial-gradient(circle at 35% 30%, #fde047, #d97706);
  transform: translate(var(--dx, 0px), var(--dy, 0px));
}
.thrown-chip-burst.call .burst-disc {
  background: radial-gradient(circle at 35% 30%, #5eead4, #0f766e);
}
.burst-label {
  margin-top: 34px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid #fbbf24;
  color: #fde047;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}
@keyframes flyToCenter {
  0% { opacity: 1; transform: translate(var(--sx, 0px), var(--sy, 0px)) scale(0.85); }
  75% { opacity: 1; transform: translate(0px, 0px) scale(1.08); }
  100% { opacity: 0; transform: translate(0px, 0px) scale(0.9); }
}

.street-caption {
  font-size: 11px;
  font-weight: 800;
  color: #cbd5e1;
  letter-spacing: 0.4px;
  z-index: 2;
}
.comm { display: flex; gap: 10px; z-index: 2; }
.ccard {
  width: 62px;
  height: 88px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.65);
  border: 1px dashed rgba(251, 191, 36, 0.35);
  display: grid;
  place-items: center;
  font-size: 20px;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.35);
}
.ccard.open { background: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1; }
.ccard.open.red { color: #dc2626; }

.idle-cta {
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}
.idle-hint {
  font-size: 12px;
  font-weight: 700;
  color: #e2e8f0;
}
.start-btn:disabled,
.b-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.banner.gold-celebrate {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(460px, 90vw);
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(24, 19, 8, 0.97), rgba(10, 12, 18, 0.98));
  border: 2px solid #fde047;
  box-shadow:
    0 0 36px rgba(253, 224, 71, 0.55),
    0 24px 50px rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px 24px;
  text-align: center;
  z-index: 95;
  animation: goldPulse 1.4s ease-in-out infinite alternate;
}
@keyframes goldPulse {
  from { box-shadow: 0 0 24px rgba(253, 224, 71, 0.4), 0 20px 45px rgba(0, 0, 0, 0.75); }
  to { box-shadow: 0 0 42px rgba(253, 224, 71, 0.78), 0 24px 55px rgba(0, 0, 0, 0.85); }
}
.celebrate-badge {
  padding: 3px 12px;
  border-radius: 999px;
  background: rgba(253, 224, 71, 0.18);
  border: 1px solid #fde047;
  color: #fde047;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.8px;
}
.win-cards-stage {
  display: flex;
  gap: 14px;
  margin: 4px 0;
}
.win-big-card {
  width: 74px;
  height: 102px;
  border-radius: 12px;
  background: #fffbeb;
  color: #0f172a;
  border: 2.5px solid #fde047;
  box-shadow: 0 0 22px rgba(253, 224, 71, 0.7);
  display: grid;
  place-items: center;
  font-size: 26px;
  font-weight: 900;
}
.win-big-card.red { color: #dc2626; }
.b-title { font-size: 22px; font-weight: 900; color: #fde047; }
.b-sub { font-size: 13px; color: #e2e8f0; }
.b-delta { font-size: 18px; font-weight: 900; }
.b-delta.up { color: #86efac; }
.b-delta.dn { color: #fca5a5; }
.b-btn {
  margin-top: 6px;
  padding: 9px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #f59e0b, #fde047);
  color: #0f172a;
  font-weight: 900;
  cursor: pointer;
}

.guide-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(4, 7, 12, 0.72);
  display: flex;
  justify-content: flex-end;
  padding: 18px;
}
.guide-modal {
  width: min(420px, 92vw);
  max-height: 100%;
  overflow-y: auto;
  border-radius: 16px;
  background: #101622;
  border: 1px solid rgba(251, 191, 36, 0.45);
  padding: 18px;
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.guide-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.guide-head h3 { margin: 0; font-size: 18px; font-weight: 900; color: #fde047; }
.guide-current { margin: 6px 0 0; font-size: 12px; color: #cbd5e1; }
.guide-current strong { color: #86efac; }
.guide-close {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.guide-list { display: flex; flex-direction: column; gap: 8px; }
.guide-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.16);
}
.guide-item.current { background: rgba(251, 191, 36, 0.14); border-color: #fde047; }
.g-rank { min-width: 38px; font-size: 12px; font-weight: 900; color: #fbbf24; }
.g-body { display: flex; flex-direction: column; gap: 2px; }
.g-name { font-size: 13px; font-weight: 800; color: #f8fafc; }
.g-desc { font-size: 11px; color: #94a3b8; }

.auto-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.35);
  font-size: 12px;
  font-weight: 700;
  color: #e2e8f0;
  cursor: pointer;
  user-select: none;
}
.auto-toggle input { accent-color: #fde047; cursor: pointer; }
.ai-select-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(251, 191, 36, 0.35);
  font-size: 12px;
  font-weight: 800;
  color: #fde047;
}
.ai-select-wrap select {
  background: #0f172a;
  color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 6px;
  padding: 2px 6px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.room-lock-toast {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 10px 18px;
  border-radius: 10px;
  background: rgba(24, 24, 27, 0.95);
  border: 1px solid #f59e0b;
  color: #fef3c7;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  pointer-events: none;
  white-space: nowrap;
}
.viewer-waiting-banner {
  position: fixed;
  top: 64px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9990;
  padding: 8px 16px;
  border-radius: 8px;
  background: rgba(30, 58, 138, 0.92);
  border: 1px solid #60a5fa;
  color: #eff6ff;
  font-size: 12px;
  font-weight: 700;
}
.waiting-queue-bar {
  position: fixed;
  top: 64px;
  right: 16px;
  z-index: 9980;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  max-width: 320px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.35);
}
.waiting-queue-title { font-size: 11px; font-weight: 700; color: #94a3b8; }
.waiting-queue-chip {
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.18);
  border: 1px solid rgba(245, 158, 11, 0.5);
  color: #fde68a;
  font-size: 11px;
  font-weight: 700;
}
.toast-fade-enter-active, .toast-fade-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.toast-fade-enter-from, .toast-fade-leave-to { opacity: 0; transform: translate(-50%, -8px); }
</style>
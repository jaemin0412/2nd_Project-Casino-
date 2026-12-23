<!-- src/three/rooms/holdem/SevenCardGameView.vue -->
<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { isRedSuit } from './deckAndEval.js';
import { useRoomGuards } from './useRoomGuards.js';

const props = defineProps({
  chipBalance: { type: Number, default: 0 },
  roomId: { type: String, default: 'holdem-room-1' },
  socket: { type: Object, default: null },
  user: { type: Object, default: null },
});

const emit = defineEmits(['settle', 'sync-balance', 'change-mode', 'exit']);
const {
  roomNotice,
  waitingPlayers,
  viewerWaiting,
  handLocked,
  notifyRoomLock,
  syncQueueAndLock,
  bindGuardSocket,
} = useRoomGuards(() => props.socket);

const BB = 1000;
const ANTE = 500;
const MAX_SEATS = 5;

const serverTotalPot = ref(null);
const isSubmitting = ref(false);
const isSitting = ref(false);
const isStartingHand = ref(false);

const pokerVariant = ref('SEVEN_CARD');
const baseRoomId = computed(() =>
  String(props.roomId || 'holdem-room-1').replace(/:(HOLDEM|SEOTDA|SEVEN_CARD)$/i, ''),
);
const scopedRoomId = computed(() => `${baseRoomId.value}:SEVEN_CARD`);
const selectedBotCount = ref(1);
const autoNextHand = ref(false);
const showHandGuide = ref(false);
const showRules = ref(false);
const displayBalance = ref(Math.max(0, Number(props.chipBalance || 0)));

const seats = ref([]);
const street = ref('IDLE'); // IDLE | 4TH | 5TH | 6TH | 7TH | SHOWDOWN | FINISHED
const roundNumber = ref(0);
const currentBet = ref(0);
const activeTurnIdx = ref(-1);
const firstActorIdx = ref(-1);
const handNumber = ref(0);
const logs = ref([]);
const thrownChips = ref([]);
const resultBanner = ref(null);
const winnerShowcase = ref(null);
const isSettling = ref(false);
const modeSwitchNotice = ref('');

let autoNextTimer = null;
let isRevertingVariant = false;
let lastSettledHandNo = 0;
let lastSeenHandNo = -1;
let hasInitialSync = false;
const prevRoundBets = new Map();

const HAND_RANKINGS = [
  { rank: 1, name: '로열 스트레이트 플러시', desc: '같은 무늬의 A, K, Q, J, 10' },
  { rank: 2, name: '스트레이트 플러시', desc: '같은 무늬로 이어지는 연속 5장' },
  { rank: 3, name: '포카드', desc: '같은 숫자 4장' },
  { rank: 4, name: '풀하우스', desc: '트리플 3장 + 원페어 2장' },
  { rank: 5, name: '플러시', desc: '같은 무늬 5장' },
  { rank: 6, name: '스트레이트', desc: '연속된 숫자 5장 (A-2-3-4-5 포함)' },
  { rank: 7, name: '트리플', desc: '같은 숫자 3장' },
  { rank: 8, name: '투페어', desc: '서로 다른 숫자 페어 2쌍' },
  { rank: 9, name: '원페어', desc: '같은 숫자 2장' },
  { rank: 10, name: '하이카드', desc: '족보 없음, 가장 높은 카드' },
];

watch(
  () => props.chipBalance,
  (val) => {
    displayBalance.value = Math.max(0, Number(val || 0));
  },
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
  if (next === 'SEVEN_CARD') return;

  if (isHandInProgress.value) {
    isRevertingVariant = true;
    pokerVariant.value = prev || 'SEVEN_CARD';
    modeSwitchNotice.value =
      '라운드 진행 중에는 게임 모드를 변경할 수 없습니다. (라운드 종료 후 변경)';
    notifyRoomLock(modeSwitchNotice.value);
    return;
  }

  modeSwitchNotice.value = '';
  clearTimeout(autoNextTimer);
  if (props.socket) {
    props.socket.off('table:state', handleTableState);
    if (props.socket.connected) {
      props.socket.emit('room:leave', {
        roomId: scopedRoomId.value,
        userId: getUserId(),
      });
    }
  }
  const modeCode = next === 'SEOTDA' ? 'seotda' : 'holdem';
  emit('change-mode', modeCode);
});

const dedupedSeats = computed(() => {
  const byIdx = new Map();
  (seats.value || []).forEach((s, fallbackIdx) => {
    const idx = Number.isInteger(s?.seatIndex) ? s.seatIndex : fallbackIdx;
    if (!byIdx.has(idx)) byIdx.set(idx, { ...s, seatIndex: idx });
  });
  return Array.from(byIdx.values()).sort((a, b) => a.seatIndex - b.seatIndex);
});

const humanSeat = computed(() => dedupedSeats.value.find((s) => s.isHuman) || null);
const opponentSeats = computed(() => dedupedSeats.value.filter((s) => !s.isHuman));
const leftOpponents = computed(() => opponentSeats.value.slice(0, 2));
const rightOpponents = computed(() => opponentSeats.value.slice(2, MAX_SEATS));

const totalPot = computed(() =>
  dedupedSeats.value.reduce((sum, s) => sum + Number(s.potContribution || 0), 0),
);

const effectiveTotalPot = computed(() =>
  props.socket?.connected && typeof serverTotalPot.value === 'number'
    ? serverTotalPot.value
    : Number(totalPot.value || 0),
);

const callAmount = computed(() => {
  const me = humanSeat.value;
  if (!me || me.folded) return 0;
  return Math.max(0, Number(currentBet.value || 0) - Number(me.roundBet || 0));
});

const isHumanTurn = computed(() => {
  const me = humanSeat.value;
  if (!me || me.folded || me.disconnected || me.isBot) return false;
  if (!isHandInProgress.value) return false;
  return Number(activeTurnIdx.value) === Number(me.seatIndex);
});

const canRaise = computed(() => {
  const stack = Number(humanSeat.value?.stack || 0);
  return isHumanTurn.value && !isSubmitting.value && stack > Number(callAmount.value || 0);
});

watch(
  () => [handNumber.value, activeTurnIdx.value, street.value, roundNumber.value, currentBet.value],
  () => {
    // 1:1 또는 다음 스트리트 연속 선 턴에서도 액션 버튼이 잠기지 않도록 해제
    isSubmitting.value = false;
  },
);

const currentTurnName = computed(() => {
  const active = dedupedSeats.value.find((s) => s.seatIndex === activeTurnIdx.value);
  return active?.name || '대기/정산';
});

const firstActorName = computed(() => {
  const first = dedupedSeats.value.find((s) => s.seatIndex === firstActorIdx.value);
  return first?.name || '-';
});

const raise2Target = computed(() => calcRaiseTarget(2));
const raise3Target = computed(() => calcRaiseTarget(3));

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

function calcRaiseTarget(mult) {
  const me = humanSeat.value;
  if (!me) return 0;
  const maxBet = Number(me.roundBet || 0) + Math.max(0, Number(me.stack || 0));
  const base = Math.max(Number(currentBet.value || 0), BB);
  const raw = Number(me.roundBet || 0) + Math.max(BB, Math.round(base * mult));
  return Math.min(maxBet, raw);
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
      avatar: '♣',
      stack: Number(displayBalance.value || 0),
      gameType: 'SEVEN_CARD',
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
  if (isStartingHand.value || !props.socket?.connected) return;
  isStartingHand.value = true;
  try {
    if (!humanSeat.value) {
      const sitRes = await sitFirstAvailableSeat();
      if (!sitRes?.ok || sitRes?.queuedForNextHand) return;
    }

    const res = await emitWithAck('table:start', {
      roomId: scopedRoomId.value,
      gameType: 'SEVEN_CARD',
      aiCount: Number(selectedBotCount.value),
    });
    if (!res?.ok) {
      const msg = res?.reason || res?.message || '핸드를 시작할 수 없습니다.';
      notifyRoomLock(msg);
      console.warn('[SEVEN_CARD] 핸드 시작 거부:', msg);
    }
  } finally {
    isStartingHand.value = false;
  }
}

function isCardVisible(seat, card, cardIdx) {
  if (!card || card.hidden) return false;
  if (seat?.isHuman || street.value === 'SHOWDOWN') return true;
  // 세븐포커는 기본적으로 1·2·7번째(인덱스 0,1,6) 비공개, 3~6번째 오픈
  if (card.open === true) return true;
  if (card.open === false) return false;
  return cardIdx >= 2 && cardIdx <= 5;
}

async function onSitSeat(seat) {
  if (isSitting.value || !props.socket?.connected) return;
  const seatIndex = Number.isInteger(seat?.seatIndex) ? seat.seatIndex : -1;
  if (seatIndex < 0) return;

  isSitting.value = true;
  try {
    const res = await emitWithAck('table:sit', {
      roomId: scopedRoomId.value,
      seatIndex,
      userId: getUserId(),
      nickname: props.user?.nickname || 'PLAYER',
      avatar: '♣',
      stack: Number(displayBalance.value || 0),
      gameType: 'SEVEN_CARD',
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
  if (!props.socket?.connected) return;
  const res = await emitWithAck('table:setAiCount', {
    roomId: scopedRoomId.value,
    aiCount: Number(selectedBotCount.value),
  });
  if (!res?.ok) {
    if (typeof res?.aiCount === 'number') selectedBotCount.value = res.aiCount;
    notifyRoomLock(res?.reason || res?.message || '봇 추가/제거는 라운드 시작 전에만 가능합니다.');
    return;
  }
  if (typeof res.aiCount === 'number') selectedBotCount.value = res.aiCount;
}

function onTableAction(type, mult = 2) {
  if (!props.socket?.connected || !isHumanTurn.value || isSubmitting.value) return;
  const me = humanSeat.value;
  const raiseTo =
    type === 'RAISE'
      ? mult === 'ALLIN'
        ? Number(me?.roundBet || 0) + Number(me?.stack || 0)
        : calcRaiseTarget(Number(mult || 2))
      : 0;

  isSubmitting.value = true;
  props.socket.emit('table:action', { roomId: scopedRoomId.value, type, raiseTo }, (res) => {
    if (!res?.ok) {
      isSubmitting.value = false;
      if (res?.reason) {
        notifyRoomLock(res.reason);
        console.warn('[SEVEN_CARD] 액션 거부:', res.reason);
      }
    }
  });
}

function onExit() {
  clearTimeout(autoNextTimer);
  if (props.socket) {
    props.socket.off('table:state', handleTableState);
    if (props.socket.connected) {
      props.socket.emit('room:leave', {
        roomId: scopedRoomId.value,
        userId: getUserId(),
      });
    }
  }
  emit('exit');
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
  if (state.gameType && state.gameType !== 'SEVEN_CARD') return;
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
      avatar: s.avatar || (s.isEmpty ? '+' : '♣'),
      stack: Number(s.stack || 0),
      cards: Array.isArray(s.cards) ? s.cards : [],
      folded: Boolean(s.folded),
      acted: Boolean(s.acted),
      roundBet: Number(s.roundBet || 0),
      potContribution: Number(s.potContribution || 0),
      lastAction: s.lastAction || (s.isEmpty ? '빈 좌석' : '대기 중'),
      handLabel: s.handLabel || '',
    };
  });

  if (state.game) {
    street.value = state.game.street || 'IDLE';
    roundNumber.value = Number(state.game.roundNumber || 0);
    currentBet.value = Number(state.game.currentBet || 0);
    activeTurnIdx.value = Number(state.game.activeTurnIdx ?? -1);
    firstActorIdx.value = Number(state.game.firstActorIdx ?? -1);
    handNumber.value = incomingHandNo;
    logs.value = Array.isArray(state.game.logs) ? state.game.logs : [];
    winnerShowcase.value = state.game.winnerShowcase || null;

    if (!isHandInProgress.value) {
      modeSwitchNotice.value = '';
    }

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
        memo: `SEVEN CARD MULTI HAND #${settleHandNo}`,
      });
    }
  }
}

watch(
  () => resultBanner.value,
  (banner) => {
    clearTimeout(autoNextTimer);
    if (!banner || !autoNextHand.value || isSettling.value) return;
    autoNextTimer = setTimeout(() => {
      if (
        !isSettling.value &&
        !isStartingHand.value &&
        resultBanner.value &&
        pokerVariant.value === 'SEVEN_CARD'
      ) {
        onStartOrNextHand();
      }
    }, 1800);
  },
);

function handleKeydown(e) {
  if (pokerVariant.value !== 'SEVEN_CARD') return;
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
    onTableAction(callAmount.value > 0 ? 'CALL' : 'CHECK');
  } else if (key === 'r') {
    e.preventDefault();
    onTableAction('RAISE', 2);
  }
}

function bindSocketSync() {
  if (!props.socket || pokerVariant.value !== 'SEVEN_CARD') return;
  isSubmitting.value = false;
  props.socket.off('table:state', handleTableState);
  props.socket.on('table:state', handleTableState);
  bindGuardSocket();

  if (props.socket.connected) {
    props.socket.emit('room:join', {
      roomId: scopedRoomId.value,
      gameType: 'SEVEN_CARD',
      aiCount: Number(selectedBotCount.value),
      user: {
        userId: getUserId(),
        nickname: props.user?.nickname || 'PLAYER',
      },
    });
    props.socket.emit('table:setGameType', {
      roomId: scopedRoomId.value,
      gameType: 'SEVEN_CARD',
    });
    props.socket.emit('table:sync', {
      roomId: scopedRoomId.value,
      gameType: 'SEVEN_CARD',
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
      if (pokerVariant.value === 'SEVEN_CARD') {
        hasInitialSync = false;
        lastSeenHandNo = -1;
        prevRoundBets.clear();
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
    bindSocketSync();
  }
});

onBeforeUnmount(() => {
  clearTimeout(autoNextTimer);
  window.removeEventListener('keydown', handleKeydown);
  if (props.socket) {
    props.socket.off('connect', bindSocketSync);
    props.socket.off('table:state', handleTableState);
  }
});
</script>

<template>
  <div class="seven-view">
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
          <span class="tag">SEVEN CARD POKER</span>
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
        <span class="round-pill">ROUND {{ roundNumber }} · {{ street }}</span>
        <span class="meta">HAND #{{ handNumber }}</span>
        <span class="turn-info">
          턴: <strong>{{ currentTurnName }}</strong> · 선: <strong>{{ firstActorName }}</strong>
        </span>
        <span v-if="modeSwitchNotice" class="mode-notice">{{ modeSwitchNotice }}</span>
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
        <label class="auto-toggle">
          <input v-model="autoNextHand" type="checkbox" />
          <span>자동 다음 핸드</span>
        </label>
        <span class="bal">보유 칩: <strong>{{ displayBalance.toLocaleString() }}</strong></span>
        <button class="guide-btn" @click="showHandGuide = true">📖 족보 보기</button>
        <button class="rules-btn" @click="showRules = true">📜 게임 룰</button>
        <button class="exit" @click="onExit">✕ 나가기</button>
      </div>
    </header>

    <main class="stage">
      <div class="col">
        <div
          v-for="s in leftOpponents"
          :key="s.id"
          class="seat-card"
          :class="{
            empty: s.isEmpty,
            turn: s.seatIndex === activeTurnIdx,
            folded: s.folded,
            disconnected: s.disconnected,
          }"
          @click="s.isEmpty || s.isBot ? onSitSeat(s) : null"
        >
          <div class="seat-head">
            <span class="avatar">{{ s.avatar }}</span>
            <div class="seat-meta">
              <div class="name">
                {{ s.name }}
                <em v-if="s.seatIndex === firstActorIdx" class="badge first">선</em>
                <em v-if="s.queuedForNextHand" class="badge wait">다음판 대기</em>
                <em v-if="s.disconnected" class="badge dc">재접속 대기</em>
              </div>
              <div class="stack">{{ s.isEmpty ? '클릭하여 착석' : `${s.stack.toLocaleString()} 칩` }}</div>
            </div>
          </div>

          <div class="seat-cards">
            <div
              v-for="(c, i) in s.cards"
              :key="c?.id || i"
              class="mini-card"
              :class="{
                hidden: !isCardVisible(s, c, i),
                red: isCardVisible(s, c, i) && isRedSuit(c.suit),
              }"
            >
              {{ isCardVisible(s, c, i) ? c.label : '✦' }}
            </div>
          </div>

          <div class="seat-foot">
            <span>{{ s.lastAction }}</span>
            <span v-if="s.roundBet > 0" class="bet">+{{ s.roundBet.toLocaleString() }}</span>
          </div>
        </div>
      </div>

      <section class="felt">
        <div class="pot-box">
          <div class="pot-row">
            <span class="pot-label">Total Pot</span>
            <span class="pot-val">{{ effectiveTotalPot.toLocaleString() }} 칩</span>
          </div>
          <div class="pot-row sub">
            <span class="pot-label">현재 콜</span>
            <span class="pot-call">{{ currentBet.toLocaleString() }} 칩</span>
          </div>
          <div class="pot-row sub">
            <span class="pot-label">앤티(Ante)</span>
            <span class="pot-first">{{ ANTE.toLocaleString() }} 칩</span>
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
            {{ tc.kind === 'RAISE' ? '레이즈' : tc.kind === 'BLIND' ? '블라인드' : '콜' }}
            +{{ Number(tc.amount || 0).toLocaleString() }}
          </span>
        </div>

        <div class="center-msg">
          <span v-if="!humanSeat">빈 좌석이나 AI 좌석을 클릭해 착석하세요.</span>
          <span v-else-if="street === 'IDLE'">다음 핸드를 시작하려면 아래 버튼을 누르세요.</span>
          <span v-else>{{ currentTurnName }}님의 차례</span>
        </div>

        <button
          v-if="street === 'IDLE' && !resultBanner"
          class="b-btn start-btn"
          :disabled="isStartingHand || isSitting"
          @click="onStartOrNextHand"
        >
          {{ isStartingHand ? '시작 중...' : !humanSeat ? '착석 후 핸드 시작' : '핸드 시작' }}
        </button>

        <div v-if="resultBanner" class="banner gold-celebrate">
          <div class="celebrate-badge">✦ ROUND WINNER ✦</div>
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
          <button
            class="b-btn"
            :disabled="isSettling || isStartingHand"
            @click="onStartOrNextHand"
          >
            {{ isSettling ? '정산 중...' : isStartingHand ? '시작 중...' : '다음 핸드 시작' }}
          </button>
        </div>
      </section>

      <div class="col">
        <div
          v-for="s in rightOpponents"
          :key="s.id"
          class="seat-card"
          :class="{
            empty: s.isEmpty,
            turn: s.seatIndex === activeTurnIdx,
            folded: s.folded,
            disconnected: s.disconnected,
          }"
          @click="s.isEmpty || s.isBot ? onSitSeat(s) : null"
        >
          <div class="seat-head">
            <span class="avatar">{{ s.avatar }}</span>
            <div class="seat-meta">
              <div class="name">
                {{ s.name }}
                <em v-if="s.seatIndex === firstActorIdx" class="badge first">선</em>
                <em v-if="s.queuedForNextHand" class="badge wait">다음판 대기</em>
                <em v-if="s.disconnected" class="badge dc">재접속 대기</em>
              </div>
              <div class="stack">{{ s.isEmpty ? '클릭하여 착석' : `${s.stack.toLocaleString()} 칩` }}</div>
            </div>
          </div>

          <div class="seat-cards">
            <div
              v-for="(c, i) in s.cards"
              :key="c?.id || i"
              class="mini-card"
              :class="{
                hidden: !isCardVisible(s, c, i),
                red: isCardVisible(s, c, i) && isRedSuit(c.suit),
              }"
            >
              {{ isCardVisible(s, c, i) ? c.label : '✦' }}
            </div>
          </div>

          <div class="seat-foot">
            <span>{{ s.lastAction }}</span>
            <span v-if="s.roundBet > 0" class="bet">+{{ s.roundBet.toLocaleString() }}</span>
          </div>
        </div>
      </div>
    </main>

    <footer class="dock">
      <div class="logs">
        <div class="logs-title">진행 로그</div>
        <div class="logs-body">
          <div v-for="(line, i) in logs" :key="i" class="log-line" :class="{ latest: i === 0 }">
            {{ line }}
          </div>
        </div>
      </div>

      <div class="mine" :class="{ turn: isHumanTurn, 'folded-view': Boolean(humanSeat?.folded) }">
        <div class="mine-head">
          <span>{{ humanSeat?.folded ? '내 핸드 (폴드)' : '내 핸드 (세븐포커)' }}</span>
          <span v-if="humanSeat?.handLabel" class="eval">{{ humanSeat.handLabel }}</span>
        </div>
        <div class="hole">
          <div
            v-for="(c, i) in humanSeat?.cards || []"
            :key="c?.id || i"
            class="hcard"
            :class="{ red: c && !c.hidden && isRedSuit(c.suit) }"
          >
            {{ c && !c.hidden ? c.label : '✦' }}
          </div>
        </div>
        <div class="mine-sub">
          스택 {{ Number(humanSeat?.stack || 0).toLocaleString() }} · 내 투입
          {{ Number(humanSeat?.potContribution || 0).toLocaleString() }} · {{ humanSeat?.lastAction || '미착석' }}
        </div>
      </div>

      <div class="action-panel">
        <div class="shortcut-hint">단축키: <b>F</b> 폴드 · <b>C</b> 체크/콜 · <b>R</b> 레이즈 2x · <b>Space</b> 다음 핸드</div>
        <div class="base-btns">
          <button class="b fold" :disabled="!isHumanTurn || isSubmitting" @click="onTableAction('FOLD')">폴드 (F)</button>
          <button class="b check" :disabled="!isHumanTurn || isSubmitting || callAmount > 0" @click="onTableAction('CHECK')">체크 (C)</button>
          <button class="b call" :disabled="!isHumanTurn || isSubmitting || callAmount <= 0" @click="onTableAction('CALL')">
            콜 {{ callAmount > 0 ? `(${callAmount.toLocaleString()})` : '(C)' }}
          </button>
        </div>
        <div class="raise-btns">
          <button class="b raise" :disabled="!canRaise" @click="onTableAction('RAISE', 2)">
            2x ({{ raise2Target.toLocaleString() }})
          </button>
          <button class="b raise" :disabled="!canRaise" @click="onTableAction('RAISE', 3)">
            3x ({{ raise3Target.toLocaleString() }})
          </button>
          <button class="b allin" :disabled="!isHumanTurn || isSubmitting || Number(humanSeat?.stack || 0) <= 0" @click="onTableAction('RAISE', 'ALLIN')">
            ALL-IN
          </button>
        </div>
      </div>
    </footer>

    <div v-if="showHandGuide" class="guide-backdrop" @click.self="showHandGuide = false">
      <div class="guide-modal">
        <div class="guide-head">
          <h3>세븐 포커 족보 순위</h3>
          <button class="guide-close" @click="showHandGuide = false">✕ 닫기</button>
        </div>
        <div class="guide-list">
          <div v-for="item in HAND_RANKINGS" :key="item.rank" class="guide-item">
            <span class="g-rank">{{ item.rank }}위</span>
            <div class="g-body">
              <div class="g-name">{{ item.name }}</div>
              <div class="g-desc">{{ item.desc }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showRules" class="guide-backdrop" @click.self="showRules = false">
      <div class="guide-modal">
        <div class="guide-head">
          <h3>세븐 포커 기본 룰</h3>
          <button class="guide-close" @click="showRules = false">✕ 닫기</button>
        </div>
        <div class="guide-list">
          <div class="guide-item"><div class="g-body"><div class="g-name">1. 카드 구성</div><div class="g-desc">총 7장 중 히든 3장(1·2·7번째), 오픈 4장(3~6번째)으로 진행합니다.</div></div></div>
          <div class="guide-item"><div class="g-body"><div class="g-name">2. 베팅 라운드</div><div class="g-desc">4구·5구·6구·7구마다 베팅을 진행하고 쇼다운에서 가장 높은 5장 족보가 승리합니다.</div></div></div>
          <div class="guide-item"><div class="g-body"><div class="g-name">3. 멀티플레이</div><div class="g-desc">빈 좌석이나 AI 좌석을 클릭해 착석하며, 핸드 도중 착석 시 다음 핸드부터 참여합니다.</div></div></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.seven-view {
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
  background: radial-gradient(circle at 50% 35%, #1e3a34 0%, #122320 65%, #091210 100%);
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(10, 20, 18, 0.92);
  border: 1px solid rgba(251, 191, 36, 0.35);
}
.left, .right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.title-col { display: flex; flex-direction: column; gap: 3px; }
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
}
.mode-dropdown:disabled { opacity: 0.5; cursor: not-allowed; }
.round-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.18);
  border: 1px solid rgba(56, 189, 248, 0.5);
  color: #7dd3fc;
  font-size: 12px;
  font-weight: 800;
}
.meta, .turn-info { font-size: 12px; color: #e2e8f0; }
.turn-info strong, .bal strong { color: #fde047; }
.mode-notice { font-size: 11px; color: #fca5a5; font-weight: 700; }
.bal {
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(253, 224, 71, 0.35);
  font-size: 13px;
}
.ai-select-wrap, .auto-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(251, 191, 36, 0.35);
  font-size: 12px;
  font-weight: 700;
}
.ai-select-wrap select { background: #0f172a; color: #f8fafc; border-radius: 6px; padding: 2px 6px; }
.guide-btn, .rules-btn, .exit {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.guide-btn { background: rgba(251, 191, 36, 0.16); border: 1px solid rgba(251, 191, 36, 0.55); color: #fde047; }
.rules-btn { background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.55); color: #7dd3fc; }
.exit { background: rgba(239, 68, 68, 0.18); border: 1px solid rgba(248, 113, 113, 0.55); color: #fecaca; }

.stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(380px, 1.1fr) minmax(380px, 0.9fr) minmax(380px, 1.1fr);
  gap: 16px;
  align-items: center;
}
.col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  max-height: 100%;
}
.seat-card {
  padding: 14px;
  border-radius: 14px;
  background: rgba(15, 25, 23, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.3);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.seat-card.empty { border-style: dashed; cursor: pointer; opacity: 0.85; }
.seat-card.turn { border-color: #fde047; box-shadow: 0 0 18px rgba(253, 224, 71, 0.35); }
.seat-card.folded { opacity: 0.55; filter: grayscale(70%); }
.seat-card.disconnected { border-color: rgba(248, 113, 113, 0.6); }
.seat-head { display: flex; align-items: center; gap: 10px; }
.avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(251, 191, 36, 0.2);
  display: grid;
  place-items: center;
  font-size: 18px;
}
.name { font-size: 14px; font-weight: 800; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.badge { font-style: normal; font-size: 10px; padding: 2px 6px; border-radius: 999px; }
.badge.first { background: #fde047; color: #0f172a; }
.badge.wait { background: #38bdf8; color: #0f172a; }
.badge.dc { background: #f87171; color: #0f172a; }
.stack { font-size: 12px; color: #cbd5e1; }
.seat-cards { display: flex; flex-wrap: wrap; gap: 6px; min-height: 54px; }
.mini-card {
  width: 40px;
  height: 56px;
  border-radius: 6px;
  background: #f8fafc;
  color: #0f172a;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 900;
}
.mini-card.hidden { background: #1e293b; color: #64748b; border: 1px dashed #64748b; }
.mini-card.red { color: #dc2626; }
.seat-foot { display: flex; justify-content: space-between; font-size: 12px; color: #e2e8f0; }
.bet { color: #fde047; font-weight: 800; }

.felt {
  position: relative;
  min-height: 280px;
  border-radius: 120px;
  background: radial-gradient(ellipse at center, #14532d 0%, #0b3b22 75%, #062516 100%);
  border: 5px solid rgba(251, 191, 36, 0.45);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px;
}
.pot-box {
  min-width: 240px;
  padding: 10px 16px;
  border-radius: 10px;
  background: rgba(10, 14, 22, 0.85);
  border: 1px solid rgba(251, 191, 36, 0.4);
  z-index: 2;
}
.pot-row { display: flex; justify-content: space-between; font-size: 14px; font-weight: 800; }
.pot-row.sub { margin-top: 3px; font-size: 12px; color: #cbd5e1; }
.pot-val { color: #fde047; font-size: 16px; }
.pot-call { color: #7dd3fc; }
.center-msg { font-size: 13px; font-weight: 800; color: #e2e8f0; z-index: 2; text-align: center; }

.banner.gold-celebrate {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(460px, 90vw);
  border-radius: 20px;
  background: rgba(15, 18, 12, 0.96);
  border: 2px solid #fde047;
  padding: 20px 24px;
  text-align: center;
  z-index: 95;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.celebrate-badge { color: #fde047; font-size: 11px; font-weight: 900; }
.b-title { font-size: 22px; font-weight: 900; color: #fde047; }
.b-sub { font-size: 13px; color: #e2e8f0; }
.b-delta { font-size: 18px; font-weight: 900; }
.b-delta.up { color: #86efac; }
.b-delta.dn { color: #fca5a5; }
.win-cards-stage { display: flex; gap: 10px; margin: 4px 0; flex-wrap: wrap; justify-content: center; }
.win-big-card {
  width: 58px;
  height: 82px;
  border-radius: 10px;
  background: #fffbeb;
  color: #0f172a;
  border: 2px solid #fde047;
  display: grid;
  place-items: center;
  font-size: 20px;
  font-weight: 900;
}
.win-big-card.red { color: #dc2626; }
.b-btn {
  padding: 9px 20px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(135deg, #f59e0b, #fde047);
  color: #0f172a;
  font-weight: 900;
  cursor: pointer;
  z-index: 3;
}
.b-btn:disabled { opacity: 0.55; cursor: not-allowed; }

.dock {
  display: grid;
  grid-template-columns: 280px 1fr 385px;
  gap: 16px;
  padding: 14px 18px;
  border-radius: 16px;
  background: rgba(10, 20, 18, 0.94);
  border: 1px solid rgba(251, 191, 36, 0.35);
}
.logs { background: rgba(10, 14, 22, 0.78); border-radius: 10px; padding: 8px 10px; max-height: 122px; display: flex; flex-direction: column; gap: 4px; }
.logs-title { font-size: 11px; font-weight: 800; color: #fde047; }
.logs-body { overflow-y: auto; font-size: 11px; color: #94a3b8; display: flex; flex-direction: column; gap: 3px; }
.log-line.latest { color: #fde047; font-weight: 800; }

.mine {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 12px;
  background: rgba(15, 27, 24, 0.8);
  border: 1px solid rgba(251, 191, 36, 0.25);
}
.mine.turn { border-color: #fde047; }
.mine.folded-view { opacity: 0.55; filter: grayscale(100%); }
.mine-head { display: flex; gap: 10px; align-items: center; font-size: 14px; font-weight: 800; }
.eval { padding: 3px 10px; border-radius: 999px; background: rgba(251, 191, 36, 0.22); color: #fde047; font-size: 12px; }
.hole { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.hcard {
  width: 54px;
  height: 76px;
  border-radius: 8px;
  background: #f8fafc;
  color: #0f172a;
  font-size: 20px;
  font-weight: 900;
  display: grid;
  place-items: center;
}
.hcard.red { color: #dc2626; }
.mine-sub { font-size: 12px; color: #cbd5e1; }

.action-panel { display: flex; flex-direction: column; gap: 7px; justify-content: center; }
.shortcut-hint { font-size: 11px; color: #94a3b8; text-align: right; }
.shortcut-hint b { color: #fde047; }
.base-btns, .raise-btns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.b { padding: 9px 6px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.18); font-size: 12px; font-weight: 800; color: #f8fafc; cursor: pointer; }
.b:disabled { opacity: 0.35; cursor: not-allowed; }
.b.fold { background: rgba(239, 68, 68, 0.22); color: #fca5a5; }
.b.check { background: rgba(148, 163, 184, 0.22); color: #e2e8f0; }
.b.call { background: rgba(56, 189, 248, 0.24); color: #7dd3fc; }
.b.raise { background: linear-gradient(135deg, #f59e0b, #fde047); color: #0f172a; }
.b.allin { background: linear-gradient(135deg, #ef4444, #f97316); color: #fff; }

.guide-backdrop { position: fixed; inset: 0; z-index: 100; background: rgba(4, 7, 12, 0.72); display: flex; justify-content: flex-end; padding: 18px; }
.guide-modal { width: min(420px, 92vw); max-height: 100%; overflow-y: auto; border-radius: 16px; background: #101622; border: 1px solid rgba(251, 191, 36, 0.45); padding: 18px; display: flex; flex-direction: column; gap: 12px; }
.guide-head { display: flex; justify-content: space-between; align-items: center; }
.guide-head h3 { margin: 0; color: #fde047; }
.guide-close { padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,0.08); color: #fff; border: 1px solid rgba(255,255,255,0.2); cursor: pointer; }
.guide-list { display: flex; flex-direction: column; gap: 8px; }
.guide-item { display: flex; gap: 12px; padding: 10px; border-radius: 10px; background: rgba(15, 23, 42, 0.85); }
.g-rank { min-width: 38px; color: #fbbf24; font-weight: 900; font-size: 12px; }
.g-name { font-size: 13px; font-weight: 800; }
.g-desc { font-size: 11px; color: #94a3b8; }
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
.thrown-chip-burst.from-bot-2,
.thrown-chip-burst.from-bot-3 { --sx: 260px; --sy: -90px; }
.thrown-chip-burst.from-bot-4,
.thrown-chip-burst.from-bot-5 { --sx: 260px; --sy: 70px; }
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
</style>
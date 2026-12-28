<!-- src/three/rooms/holdem/SevenCardGameView.vue -->
<script setup>
import PokerBetBadge from './social/PokerBetBadge.vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { usePokerVoice } from './voice/usePokerVoice.js';
import PokerExitButton from './social/PokerExitButton.vue';
import { usePokerSocial } from './social/usePokerSocial.js';
import PokerTableChat from './social/PokerTableChat.vue';
import PokerSeatReaction from './social/PokerSeatReaction.vue';
import PokerVoiceStatus from './voice/PokerVoiceStatus.vue';
import SevenCardHand from './sevenCard/SevenCardHand.vue';
import SevenCardLiveHand from './sevenCard/SevenCardLiveHand.vue';
import SevenCardSeat from './sevenCard/SevenCardSeat.vue';
import SevenCardGuide from './sevenCard/SevenCardGuide.vue';
import SevenCardActions from './sevenCard/SevenCardActions.vue';
import SevenCardEffects from './sevenCard/SevenCardEffects.vue';
import { backImage, chipTier, chipCount } from './sevenCard/sevenCardVisuals.js';
import { useSevenCardPresentation } from './sevenCard/useSevenCardPresentation.js';
import './sevenCard/sevenCardView.css';
import { useRoomGuards } from './useRoomGuards.js';
import { usePokerExit } from './usePokerExit.js';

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
const view = ref(null);
const {pending,flights,popups,dealing,sync} = useSevenCardPresentation(view);
const resultBanner = ref(null);
const winnerShowcase = ref(null);
const isSettling = ref(false);
const modeSwitchNotice = ref('');

let autoNextTimer = null;
let isRevertingVariant = false;
let lastSettledHandNo = 0;

let hasInitialSync = false;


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
  return Math.min(maxBet, Math.max(Number(currentBet.value || 0) + BB, raw));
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
  if (leaving.value || isStartingHand.value || !props.socket?.connected || dealing.value) return;
  isStartingHand.value = true;
  try {
    if (!humanSeat.value) {
      const sitRes = await sitFirstAvailableSeat();
      if (leaving.value || !sitRes?.ok || sitRes?.queuedForNextHand) return;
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
  if (!props.socket?.connected || !isHumanTurn.value || isSubmitting.value || dealing.value) return;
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
  emit('exit');
}

const pokerExit = usePokerExit({
  socket: () => props.socket,
  roomId: scopedRoomId,
  request: emitWithAck,
  onExit,
  onError: notifyRoomLock,
});
const { busy: exitBusy, queued: exitQueued, leaving } = pokerExit;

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

  const isFirstSync = !hasInitialSync;
  hasInitialSync = true;

  const myUserId = String(getUserId() ?? '');
  const mySocketId = String(props.socket?.id ?? '');

  sync(state, isFirstSync);

  seats.value = state.seats.map((s) => {
    const isMe =
      s.type === 'human' &&
      ((mySocketId && String(s.socketId) === mySocketId) ||
        (myUserId && String(s.userId) === myUserId));
    return {
      id: isMe ? 'human' : `seat-${s.seatIndex}`,
      seatIndex: s.seatIndex,
      playerId: String(s.userId ?? ''),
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
    if (isFirstSync && !mySettle?.receipt && ['SHOWDOWN', 'FINISHED', 'ENDED'].includes(String(street.value).toUpperCase())) {
      lastSettledHandNo = Math.max(lastSettledHandNo, settleHandNo);
    } else if (mySettle && settleHandNo > lastSettledHandNo && (settledDelta !== 0 || mySettle.receipt)) {
      lastSettledHandNo = settleHandNo;
      emit('settle', {
        delta: settledDelta,
        receipt: mySettle.receipt,
        memo: `SEVEN CARD MULTI HAND #${settleHandNo}`,
      });
    }
  }
}

watch(
  () => [resultBanner.value, dealing.value, autoNextHand.value],
  ([banner, busy]) => {
    clearTimeout(autoNextTimer);
    if (!banner || busy || !autoNextHand.value || isSettling.value) return;
    autoNextTimer = setTimeout(() => {
      if (
        !isSettling.value &&
        !isStartingHand.value && !dealing.value &&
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
            bindSocketSync();
      }
    }
  },
);

usePokerSocial({
  socket: () => props.socket,
  roomId: () => scopedRoomId.value,
  seat: () => humanSeat.value,
  enabled: () => pokerVariant.value === 'SEVEN_CARD',
});

usePokerVoice({
  socket: () => props.socket,
  roomId: () => scopedRoomId.value,
  seat: () => humanSeat.value,
  enabled: () => pokerVariant.value === 'SEVEN_CARD',
  blocked: () => showRules.value,
});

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
  <div ref="view" class="seven-view">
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
            :disabled="isHandInProgress || handLocked || leaving"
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
        <button class="guide-btn" @click="showHandGuide = true">족보 보기</button>
        <button class="rules-btn" @click="showRules = true">게임 룰</button>
        <PokerExitButton :queued="exitQueued" :busy="exitBusy" :in-hand="Boolean(handLocked && humanSeat)" @toggle="pokerExit.toggleExit" />
      </div>
    </header>

    <main class="stage">
      <div class="col" v-for="(column,colIndex) in [leftOpponents,rightOpponents]" :key="colIndex" :style="{gridColumn:colIndex===0?1:3,gridRow:1}">
        <SevenCardSeat v-for="seat in column" :key="seat.seatIndex" :seat="seat" :active="activeTurnIdx" :first="firstActorIdx"
          :showdown="street==='SHOWDOWN'" :pending="pending" :popups="popups.filter(p=>p.seatIndex===seat.seatIndex)" :disabled="isSitting" @sit="onSitSeat" />
      </div>
      <section class="felt" style="grid-column:2;grid-row:1">
        <div class="table-brand">CASH-NO · SEVEN CARD</div>
        <div class="shoe-wrap"><div class="seven-card-shoe"><img :src="backImage" alt="카드 덱"/></div><small>DEALER</small></div>
        <div class="pot-box"><span class="pot-label">TOTAL POT</span><strong>{{effectiveTotalPot.toLocaleString()}}</strong><small>CHIPS</small>
          <div class="pot-details"><span>CALL {{currentBet.toLocaleString()}}</span><span>ANTE {{ANTE.toLocaleString()}}</span></div>
        </div>
        <div class="seven-pot-pile"><i v-for="n in (effectiveTotalPot>0?chipCount(effectiveTotalPot):0)" :key="n" class="seven-chip" :class="chipTier(effectiveTotalPot)" /></div>
        <div v-if="!resultBanner || dealing" class="center-msg">{{dealing?'카드를 나누는 중':!humanSeat?'빈 좌석에 착석하세요':street==='IDLE'?'핸드를 시작하세요':currentTurnName+'님의 차례'}}</div>
        <button v-if="street==='IDLE'&&!resultBanner" class="start-btn" :disabled="isStartingHand||isSitting" @click="onStartOrNextHand">{{isStartingHand?'시작 중...':humanSeat?'핸드 시작':'착석 후 핸드 시작'}}</button>
        <div v-if="resultBanner&&!dealing" class="banner" :class="{royal:/로열|ROYAL/i.test(winnerShowcase?.handLabel||'')}">
          <div class="celebrate-badge">ROUND WINNER</div><div class="b-title">{{winnerShowcase?.winnerName||resultBanner.title}}</div>
          <div class="b-sub">{{winnerShowcase?.handLabel||resultBanner.subtitle}}</div>
          <SevenCardHand v-if="winnerShowcase?.cards?.length" :cards="winnerShowcase.cards" own highlight />
          <div class="b-delta" :class="{up:resultBanner.delta>0,dn:resultBanner.delta<0}">{{resultBanner.delta>0?'+':''}}{{Number(resultBanner.delta||0).toLocaleString()}} CHIPS</div>
          <button class="b-btn" :disabled="isSettling||isStartingHand" @click="onStartOrNextHand">{{isStartingHand?'시작 중...':'다음 핸드 시작'}}</button>
        </div>
      </section>
    </main>
    <footer class="dock">
      <PokerTableChat class="seven-table-chat" />
      <div class="mine" :class="{turn:isHumanTurn}" :data-seven-seat="humanSeat?.seatIndex">
        <div class="own-emote-anchor"><PokerSeatReaction :seat="humanSeat" own /></div>
        <div class="mine-head"><span>{{humanSeat?.folded?'내 핸드 · FOLD':humanSeat?'MY HAND':'빈 좌석에 착석'}}</span><PokerVoiceStatus :seat="humanSeat" /></div>
        <SevenCardLiveHand v-if="humanSeat" :key="handNumber+':'+humanSeat.seatIndex" :cards="humanSeat.cards" :seat-index="humanSeat.seatIndex" :pending="pending" :folded="humanSeat.folded" />
        <div v-else class="seat-picker"><button v-for="seat in dedupedSeats.filter(s=>s.isEmpty||s.isBot)" :key="seat.seatIndex" :disabled="isSitting" @click="onSitSeat(seat)">{{seat.seatIndex+1}}번 {{seat.isBot?'AI':'좌석'}}</button><span v-if="!dedupedSeats.length">좌석 확인 중...</span></div>
        <div v-if="humanSeat" class="mine-sub">
          스택 {{ humanSeat.stack.toLocaleString() }} ·
          <PokerBetBadge theme="seven" label="내 베팅" :amount="Number(humanSeat.potContribution || 0)" />
        </div>
        <div v-else class="mine-sub">원하는 좌석을 선택하세요</div>
        <div v-for="pop in popups.filter(p=>p.seatIndex===humanSeat?.seatIndex)" :key="pop.id" class="seven-pop" :class="pop.kind.toLowerCase()">{{pop.kind}}<small v-if="pop.amount">+{{pop.amount.toLocaleString()}}</small></div>
      </div>
      <SevenCardActions :enabled="isHumanTurn&&!isSubmitting&&!dealing" :can-raise="canRaise&&!dealing" :call="callAmount" :raise2="Math.max(0,raise2Target-(humanSeat?.roundBet||0))" :raise3="Math.max(0,raise3Target-(humanSeat?.roundBet||0))" :stack="humanSeat?.stack||0" @action="onTableAction" />
    </footer>
    <SevenCardEffects :flights="flights" />
    <SevenCardGuide v-if="showHandGuide" @close="showHandGuide=false" />

    <div v-if="showRules" class="guide-backdrop" @click.self="showRules = false">
      <div class="guide-modal">
        <div class="guide-head">
          <h3>세븐 포커 기본 룰</h3>
          <button class="guide-close" @click="showRules = false">✕ 닫기</button>
        </div>
        <div class="guide-list">
          <div class="guide-item"><div class="g-body"><div class="g-name">1. 카드 구성</div><div class="g-desc">총 7장 중 히든 3장(1·2·7번째), 오픈 4장(3~6번째)으로 진행합니다.</div></div></div>
          <div class="guide-item"><div class="g-body"><div class="g-name">2. 베팅 라운드</div><div class="g-desc">처음 3장을 받은 후 베팅하고, 4구·5구·6구·7구마다 한 장씩 받아 베팅합니다. 이후 쇼다운에서 가장 높은 5장 족보가 승리합니다.</div></div></div>
          <div class="guide-item"><div class="g-body"><div class="g-name">3. 멀티플레이</div><div class="g-desc">빈 좌석이나 AI 좌석을 클릭해 착석하며, 핸드 도중 착석 시 다음 핸드부터 참여합니다.</div></div></div>
        </div>
      </div>
    </div>
  </div>
</template>

<!-- src/three/rooms/holdem/SeotdaGameView.vue -->
<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoomGuards } from './useRoomGuards.js';

const props = defineProps({
  mode: { type: String, default: 'seotda' },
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
  notifyRoomLock,
  syncQueueAndLock,
  bindGuardSocket,
} = useRoomGuards(() => props.socket);

const BB = 1000;
const PING_AMOUNT = 1000;

const pokerVariant = ref('SEOTDA');
const scopedRoomId = computed(() => `${props.roomId}:SEOTDA`);
const selectedBotCount =ref(1);
const autoNextHand = ref(false);
const showRules = ref(false);
const showJokboSidebar = ref(true);
const displayBalance = ref(Math.max(0, Number(props.chipBalance || 0)));

const seats = ref([]);
const phase = ref('IDLE'); // IDLE | BET_1 | DISCARD_ONE | BET_2 | SHOWDOWN | FINISHED
const activeTurnIdx = ref(-1);
const firstActorIdx = ref(-1);
const handNumber = ref(0);
const currentBet = ref(0);
const lastRaiseAmount = ref(BB);
const logs = ref([]);
const resultBanner = ref(null);
const winnerShowcase = ref(null);
const isSettling = ref(false);
const isDiscarding = ref(false);
const selectedDiscardId = ref(null);
const modeSwitchNotice = ref('');

let autoNextTimer = null;
let isSitting = false;
let isRevertingVariant = false;
let lastSettledHandNo = 0;

const JOKBO_LIST = [
  { rank: '1위', name: '38광땡', desc: '3광 + 8광 (최상위 족보)', thumbs: ['3-kwang', '8-kwang'] },
  { rank: '2위', name: '18광땡 / 13광땡', desc: '1광+8광 또는 1광+3광', thumbs: ['1-kwang', '8-kwang'] },
  { rank: '3위', name: '장땡 ~ 1땡', desc: '같은 월 2장 (10땡 > 9땡 > ... > 1땡)', thumbs: ['10-yul', '10-yul'] },
  { rank: '4위', name: '알리', desc: '1월 + 2월', thumbs: ['1-kwang', '2-yul'] },
  { rank: '5위', name: '독사', desc: '1월 + 4월', thumbs: ['1-kwang', '4-yul'] },
  { rank: '6위', name: '구삥', desc: '1월 + 9월', thumbs: ['1-kwang', '9-yul'] },
  { rank: '7위', name: '장삥', desc: '1월 + 10월', thumbs: ['1-kwang', '10-yul'] },
  { rank: '8위', name: '장사', desc: '4월 + 10월', thumbs: ['4-yul', '10-yul'] },
  { rank: '9위', name: '세륙', desc: '4월 + 6월', thumbs: ['4-yul', '6-yul'] },
  { rank: '10위', name: '갑오 ~ 망통', desc: '(월 합 % 10), 9끗이 최고 · 0끗 망통', thumbs: ['9-yul', '10-yul'] },
];

watch(
  () => props.chipBalance,
  (val) => {
    displayBalance.value = Math.max(0, Number(val || 0));
  },
);

const isHandInProgress = computed(
  () => !['IDLE', 'SHOWDOWN', 'FINISHED'].includes(String(phase.value || 'IDLE').toUpperCase()),
);

watch(pokerVariant, (next, prev) => {
  if (isRevertingVariant) {
    isRevertingVariant = false;
    return;
  }
  if (next === 'SEOTDA') return;

  if (isHandInProgress.value) {
    isRevertingVariant = true;
    pokerVariant.value = prev || 'SEOTDA';
    modeSwitchNotice.value = '핸드 진행 중에는 게임 모드를 변경할 수 없습니다.';
    notifyRoomLock(modeSwitchNotice.value);
    return;
  }

  modeSwitchNotice.value = '';
  clearTimeout(autoNextTimer);
  if (props.socket?.connected) {
    props.socket.emit('room:leave', {
      roomId: scopedRoomId.value,
      userId: getUserId(),
    });
  }
  const modeCode = next === 'SEVEN_CARD' ? 'sevencard' : 'holdem';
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
const rightOpponents = computed(() => opponentSeats.value.slice(2, 4));

const totalPot = computed(() =>
  dedupedSeats.value.reduce((sum, s) => sum + Number(s.potContribution || 0), 0),
);

const callAmount = computed(() => {
  const me = humanSeat.value;
  if (!me || me.folded) return 0;
  return Math.max(0, Number(currentBet.value || 0) - Number(me.roundBet || 0));
});

const isHumanTurn = computed(() => {
  const active = dedupedSeats.value.find((s) => s.seatIndex === activeTurnIdx.value);
  return Boolean(active?.isHuman && !active.folded && isHandInProgress.value);
});

const canActBet = computed(
  () => isHumanTurn.value && !isSettling.value && phase.value !== 'DISCARD_ONE',
);

const isDiscardStage = computed(() => {
  const cards = humanSeat.value?.cards || [];
  return (phase.value === 'DISCARD_ONE' || cards.length === 3) && !humanSeat.value?.folded;
});

const previewRemainingCards = computed(() => {
  const cards = humanSeat.value?.cards || [];
  if (!selectedDiscardId.value) return cards.slice(0, 2);
  return cards.filter((c) => String(c?.id ?? c?.label) !== String(selectedDiscardId.value));
});

const currentTurnName = computed(() => {
  const active = dedupedSeats.value.find((s) => s.seatIndex === activeTurnIdx.value);
  return active?.name || '대기/정산';
});

function getUserId() {
  return props.user?.userId ?? props.user?.id ?? props.socket?.id ?? null;
}

function isCardVisible(seat, card) {
  if (!card || card.hidden) return false;
  if (seat?.isHuman || phase.value === 'SHOWDOWN') return true;
  return card.open === true;
}

function resolveHwatuImg(card) {
  if (!card) return '';
  const month = Number(card.month ?? card.rank ?? 0);
  const rawKind = String(card.kind || card.tag || '').toLowerCase();
  const kind =
    rawKind === 'kwang' || rawKind === 'yul' || rawKind === 'tti' || rawKind === 'pi'
      ? rawKind
      : [1, 3, 8].includes(month)
        ? 'kwang'
        : 'yul';

  const raw = card.image || `/images/hwatu/${month}-${kind}.jpg`;
  if (/^https?:\/\//i.test(raw)) return raw;

  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  if (base && path.startsWith(`${base}/`)) return path;
  return `${base}${path}`;
}

function sitFirstAvailableSeat() {
  return new Promise((resolve) => {
    if (!props.socket?.connected) return resolve(false);
    const target =
      dedupedSeats.value.find((s) => s.isEmpty) ||
      dedupedSeats.value.find((s) => s.isBot);
    if (!target) return resolve(false);

    isSitting = true;
    props.socket.emit(
      'table:sit',
      {
        roomId: scopedRoomId.value,
        seatIndex: target.seatIndex,
        userId: getUserId(),
        nickname: props.user?.nickname || 'PLAYER',
        avatar: '🎴',
        stack: Number(displayBalance.value || 0),
        gameType: 'SEOTDA', // SevenCardGameView는 'SEVEN_CARD'
        replaceBot: true,
      },
      (res) => {
        isSitting = false;
        if (!res?.ok) {
          notifyRoomLock(res?.reason || res?.message || '좌석 착석에 실패했습니다.');
          return resolve(false);
        }
        resolve(true);
      },
    );
  });
}

async function onStartOrNextHand() {
  clearTimeout(autoNextTimer);
  selectedDiscardId.value = null;
  isDiscarding.value = false;
  if (!props.socket?.connected) return;

  if (!humanSeat.value) {
    const sat = await sitFirstAvailableSeat();
    if (!sat) return;
  }

  props.socket.emit('table:start', { roomId: scopedRoomId.value }, (res) => {
    if (!res?.ok) {
      const msg = res?.reason || res?.message || '핸드를 시작할 수 없습니다.';
      notifyRoomLock(msg);
      console.warn('[GAME] 핸드 시작 거부:', msg);
    }
  });
}

// <script setup> 안 resolveHwatuImg 근처에 추가
const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

function resolveJokboThumb(thumbKey) {
  if (!thumbKey) return `${BASE_URL}/images/hwatu/1-kwang.jpg`;
  return `${BASE_URL}/images/hwatu/${thumbKey}.jpg`;
}

function onHwatuImgError(e) {
  const img = e?.target;
  if (!img || img.dataset.fallbackDone === '1') return;
  img.dataset.fallbackDone = '1';
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  img.src = `${base}/images/hwatu/1-kwang.jpg`;
}

function calcBetTarget(betType) {
  const me = humanSeat.value;
  if (!me) return 0;
  const maxBet = Number(me.roundBet || 0) + Math.max(0, Number(me.stack || 0));
  const pot = Number(totalPot.value || 0);
  const base = Math.max(Number(currentBet.value || 0), PING_AMOUNT);

  switch (betType) {
    case 'PING':
      return Math.min(maxBet, base + PING_AMOUNT);
    case 'DDADANG':
      return Math.min(maxBet, base + Math.max(PING_AMOUNT, Number(lastRaiseAmount.value || BB) * 2));
    case 'CALL':
      return Math.min(maxBet, Number(currentBet.value || 0));
    case 'HALF':
      return Math.min(maxBet, Number(currentBet.value || 0) + Math.max(PING_AMOUNT, Math.floor(pot * 0.5)));
    case 'ALLIN':
      return maxBet;
    default:
      return 0;
  }
}

function onSelectDiscardCard(card) {
  if (!isDiscardStage.value || !card) return;
  const key = String(card.id ?? card.label);
  selectedDiscardId.value = selectedDiscardId.value === key ? null : key;
}

function onConfirmDiscardOne() {
  const cards = humanSeat.value?.cards || [];
  if (cards.length < 3 || isDiscarding.value) return;

  const targetKey = selectedDiscardId.value ?? String(cards[cards.length - 1]?.id ?? '');
  const discarded = cards.find((c) => String(c?.id ?? c?.label) === targetKey) || cards[cards.length - 1];

  if (props.socket?.connected) {
    isDiscarding.value = true;
    props.socket.emit(
      'table:action',
      {
        roomId: scopedRoomId.value,
        type: 'DISCARD_ONE',
        discardCardId: discarded?.id ?? null,
        discardCard: discarded ?? null,
      },
      (res) => {
        isDiscarding.value = false;
        if (res?.ok) selectedDiscardId.value = null;
        else console.warn('[SEOTDA] 패 버리기 거부:', res?.reason);
      },
    );
  }
}

function onBetAction(type) {
  if (!props.socket?.connected || !isHumanTurn.value) return;
  const target = calcBetTarget(type);
  props.socket.emit(
    'table:action',
    {
      roomId: scopedRoomId.value,
      type,
      raiseTo: target,
    },
    (res) => {
      if (!res?.ok && res?.reason) {
        console.warn('[SEOTDA] 베팅 거부:', res?.reason);
      }
    },
  );
}

function onSitSeat(seat) {
  if (isSitting || !props.socket?.connected) return;
  const seatIndex = Number.isInteger(seat?.seatIndex) ? seat.seatIndex : -1;
  if (seatIndex < 0) return;

  isSitting = true;
  props.socket.emit(
    'table:sit',
    {
      roomId: scopedRoomId.value,
      seatIndex,
      userId: getUserId(),
      nickname: props.user?.nickname || 'PLAYER',
      avatar: '🎴',
      stack: Number(displayBalance.value || 0),
      gameType: 'SEOTDA',
      replaceBot: true,
    },
    (res) => {
      isSitting = false;
      if (!res?.ok) {
        notifyRoomLock(res?.reason || res?.message || '라운드 진행 중에는 좌석을 이동할 수 없습니다.');
        return;
      }
      if (res?.queuedForNextHand) {
        notifyRoomLock('대기중... 다음 라운드부터 입장합니다.');
      };
    },
  );
}

function onChangeBotCount() {
  if (!props.socket?.connected) return;
  props.socket.emit(
    'table:setAiCount',
    { roomId: scopedRoomId.value, aiCount: Number(selectedBotCount.value) },
    (res) => {
      if (res?.ok && typeof res.aiCount === 'number') selectedBotCount.value = res.aiCount;
    },
  );
}

function onStartOrNextHand() {
  clearTimeout(autoNextTimer);
  selectedDiscardId.value = null;
  isDiscarding.value = false;
  if (!props.socket?.connected) return;
  props.socket.emit('table:start', { roomId: scopedRoomId.value }, (res) => {
    if (!res?.ok && res?.reason) console.warn('[SEOTDA] 핸드 시작 대기:', res.reason);
  });
}

function onExit() {
  clearTimeout(autoNextTimer);
  if (props.socket?.connected) {
    props.socket.emit('room:leave', {
      roomId: scopedRoomId.value,
      userId: getUserId(),
    });
  }
  emit('exit');
}

const prevRoundBets = new Map();
const thrownChips = ref([]);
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

function resolveMySettlement(settlements = [], mySeatIndex = -1) {
  const myUserId = String(getUserId() ?? '');
  const mySocketId = String(props.socket?.id ?? '');
  const myNickname = String(props.user?.nickname ?? '');

  return (Array.isArray(settlements) ? settlements : []).find((item) => {
    if (!item) return false;
    if (mySocketId && item.socketId && String(item.socketId) === mySocketId) return true;
    if (myUserId && item.userId && String(item.userId) === myUserId) return true;
    if (Number.isInteger(item.seatIndex) && item.seatIndex === mySeatIndex) return true;
    if (myNickname && item.nickname && String(item.nickname) === myNickname) return true;
    return false;
  });
}

function handleTableState(state) {
  if (!state || state.roomId !== scopedRoomId.value || !Array.isArray(state.seats)) return;
  if (state.gameType && state.gameType !== 'SEOTDA') return;
  syncQueueAndLock(state);
  
  if (typeof state.aiCount === 'number') selectedBotCount.value = state.aiCount;

  const myUserId = String(getUserId() ?? '');
  const mySocketId = String(props.socket?.id ?? '');

  state.seats.forEach((s) => {
  const key = `${state.handNo || 0}:${s.seatIndex}`;
  const prevBet = Number(prevRoundBets.get(key) ?? 0);
  const nextBet = Number(s.roundBet || 0);
  if (nextBet > prevBet && !s.isEmpty) {
    const isMe =
      s.type === 'human' &&
      ((props.socket?.id && String(s.socketId) === String(props.socket.id)) ||
        (getUserId() && String(s.userId) === String(getUserId())));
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
      avatar: s.avatar || (s.isEmpty ? '+' : '🎴'),
      stack: Number(s.stack || 0),
      cards: Array.isArray(s.cards) ? s.cards : [],
      folded: Boolean(s.folded),
      roundBet: Number(s.roundBet || 0),
      potContribution: Number(s.potContribution || 0),
      handLabel: s.handLabel || '',
    };
  });

  if (state.game) {
    roundNumber.value = Number(state.game.roundNumber || 0);
    currentBet.value = Number(state.game.currentBet || 0);
    activeTurnIdx.value = Number(state.game.activeTurnIdx ?? -1);
    firstActorIdx.value = Number(state.game.firstActorIdx ?? -1);
    handNumber.value = Number(state.handNo || 0);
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

    const handNo = Number(state.handNo || mySettle?.handNo || 0);
    if (mySettle && handNo > lastSettledHandNo && settledDelta !== 0) {
      lastSettledHandNo = handNo;
      emit('settle', {
        delta: settledDelta,
        memo: `SEOTDA MULTI HAND #${handNo}`,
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
      if (!isSettling.value && resultBanner.value && pokerVariant.value === 'SEOTDA') {
        onStartOrNextHand();
      }
    }, 1800);
  },
);

function bindSocketSync() {
  if (!props.socket) return;
  props.socket.off('table:state', handleTableState);
  props.socket.on('table:state', handleTableState);
  bindGuardSocket();

  if (props.socket.connected) {
    props.socket.emit('room:join', {
      roomId: scopedRoomId.value,
      gameType: 'SEOTDA', // 각 뷰에 맞게 'SEOTDA' / 'SEVEN_CARD'
      user: {
        userId: getUserId(),
        nickname: props.user?.nickname || 'PLAYER',
      },
    });
    props.socket.emit('table:setGameType', { roomId: scopedRoomId.value, gameType: 'SEOTDA' });
    props.socket.emit('table:sync', { roomId: scopedRoomId.value, gameType: 'SEOTDA' });
  }
}

onMounted(() => {
  if (props.socket) {
    bindSocketSync();
    props.socket.on('connect', bindSocketSync);
  }
});

onBeforeUnmount(() => {
  clearTimeout(autoNextTimer);
  if (props.socket) {
    props.socket.off('connect', bindSocketSync);
    props.socket.off('table:state', handleTableState);
  }
});
</script>

<template>
  <div class="seotda-view">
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
          <span class="tag">SEOTDA · 섯다</span>
          <select
            v-model="pokerVariant"
            class="mode-dropdown"
            aria-label="게임 모드 선택"
            :disabled="isHandInProgress"
          >
            <option value="HOLDEM">텍사스 홀덤</option>
            <option value="SEVEN_CARD">세븐 포커</option>
            <option value="SEOTDA">섯다🎴</option>
          </select>
        </div>
        <span class="round-pill">{{ phase }}</span>
        <span class="meta">HAND #{{ handNumber }}</span>
        <span class="turn-info">턴: <strong>{{ currentTurnName }}</strong></span>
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
        <button class="guide-btn" @click="showJokboSidebar = !showJokboSidebar">
          {{ showJokboSidebar ? '📖 족보 숨기기' : '📖 족보 보기' }}
        </button>
        <button class="rules-btn" @click="showRules = true">📜 룰</button>
        <button class="exit" @click="onExit">✕ 나가기</button>
      </div>
    </header>

    <div class="body-row">
      <main class="stage">
        <div class="col">
          <div
            v-for="s in leftOpponents"
            :key="s.id"
            class="seat-card"
            :class="{ empty: s.isEmpty, turn: s.seatIndex === activeTurnIdx, folded: s.folded }"
            @click="s.isEmpty || s.isBot ? onSitSeat(s) : null"
          >
            <div class="seat-head">
              <span class="avatar">{{ s.avatar }}</span>
              <div>
                <div class="name">
                  {{ s.name }}
                  <em v-if="s.seatIndex === firstActorIdx" class="badge first">선</em>
                  <em v-if="s.queuedForNextHand" class="badge wait">다음판 대기</em>
                </div>
                <div class="stack">{{ s.isEmpty ? '클릭하여 착석' : `${s.stack.toLocaleString()} 칩` }}</div>
              </div>
            </div>
            <div class="seat-cards">
              <div
                v-for="(c, i) in s.cards"
                :key="c?.id || i"
                class="hwatu-card"
                :class="{ hidden: !isCardVisible(s, c) }"
              >
                <img
                  v-if="isCardVisible(s, c)"
                  :src="resolveHwatuImg(c)"
                  :alt="c?.label || `${c?.month ?? ''}월`"
                  @error="onHwatuImgError($event, c)"
                />
                <span v-else class="card-back">✦</span>
              </div>
            </div>
          </div>
        </div>

        <section class="felt">
          <div class="pot-box">
            <div class="pot-row">
              <span>판돈(POT)</span>
              <strong class="pot-val">{{ totalPot.toLocaleString() }} 칩</strong>
            </div>
            <div class="pot-row sub">
              <span>현재 콜</span>
              <span>{{ callAmount.toLocaleString() }} 칩</span>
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

          <div v-if="isDiscardStage" class="discard-box">
            <div class="discard-title">3장 중 <b>버릴 1장</b>을 선택하세요</div>
            <div class="discard-cards">
              <button
                v-for="(c, i) in humanSeat?.cards || []"
                :key="c?.id || i"
                type="button"
                class="discard-card-btn"
                :class="{ selected: selectedDiscardId === String(c?.id ?? c?.label) }"
                @click="onSelectDiscardCard(c)"
              >
                <img
                  :src="resolveHwatuImg(c)"
                  :alt="c?.label || '패'"
                  @error="onHwatuImgError($event, c)"
                />
                <span>{{ selectedDiscardId === String(c?.id ?? c?.label) ? '버림 선택' : '유지' }}</span>
              </button>
            </div>
            <button type="button" class="confirm-discard-btn" :disabled="isDiscarding" @click="onConfirmDiscardOne">
              {{ isDiscarding ? '확정 중...' : '선택한 1장 버리고 확정' }}
            </button>
          </div>

          <button
            v-if="phase === 'IDLE' && !resultBanner"
            type="button"
            class="b-btn"
            @click="onStartOrNextHand"
          >
            핸드 시작
          </button>

          <div v-if="resultBanner" class="banner">
            <div class="b-title">{{ winnerShowcase?.winnerName || resultBanner.title }}</div>
            <div class="b-sub">{{ resultBanner.subtitle }}</div>
            <button type="button" class="b-btn" :disabled="isSettling" @click="onStartOrNextHand">
              {{ isSettling ? '정산 중...' : '다음 핸드 시작' }}
            </button>
          </div>
        </section>

        <div class="col">
          <div
            v-for="s in rightOpponents"
            :key="s.id"
            class="seat-card"
            :class="{ empty: s.isEmpty, turn: s.seatIndex === activeTurnIdx, folded: s.folded }"
            @click="s.isEmpty || s.isBot ? onSitSeat(s) : null"
          >
            <div class="seat-head">
              <span class="avatar">{{ s.avatar }}</span>
              <div>
                <div class="name">
                  {{ s.name }}
                  <em v-if="s.seatIndex === firstActorIdx" class="badge first">선</em>
                  <em v-if="s.queuedForNextHand" class="badge wait">다음판 대기</em>
                </div>
                <div class="stack">{{ s.isEmpty ? '클릭하여 착석' : `${s.stack.toLocaleString()} 칩` }}</div>
              </div>
            </div>
            <div class="seat-cards">
              <div
                v-for="(c, i) in s.cards"
                :key="c?.id || i"
                class="hwatu-card"
                :class="{ hidden: !isCardVisible(s, c) }"
              >
                <img
                  v-if="isCardVisible(s, c)"
                  :src="resolveHwatuImg(c)"
                  :alt="c?.label || '상대 패'"
                  class="hwatu-mini"
                  @error="onHwatuImgError($event, c)"
                />
                <span v-else class="card-back">✦</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <aside v-if="showJokboSidebar" class="jokbo-aside">
        <div class="jokbo-head">
          <h3>섯다 족보 가이드</h3>
          <span v-if="humanSeat?.handLabel" class="my-jokbo">{{ humanSeat.handLabel }}</span>
        </div>
        <div v-if="isDiscardStage" class="preview-strip">
          <div class="preview-label">남을 2장 미리보기</div>
          <div class="preview-imgs">
            <img
              v-for="(c, i) in previewRemainingCards"
              :key="c?.id || i"
              :src="resolveHwatuImg(c)"
              alt="남은 패"
              @error="onHwatuImgError($event, c)"
            />
          </div>
        </div>
        <ul class="jokbo-list">
          <li v-for="j in JOKBO_LIST" :key="j.name">
            <span class="j-rank">{{ j.rank }}</span>
            <div class="j-thumbs">
              <img
                v-for="(t, ti) in j.thumbs"
                :key="`${j.name}-${ti}`"
                :src="resolveJokboThumb(t)"
                :alt="t"
                @error="onHwatuImgError"
              />
              </div>
            <div>
              <div class="j-name">{{ j.name }}</div>
              <div class="j-desc">{{ j.desc }}</div>
            </div>
          </li>
        </ul>
      </aside>
    </div>

    <footer class="dock">
      <div class="logs">
        <div class="logs-title">진행 로그</div>
        <div class="logs-body">
          <div v-for="(line, i) in logs" :key="i" class="log-line" :class="{ latest: i === 0 }">{{ line }}</div>
        </div>
      </div>

      <div class="mine" :class="{ turn: isHumanTurn, folded: Boolean(humanSeat?.folded) }">
        <div class="mine-head">
          <span>내 패</span>
          <span v-if="humanSeat?.handLabel" class="eval">{{ humanSeat.handLabel }}</span>
        </div>
        <div class="mine-cards">
          <img
            v-for="(c, i) in humanSeat?.cards || []"
            :key="c?.id || i"
            :src="resolveHwatuImg(c)"
            class="hwatu-mine"
            alt="내 패"
            @error="onHwatuImgError($event, c)"
          />
        </div>
        <div class="mine-sub">
          스택 {{ Number(humanSeat?.stack || 0).toLocaleString() }} · 투입 {{ Number(humanSeat?.potContribution || 0).toLocaleString() }}
        </div>
      </div>

      <div class="bet-grid">
        <button class="b die" :disabled="!isHumanTurn || isSettling" @click="onBetAction('FOLD')">다이</button>
        <button class="b ping" :disabled="!canActBet" @click="onBetAction('PING')">삥</button>
        <button class="b ddadang" :disabled="!canActBet" @click="onBetAction('DDADANG')">따당</button>
        <button class="b call" :disabled="!canActBet || callAmount <= 0" @click="onBetAction('CALL')">
          콜 ({{ callAmount.toLocaleString() }})
        </button>
        <button class="b half" :disabled="!canActBet" @click="onBetAction('HALF')">하프</button>
        <button class="b allin" :disabled="!canActBet" @click="onBetAction('ALLIN')">올인</button>
      </div>
    </footer>

    <div v-if="showRules" class="modal-backdrop" @click.self="showRules = false">
      <div class="modal-card">
        <h3>섯다 진행 요약</h3>
        <p>1. 3장 패를 받으면 버릴 1장을 선택해 확정합니다 (옆 족보 참고).</p>
        <p>2. 남은 2장 조합으로 다이 · 삥 · 따당 · 콜 · 하프 · 올인 베팅을 진행합니다.</p>
        <button type="button" class="b-btn" @click="showRules = false">닫기</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.seotda-view {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 18px;
  color: #f8fafc;
  background: radial-gradient(circle at 50% 35%, #164e34 0%, #0b2d1e 68%, #061810 100%);
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(7, 22, 16, 0.92);
  border: 1px solid rgba(251, 191, 36, 0.35);
}
.left, .right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.title-col { display: flex; flex-direction: column; gap: 3px; }
.tag { padding: 3px 9px; border-radius: 6px; border: 1px solid #fbbf24; color: #fde047; font-size: 12px; font-weight: 900; }
.mode-dropdown, .ai-select-wrap select { background: #0f172a; color: #fde047; border: 1px solid rgba(251, 191, 36, 0.45); border-radius: 6px; padding: 3px 8px; font-size: 12px; }
.round-pill { padding: 3px 10px; border-radius: 999px; background: rgba(251, 191, 36, 0.16); color: #fde047; font-size: 12px; font-weight: 800; }
.mode-notice { font-size: 11px; color: #fca5a5; font-weight: 700; }
.bal strong, .turn-info strong { color: #fde047; }
.ai-select-wrap, .auto-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px; background: rgba(15, 23, 42, 0.8); font-size: 12px; }
.guide-btn, .rules-btn, .exit { padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 800; cursor: pointer; }
.guide-btn { background: rgba(251, 191, 36, 0.16); border: 1px solid #fbbf24; color: #fde047; }
.rules-btn { background: rgba(56, 189, 248, 0.16); border: 1px solid #38bdf8; color: #7dd3fc; }
.exit { background: rgba(239, 68, 68, 0.2); border: 1px solid #f87171; color: #fecaca; }

.body-row { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 310px; gap: 14px; }
.stage { display: grid; grid-template-columns: 270px 1fr 270px; gap: 14px; align-items: center; }
.col { display: flex; flex-direction: column; gap: 14px; }
.seat-card { padding: 12px; border-radius: 14px; background: rgba(8, 24, 17, 0.88); border: 1px solid rgba(251, 191, 36, 0.25); display: flex; flex-direction: column; gap: 8px; }
.seat-card.turn { border-color: #fde047; box-shadow: 0 0 16px rgba(253, 224, 71, 0.35); }
.seat-card.folded { opacity: 0.5; filter: grayscale(80%); }
.seat-head { display: flex; gap: 10px; align-items: center; }
.avatar { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: rgba(251, 191, 36, 0.18); }
.name { font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 6px; }
.badge { font-style: normal; font-size: 10px; padding: 1px 6px; border-radius: 999px; }
.badge.first { background: #fde047; color: #0f172a; }
.badge.wait { background: #38bdf8; color: #0f172a; }
.stack { font-size: 11px; color: #cbd5e1; }
.seat-cards { display: flex; gap: 6px; align-items: center; }
.hwatu-card {
  width: 42px;
  height: 64px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.25);
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.85);
}
.hwatu-card img,
.hwatu-mini {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.card-back { color: #fde047; font-size: 14px; font-weight: 900; }

.felt {
  min-height: 290px;
  border-radius: 120px;
  border: 5px solid rgba(251, 191, 36, 0.45);
  background: radial-gradient(ellipse at center, #1b6b45 0%, #10492e 80%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 18px;
}
.pot-box { min-width: 220px; padding: 10px 16px; border-radius: 12px; background: rgba(6, 18, 12, 0.85); border: 1px solid rgba(251, 191, 36, 0.45); }
.pot-row { display: flex; justify-content: space-between; font-size: 14px; font-weight: 800; }
.pot-row.sub { font-size: 12px; color: #cbd5e1; margin-top: 3px; }
.pot-val { color: #fde047; }

.discard-box { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 14px; background: rgba(6, 18, 12, 0.92); border: 1px solid #fde047; }
.discard-title { font-size: 13px; color: #fde047; }
.discard-cards { display: flex; gap: 10px; }
.discard-card-btn { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px; border-radius: 10px; border: 2px solid transparent; background: rgba(255, 255, 255, 0.06); color: #f8fafc; cursor: pointer; }
.discard-card-btn.selected { border-color: #f87171; background: rgba(239, 68, 68, 0.25); }
.discard-card-btn img { width: 58px; height: 88px; border-radius: 6px; object-fit: cover; }
.confirm-discard-btn, .b-btn { padding: 8px 18px; border-radius: 10px; border: none; background: linear-gradient(135deg, #f59e0b, #fde047); color: #0f172a; font-weight: 900; cursor: pointer; }

.jokbo-aside {
  border-radius: 14px;
  padding: 14px;
  background: rgba(7, 19, 14, 0.92);
  border: 1px solid rgba(251, 191, 36, 0.35);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.jokbo-head { display: flex; justify-content: space-between; align-items: center; }
.jokbo-head h3 { margin: 0; font-size: 15px; color: #fde047; }
.my-jokbo { font-size: 12px; font-weight: 900; padding: 2px 8px; border-radius: 999px; background: rgba(251, 191, 36, 0.2); color: #fde047; }
.preview-strip { padding: 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.05); }
.preview-label { font-size: 11px; color: #cbd5e1; margin-bottom: 6px; }
.preview-imgs { display: flex; gap: 8px; }
.preview-imgs img { width: 46px; height: 70px; border-radius: 6px; object-fit: cover; }
.jokbo-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
.jokbo-list li { display: flex; gap: 10px; padding: 7px 9px; border-radius: 8px; background: rgba(15, 23, 42, 0.7); font-size: 12px; }
.j-rank { min-width: 34px; color: #fbbf24; font-weight: 900; }
.j-name { font-weight: 800; color: #f8fafc; }
.j-desc { font-size: 11px; color: #94a3b8; }

.dock {
  display: grid;
  grid-template-columns: 260px 1fr 360px;
  gap: 14px;
  padding: 12px 16px;
  border-radius: 16px;
  background: rgba(7, 22, 16, 0.94);
  border: 1px solid rgba(251, 191, 36, 0.35);
}
.logs { background: rgba(4, 12, 8, 0.8); border-radius: 10px; padding: 8px; max-height: 118px; display: flex; flex-direction: column; gap: 4px; }
.logs-title { font-size: 11px; font-weight: 800; color: #fde047; }
.logs-body { overflow-y: auto; font-size: 11px; color: #94a3b8; }
.log-line.latest { color: #fde047; font-weight: 800; }

.mine { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; }
.mine-head { display: flex; gap: 8px; align-items: center; font-weight: 800; }
.eval { padding: 2px 8px; border-radius: 999px; background: rgba(251, 191, 36, 0.2); color: #fde047; font-size: 12px; }
.mine-cards { display: flex; gap: 8px; }
.hwatu-mine { width: 54px; height: 82px; border-radius: 8px; object-fit: cover; }
.mine-sub { font-size: 12px; color: #cbd5e1; }

.bet-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; align-content: center; }
.b { padding: 10px 6px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.18); font-size: 12px; font-weight: 900; cursor: pointer; }
.b:disabled { opacity: 0.35; cursor: not-allowed; }
.b.die { background: rgba(239, 68, 68, 0.25); color: #fecaca; }
.b.ping { background: rgba(148, 163, 184, 0.25); color: #f8fafc; }
.b.ddadang { background: rgba(56, 189, 248, 0.25); color: #bae6fd; }
.b.call { background: rgba(34, 197, 94, 0.25); color: #bbf7d0; }
.b.half { background: linear-gradient(135deg, #f59e0b, #fde047); color: #0f172a; }
.b.allin { background: linear-gradient(135deg, #ef4444, #f97316); color: #fff; }

.banner { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 95; padding: 20px 26px; border-radius: 18px; background: rgba(10, 18, 14, 0.96); border: 2px solid #fde047; text-align: center; display: flex; flex-direction: column; gap: 8px; }
.b-title { font-size: 22px; font-weight: 900; color: #fde047; }
.modal-backdrop { position: fixed; inset: 0; z-index: 100; background: rgba(0, 0, 0, 0.72); display: grid; place-items: center; }
.modal-card { width: min(420px, 90vw); padding: 20px; border-radius: 14px; background: #0f172a; border: 1px solid #fde047; display: flex; flex-direction: column; gap: 10px; }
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
.j-thumbs {
  display: flex;
  gap: 4px;
  align-items: center;
  flex-shrink: 0;
}
.j-thumbs img {
  width: 28px;
  height: 42px;
  border-radius: 4px;
  object-fit: cover;
  border: 1px solid rgba(251, 191, 36, 0.35);
}
</style>
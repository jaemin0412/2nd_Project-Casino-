<!-- src/three/rooms/holdem/SeotdaGameView.vue -->
<script setup>
import PokerBetBadge from './social/PokerBetBadge.vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { usePokerVoice } from './voice/usePokerVoice.js';
import PokerExitButton from './social/PokerExitButton.vue';
import { usePokerSocial } from './social/usePokerSocial.js';
import PokerTableChat from './social/PokerTableChat.vue';
import PokerSeatReaction from './social/PokerSeatReaction.vue';
import PokerVoiceStatus from './voice/PokerVoiceStatus.vue';
import { useRoomGuards } from './useRoomGuards.js';
import { usePokerExit } from './usePokerExit.js';
import SeotdaSeat from './seotda/SeotdaSeat.vue';
import SeotdaSeatPicker from './seotda/SeotdaSeatPicker.vue';
import SeotdaCard from './seotda/SeotdaCard.vue';
import SeotdaThirdCardFocus from './seotda/SeotdaThirdCardFocus.vue';
import SeotdaScroll from './seotda/SeotdaScroll.vue';
import SeotdaEffects from './seotda/SeotdaEffects.vue';
import { useSeotdaPresentation } from './seotda/useSeotdaPresentation.js';
import { moneyPieces } from './seotda/seotdaVisuals.js';
import { evaluateSeotdaHand } from './evaluateSeotdaHand.js';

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
  handLocked,
  notifyRoomLock,
  syncQueueAndLock,
  bindGuardSocket,
} = useRoomGuards(() => props.socket);

const BB = 1000;
const PING_AMOUNT = 1000;
const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

const pokerVariant = ref('SEOTDA');
const baseRoomId = computed(() =>
  String(props.roomId || 'holdem-room-1').replace(/:(HOLDEM|SEOTDA|SEVEN_CARD)$/i, ''),
);
const scopedRoomId = computed(() => `${baseRoomId.value}:SEOTDA`);
const selectedBotCount = ref(1);
const autoNextHand = ref(false);
const showRules = ref(false);
const showJokboSidebar = ref(false);
const displayBalance = ref(Math.max(0, Number(props.chipBalance || 0)));

const seats = ref([]);
const phase = ref('IDLE'); // IDLE | BETTING_1 | DISCARD_ONE | BETTING_FINAL | SHOWDOWN | FINISHED
const roundNumber = ref(0);
const activeTurnIdx = ref(-1);
const firstActorIdx = ref(-1);
const handNumber = ref(0);
const currentBet = ref(0);
const lastRaiseAmount = ref(BB);
const serverTotalPot = ref(null);
const stageRoot = ref(null);
const resultBanner = ref(null);
const winnerShowcase = ref(null);
const isSettling = ref(false);
const isDiscarding = ref(false);
const isSitting = ref(false);
const isStartingHand = ref(false);
const selectedDiscardId = ref(null);
const modeSwitchNotice = ref('');

let autoNextTimer = null;
let isRevertingVariant = false;
let lastSettledHandNo = 0;
let hasInitialSync = false;
const presentation = useSeotdaPresentation(stageRoot, () => onConfirmDiscardOne(true));
const { flights, popups, pendingCards, extraThird, peekCardId, potCollected, remainingMs, dealing, soundEnabled } = presentation;

const JOKBO_LIST = [
  { rank: '1위', name: '38광땡', desc: '3광 + 8광 (최상위 족보)', thumbs: ['3-kwang', '8-kwang'] },
  { rank: '2위', name: '18광땡', desc: '1광 + 8광', thumbs: ['1-kwang', '8-kwang'] },
  { rank: '3위', name: '13광땡', desc: '1광 + 3광', thumbs: ['1-kwang', '3-kwang'] },
  { rank: '4위', name: '장땡 ~ 1땡', desc: '같은 월 2장 (장땡 > 9땡 > ... > 1땡)', thumbs: ['10-yul', '10-tti'] },
  { rank: '5위', name: '알리', desc: '1월 + 2월', thumbs: ['1-kwang', '2-yul'] },
  { rank: '6위', name: '독사', desc: '1월 + 4월', thumbs: ['1-kwang', '4-yul'] },
  { rank: '7위', name: '구삥', desc: '1월 + 9월', thumbs: ['1-kwang', '9-yul'] },
  { rank: '8위', name: '장삥', desc: '1월 + 10월', thumbs: ['1-kwang', '10-yul'] },
  { rank: '9위', name: '장사', desc: '4월 + 10월', thumbs: ['4-yul', '10-yul'] },
  { rank: '10위', name: '세륙', desc: '4월 + 6월', thumbs: ['4-yul', '6-yul'] },
  { rank: '11위', name: '갑오 ~ 망통', desc: '(월 합 % 10), 9끗이 최고 · 0끗 망통', thumbs: ['9-yul', '10-yul'] },
];

watch(
  () => props.chipBalance,
  (val) => {
    displayBalance.value = Math.max(0, Number(val || 0));
  },
);

const isHandInProgress = computed(
  () => !['IDLE', 'WAITING', 'SHOWDOWN', 'FINISHED', 'ENDED'].includes(String(phase.value || 'IDLE').toUpperCase()),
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
  if (props.socket) {
    props.socket.off('table:state', handleTableState);
    if (props.socket.connected) {
      props.socket.emit('room:leave', {
        roomId: scopedRoomId.value,
        userId: getUserId(),
      });
    }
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
const rightOpponents = computed(() => opponentSeats.value.slice(2, 5));
const canSelectSeat = computed(() => !isSitting.value && !viewerWaiting.value && (!humanSeat.value || !isHandInProgress.value));
const showSeatPicker = computed(() => !humanSeat.value || (!isHandInProgress.value && !humanSeat.value.cards.length));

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
  const active = dedupedSeats.value.find((s) => s.seatIndex === activeTurnIdx.value);
  return Boolean(active?.isHuman && !active.folded && isHandInProgress.value);
});

const isDiscardStage = computed(() => {
  const cards = humanSeat.value?.cards || [];
  return (
    isHandInProgress.value &&
    phase.value === 'DISCARD_ONE' && cards.length === 3 &&
    !humanSeat.value?.folded
  );
});

const focusedThirdCard = computed(() => isDiscardStage.value && peekCardId.value
  ? humanSeat.value?.cards.find(c => String(c.id) === peekCardId.value) || null
  : null);
const canFold = computed(
  () => (isHumanTurn.value || isDiscardStage.value) && !isSettling.value && !dealing.value,
);

const canActBet = computed(
  () => isHumanTurn.value && !isSettling.value && !dealing.value && phase.value !== 'DISCARD_ONE',
);

const previewRemainingCards = computed(() => {
  const cards = humanSeat.value?.cards || [];
  if (!selectedDiscardId.value) return cards.slice(0, 2);
  return cards.filter((c) => String(c?.id ?? c?.label) !== String(selectedDiscardId.value));
});

const potObjects = computed(() => potCollected.value ? [] : moneyPieces(effectiveTotalPot.value));
const ownRank = computed(() => {
  const cards = isDiscardStage.value ? previewRemainingCards.value : humanSeat.value?.cards || [];
  if (cards.length !== 2 || cards.some(c => !c || c.hidden)) return '';
  if (!isDiscardStage.value && humanSeat.value?.handLabel) return humanSeat.value.handLabel;
  const result = evaluateSeotdaHand(cards);
  if (['AMHAENG', 'DDAENG_HUNTER'].includes(result.special)) {
    const rest = (Number(cards[0].month) + Number(cards[1].month)) % 10;
    return rest === 0 ? '망통' : rest === 9 ? '갑오(9끗)' : rest + '끗';
  }
  return result.name;
});
const phaseText = computed(() => ({ IDLE:'준비', WAITING:'대기', BETTING_1:'첫 베팅', DISCARD_ONE:'패 버리기', BETTING_FINAL:'최종 베팅', SHOWDOWN:'패 공개', FINISHED:'결과' })[phase.value] || phase.value);
const winnerIsKwang = computed(() => Boolean(winnerShowcase.value?.handLabel?.includes('광땡')));
const currentTurnName = computed(() => {
  const active = dedupedSeats.value.find((s) => s.seatIndex === activeTurnIdx.value);
  return active?.name || '대기/정산';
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

function resolveHwatuImg(card) {
  if (!card || card.hidden) return '';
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

  const path = raw.startsWith('/') ? raw : `/${raw}`;
  if (BASE_URL && path.startsWith(`${BASE_URL}/`)) return path;
  return `${BASE_URL}${path}`;
}

function resolveJokboThumb(thumbKey) {
  if (!thumbKey) return `${BASE_URL}/images/hwatu/1-kwang.jpg`;
  return `${BASE_URL}/images/hwatu/${thumbKey}.jpg`;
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
      avatar: '🎴',
      stack: Number(displayBalance.value || 0),
      gameType: 'SEOTDA',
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
  if (leaving.value || isStartingHand.value || !props.socket?.connected) return;
  selectedDiscardId.value = null;
  isDiscarding.value = false;
  isStartingHand.value = true;

  try {
    if (!humanSeat.value) {
      const sitRes = await sitFirstAvailableSeat();
      if (leaving.value || !sitRes?.ok || sitRes?.queuedForNextHand) return;
    }

    const res = await emitWithAck('table:start', {
      roomId: scopedRoomId.value,
      gameType: 'SEOTDA',
      aiCount: Number(selectedBotCount.value),
    });
    if (!res?.ok) {
      const msg = res?.reason || res?.message || '핸드를 시작할 수 없습니다.';
      notifyRoomLock(msg);
      console.warn('[SEOTDA] 핸드 시작 거부:', msg);
    }
  } finally {
    isStartingHand.value = false;
  }
}

function calcBetTarget(betType) {
  const me = humanSeat.value;
  if (!me) return 0;
  const maxBet = Number(me.roundBet || 0) + Math.max(0, Number(me.stack || 0));
  const pot = Number(effectiveTotalPot.value || 0);
  const base = Math.max(Number(currentBet.value || 0), PING_AMOUNT);

  switch (betType) {
    case 'PING':
      return Math.min(maxBet, Math.max(Number(currentBet.value || 0), 0) + PING_AMOUNT);
    case 'DDADANG':
      return Math.min(
        maxBet,
        Math.max(Number(currentBet.value || 0), 0) + Math.max(BB, Number(lastRaiseAmount.value || BB)) * 2,
      );
    case 'CALL':
      return Math.min(maxBet, Number(currentBet.value || 0));
    case 'HALF':
      return Math.min(maxBet, Number(currentBet.value || 0) + Math.max(BB, Math.floor(pot * 0.5)));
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

function onConfirmDiscardOne(automatic = false) {
  const cards = humanSeat.value?.cards || [];
  if (!isDiscardStage.value || cards.length < 3 || !props.socket?.connected) return false;
  if (isDiscarding.value) return true;

  const targetKey = selectedDiscardId.value ?? String(cards[cards.length - 1]?.id ?? '');
  const discarded = automatic ? cards[Math.floor(Math.random() * cards.length)] : cards.find((c) => String(c?.id ?? c?.label) === targetKey) || cards[cards.length - 1];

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
        if (res?.ok) {
          selectedDiscardId.value = null;
        } else {
          const msg = res?.reason || '패 버리기에 실패했습니다.';
          notifyRoomLock(msg);
          console.warn('[SEOTDA] 패 버리기 거부:', msg);
        }
      },
    );
    return true;
  }
  return false;
}

function onBetAction(type) {
  if (!props.socket?.connected) return;
  if (type === 'FOLD' ? !canFold.value : !canActBet.value) return;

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
        notifyRoomLock(res.reason);
        console.warn('[SEOTDA] 베팅 거부:', res.reason);
      }
    },
  );
}

async function onSitSeat(seat) {
  if (!canSelectSeat.value || !props.socket?.connected) return;
  const seatIndex = Number.isInteger(seat?.seatIndex) ? seat.seatIndex : -1;
  if (seatIndex < 0) return;

  isSitting.value = true;
  try {
    const res = await emitWithAck('table:sit', {
      roomId: scopedRoomId.value,
      seatIndex,
      userId: getUserId(),
      nickname: props.user?.nickname || 'PLAYER',
      avatar: '🎴',
      stack: Number(displayBalance.value || 0),
      gameType: 'SEOTDA',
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

function onExit() {
  clearTimeout(autoNextTimer);
  presentation.dispose();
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
  if (state.gameType && state.gameType !== 'SEOTDA') return;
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
      avatar: s.avatar || (s.isEmpty ? '+' : '🎴'),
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
    phase.value = state.game.phase || state.game.street || 'IDLE';
    roundNumber.value = Number(state.game.roundNumber || 0);
    currentBet.value = Number(state.game.currentBet || 0);
    lastRaiseAmount.value = Number(state.game.lastRaiseAmount || BB);
    activeTurnIdx.value = Number(state.game.activeTurnIdx ?? -1);
    firstActorIdx.value = Number(state.game.firstActorIdx ?? -1);
    handNumber.value = incomingHandNo;
    winnerShowcase.value = state.game.winnerShowcase || null;
    if (phase.value !== 'DISCARD_ONE') {
      isDiscarding.value = false;
      selectedDiscardId.value = null;
    }

    presentation.sync(state, seats.value, isFirstSync);
    presentation.armDiscard(String(incomingHandNo), isDiscardStage.value);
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
    if (isFirstSync && !mySettle?.receipt && ['SHOWDOWN', 'FINISHED', 'ENDED'].includes(String(phase.value).toUpperCase())) {
      lastSettledHandNo = Math.max(lastSettledHandNo, settleHandNo);
    } else if (mySettle && settleHandNo > lastSettledHandNo && (settledDelta !== 0 || mySettle.receipt)) {
      lastSettledHandNo = settleHandNo;
      emit('settle', {
        delta: settledDelta,
        receipt: mySettle.receipt,
        memo: `SEOTDA MULTI HAND #${settleHandNo}`,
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
      if (!isSettling.value && !isStartingHand.value && resultBanner.value && pokerVariant.value === 'SEOTDA') {
        onStartOrNextHand();
      }
    }, 3000);
  },
);

function bindSocketSync() {
  if (!props.socket || pokerVariant.value !== 'SEOTDA') return;
  props.socket.off('table:state', handleTableState);
  props.socket.on('table:state', handleTableState);
  bindGuardSocket();

  if (props.socket.connected) {
    props.socket.emit('room:join', {
      roomId: scopedRoomId.value,
      gameType: 'SEOTDA',
      aiCount: Number(selectedBotCount.value),
      user: {
        userId: getUserId(),
        nickname: props.user?.nickname || 'PLAYER',
      },
    });
    props.socket.emit('table:setGameType', {
      roomId: scopedRoomId.value,
      gameType: 'SEOTDA',
    });
    props.socket.emit('table:sync', {
      roomId: scopedRoomId.value,
      gameType: 'SEOTDA',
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
      if (pokerVariant.value === 'SEOTDA') {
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
  enabled: () => pokerVariant.value === 'SEOTDA',
});

usePokerVoice({
  socket: () => props.socket,
  roomId: () => scopedRoomId.value,
  seat: () => humanSeat.value,
  enabled: () => pokerVariant.value === 'SEOTDA',
  blocked: () => showRules.value,
});

onMounted(() => {
  if (props.socket) {
    props.socket.off('connect', bindSocketSync);
    props.socket.on('connect', bindSocketSync);
    bindSocketSync();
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
  <div ref="stageRoot" class="seotda-view" @pointerdown="presentation.unlockAudio">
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
            :disabled="isHandInProgress || handLocked || leaving"
          >
            <option value="HOLDEM">텍사스 홀덤</option>
            <option value="SEVEN_CARD">세븐 포커</option>
            <option value="SEOTDA">섯다🎴</option>
          </select>
        </div>
        <span class="round-pill">{{ ['DISCARD_ONE', 'BETTING_FINAL', 'SHOWDOWN'].includes(phase) ? Math.max(2,roundNumber) : roundNumber }} 라운드 · {{ phaseText }}</span>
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
        <button class="guide-btn jokbo-toggle" :aria-pressed="showJokboSidebar" @click="showJokboSidebar = !showJokboSidebar">
          {{ showJokboSidebar ? '족보 숨기기' : '족보 보기' }}
        </button>
        <button class="rules-btn" @click="showRules = true">게임 방법</button>
        <button class="guide-btn sound-toggle" :aria-pressed="!soundEnabled" @click="presentation.toggleAudio">{{ soundEnabled ? '음소거' : '음악 켜기' }}</button>
        <PokerExitButton :queued="exitQueued" :busy="exitBusy" :in-hand="Boolean(handLocked && humanSeat)" @toggle="pokerExit.toggleExit" />
      </div>
    </header>

    <div class="body-row">
      <main class="seotda-stage">
        <div class="seat-column">
          <SeotdaSeat v-for="s in leftOpponents" :key="s.id" :seat="s" :phase="phase"
            :active="s.seatIndex === activeTurnIdx" :first="s.seatIndex === firstActorIdx"
            :pending-cards="pendingCards" :extra-third="extraThird[s.seatIndex]"
            :resolve-image="resolveHwatuImg" :selectable="canSelectSeat" @sit="onSitSeat"/>
        </div>
        <section class="seotda-felt">
          <div class="mat-texture"></div>
          <div class="felt-heading"><span>화투판</span><small>{{ phase === 'BETTING_1' ? '첫 번째 베팅' : phase === 'DISCARD_ONE' ? '패 버리기' : phase === 'BETTING_FINAL' ? '최종 베팅' : '섯다' }}</small></div>
          <div class="seotda-deck" aria-label="화투 덱">
            <i v-for="n in 6" :key="n" :style="{ transform: 'translateY(' + ((n-1)*-2) + 'px) rotate(' + (n===6 ? 3 : -2) + 'deg)' }"></i>
          </div>
          <div class="seotda-pot-pile" aria-label="모인 판돈">
            <i v-for="(coin,i) in potObjects" :key="i" class="seotda-money" :class="coin.tier"
              :style="{left:'calc(50% + '+coin.x+'px)',top:'calc(50% + '+coin.y+'px)',transform:'translate(-50%,-50%) rotate('+coin.rotation+'deg)'}"><span v-if="coin.tier.endsWith('bar')">{{coin.tier==='goldbar'?'金':'銀'}}</span></i>
          </div>
          <div class="pot-box"><span>모인 판돈</span><strong>{{ effectiveTotalPot.toLocaleString() }} <small>칩</small></strong><span class="call-value">현재 콜 {{ callAmount.toLocaleString() }} 칩</span></div>
          <div v-if="['IDLE','WAITING'].includes(phase) && !resultBanner" class="idle-cta">
            <span>{{ !humanSeat ? '빈자리에 앉아 게임을 시작하세요.' : '패를 돌릴 준비가 되었습니다.' }}</span>
            <button class="b-btn" :disabled="isStartingHand || isSitting" @click="onStartOrNextHand">{{ isStartingHand ? '시작 중…' : !humanSeat ? '착석 후 시작' : '핸드 시작' }}</button>
          </div>
          <Transition name="result-rise">
            <div v-if="resultBanner" class="seotda-result" :class="{ 'kwang-result': winnerIsKwang }">
              <small>{{ winnerIsKwang ? '光땡' : '승부 결과' }}</small>
              <strong class="winner-rank">{{ winnerShowcase?.handLabel || resultBanner.title }}</strong>
              <div class="winner-cards"><SeotdaCard v-for="(c,i) in winnerShowcase?.cards || []" :key="i" :card="c" :visible="!!c && !c.hidden" :src="resolveHwatuImg(c)"/></div>
              <b>{{ winnerShowcase?.winnerName || resultBanner.title }}</b>
              <p>판돈 {{ Number(winnerShowcase?.pot || effectiveTotalPot).toLocaleString() }} 칩</p>
              <div class="b-delta" :class="{up:resultBanner.delta>0,dn:resultBanner.delta<0}">{{ resultBanner.delta > 0 ? '+' : '' }}{{ Number(resultBanner.delta || 0).toLocaleString() }} 칩</div>
              <button class="b-btn" :disabled="isSettling || isStartingHand" @click="onStartOrNextHand">{{ isSettling ? '정산 중…' : isStartingHand ? '시작 중…' : '다음 판' }}</button>
            </div>
          </Transition>
        </section>
        <div class="seat-column">
          <SeotdaSeat v-for="s in rightOpponents" :key="s.id" :seat="s" :phase="phase"
            :active="s.seatIndex === activeTurnIdx" :first="s.seatIndex === firstActorIdx"
            :pending-cards="pendingCards" :extra-third="extraThird[s.seatIndex]"
            :resolve-image="resolveHwatuImg" :selectable="canSelectSeat" @sit="onSitSeat"/>
        </div>
      </main>
      <Transition name="unroll">
        <SeotdaScroll v-if="showJokboSidebar" :list="JOKBO_LIST" :current-label="ownRank"
          :preview-cards="previewRemainingCards" :image-for="resolveHwatuImg" :thumb-for="resolveJokboThumb" :discard="isDiscardStage"/>
      </Transition>
    </div>

    <footer class="seotda-dock">
      <PokerTableChat class="seotda-table-chat" first-pack="hwatu" />
      <section class="seotda-mine" :class="{'mine-turn': isHumanTurn,'mine-fold': humanSeat?.folded}" :data-seat-index="humanSeat?.seatIndex">
        <div class="own-emote-anchor"><PokerSeatReaction :seat="humanSeat" own /></div>
        <SeotdaSeatPicker v-if="showSeatPicker" :seats="dedupedSeats" :busy="!canSelectSeat" :waiting="Boolean(viewerWaiting)" :moving="Boolean(humanSeat)" @sit="onSitSeat" />
        <template v-else>
        <div class="mine-title"><strong>{{ humanSeat?.name || '내 패' }}</strong><span v-if="ownRank">{{ ownRank }}</span><small v-if="isDiscardStage">버릴 패 1장 선택</small><PokerVoiceStatus :seat="humanSeat" /></div>
        <div class="seat-cards mine-cards">
          <button v-for="(c,i) in humanSeat?.cards || []" :key="c.id || i" type="button" class="mine-card-button"
            :class="{selected: selectedDiscardId === String(c.id ?? c.label)}" :disabled="!isDiscardStage || isDiscarding || dealing"
            :aria-label="c.label || '내 패'" :aria-pressed="selectedDiscardId === String(c.id ?? c.label)" @click="onSelectDiscardCard(c)">
            <SeotdaCard :card="c" :index="i" :src="resolveHwatuImg(c)" :visible="!c.hidden" own
              :pending="Boolean(pendingCards[humanSeat.seatIndex+':'+i])"/>
          </button>
          <span v-if="!humanSeat?.cards?.length" class="mine-wait">패를 기다리는 중</span>
        </div>
        <div v-if="isDiscardStage" class="discard-timing">
          <div class="discard-gauge" role="progressbar" :aria-valuenow="Math.ceil(remainingMs/1000)" aria-valuemin="0" aria-valuemax="10"><i :style="{transform: 'scaleX(' + remainingMs/10000 + ')'}"></i></div>
          <span>{{ Math.ceil(remainingMs/1000) }}초</span>
          <button class="discard-confirm" :disabled="!selectedDiscardId || isDiscarding || dealing || remainingMs <= 0" @click="onConfirmDiscardOne()">{{ isDiscarding ? '확정 중…' : '선택한 패 버리기' }}</button>
        </div>
        <div v-else class="mine-sub">
          보유 {{ Number(humanSeat?.stack || 0).toLocaleString() }} ·
          <PokerBetBadge theme="seotda" label="내 베팅" :amount="Number(humanSeat?.potContribution || 0)" />
        </div>
        </template>
      </section>
      <div class="bet-grid">
        <button class="b die" :disabled="!canFold" @click="onBetAction('FOLD')">다이</button>
        <button class="b ping" :disabled="!canActBet" @click="onBetAction('PING')">삥</button>
        <button class="b ddadang" :disabled="!canActBet" @click="onBetAction('DDADANG')">따당</button>
        <button class="b call" :disabled="!canActBet" @click="onBetAction(callAmount > 0 ? 'CALL' : 'CHECK')">{{ callAmount > 0 ? '콜 ' + callAmount.toLocaleString() : '체크' }}</button>
        <button class="b half" :disabled="!canActBet" @click="onBetAction('HALF')">하프</button>
        <button class="b allin" :disabled="!canActBet" @click="onBetAction('ALLIN')">올인</button>
      </div>
    </footer>
    <SeotdaEffects :flights="flights" :popups="popups"/>
    <SeotdaThirdCardFocus :card="focusedThirdCard" :src="focusedThirdCard ? resolveHwatuImg(focusedThirdCard) : null" />
    <div v-if="showRules" class="modal-backdrop" @click.self="showRules = false">
      <div class="modal-card">
        <h3>섯다 진행 요약</h3>
        <p>1. 3장 패를 받으면 버릴 1장을 선택해 확정합니다 (옆 족보 참고).</p>
        <p>2. 10초 안에 버릴 패를 고릅니다. 시간이 끝나면 한 장이 무작위로 선택됩니다.
        </p><p>3. 남은 2장 조합으로 다이 · 삥 · 따당 · 콜 · 하프 · 올인 베팅을 진행합니다.</p>
        <button type="button" class="b-btn" @click="showRules = false">닫기</button>
      </div>
    </div>
  </div>
</template>

<style src="./seotda/seotdaView.css" scoped></style>
<style src="./seotda/seotdaMoney.css"></style>

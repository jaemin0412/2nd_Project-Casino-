<script setup>
import { useGameSession } from '../composables/common/useGameSession.js';

import { computed, ref, shallowRef, nextTick, onMounted, onBeforeUnmount, defineAsyncComponent, watch } from 'vue';
import BaccaratGameView from '../components/games/baccarat/BaccaratGameView.vue';
import BaccaratGameHud from '../components/games/baccarat/BaccaratGameHud.vue';
import api from '../api';
import { useAuthStore } from '../stores/auth';
import { sound } from '../utils/sound';
import CasinoHud from '../components/CasinoHud.vue';
import GameGuide from '../components/settings/GameGuide.vue';
import GameSettings from '../components/settings/GameSettings.vue';
import { activeMenu, openGameMenu, closeGameMenu } from '../settings/inputProtection.js';
import { preferences } from '../settings/preferences.js';
import { HTML_LANGUAGE, t } from '../settings/i18n.js';
import CasinoScene from '../components/CasinoScene.vue';
import GameStageOverlay from '../components/GameStageOverlay.vue';
import TablePlayHud from '../components/TablePlayHud.vue';
import CardTableOverlay from '../components/CardTableOverlay.vue';
import CasinoTablet from '../components/CasinoTablet.vue';
import TabletAccount from '../components/tablet/TabletAccount.vue';
import TabletCollection from '../components/tablet/TabletCollection.vue';
import { useRouter } from 'vue-router';
import { io } from 'socket.io-client';

const LOBBY_VIEW_STORAGE_KEY = 'cashno:lobby-view-restore';

const router = useRouter();
const auth = useAuthStore();
const sceneRef = ref(null);
const tablePlayHudRef = ref(null);
const gameStageRef = ref(null);
const menuRef = ref(null);
const roomId = ref(null);
const equippedSkin = ref(null);
const pokerMode = ref('holdem');
let previousHtmlLanguage;
let lobbyViewInitialized = false;

function clearPersistedLobbyView() {
  try {
    sessionStorage.removeItem(LOBBY_VIEW_STORAGE_KEY);
  } catch {
    // 저장소 접근 불가 시 무시
  }
}

function persistLobbyView() {
  if (!lobbyViewInitialized) return;
  try {
    const payload = {
      roomId: roomId.value,
      roomRestore: roomRestore.value,
      savedAt: Date.now(),
    };
    sessionStorage.setItem(LOBBY_VIEW_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 저장소 접근 불가 시 무시
  }
}

function restoreLobbyView() {
  try {
    const raw = sessionStorage.getItem(LOBBY_VIEW_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const savedRoomId = parsed?.roomId;
    if (savedRoomId && savedRoomId !== 'entrance-room') {
      roomId.value = savedRoomId;
    }
    if (parsed?.roomRestore && typeof parsed.roomRestore === 'object') {
      const restoredRoomId =
        parsed.roomRestore.roomId && parsed.roomRestore.roomId !== 'entrance-room'
          ? parsed.roomRestore.roomId
          : 'lobby-room';
      roomRestore.value = {
        ...parsed.roomRestore,
        roomId: restoredRoomId,
      };
    } else if (savedRoomId && savedRoomId !== 'entrance-room') {
      roomRestore.value = { roomId: savedRoomId };
    }
  } catch {
    // 손상된 상태 무시
  }
}

async function exitByElevator() {
  clearPersistedLobbyView();
  roomRestore.value = null;
  roomId.value = null;
  await auth.logout();
  await router.replace('/login');
}

function openMenu(kind, trigger) {
  openGameMenu(kind, trigger, (event, code) => menuRef.value?.handleKey(event, code) ?? false);
}

restoreLobbyView();

onMounted(() => {
  lobbyViewInitialized = true;
  previousHtmlLanguage = document.documentElement.lang;
  document.documentElement.lang = HTML_LANGUAGE[preferences.value.language];
  persistLobbyView();
});
watch(() => preferences.value.language, language => {
  document.documentElement.lang = HTML_LANGUAGE[language];
});
onBeforeUnmount(() => {
  persistLobbyView();
  closeGameMenu({ restoreFocus: false });
  if (previousHtmlLanguage !== undefined) document.documentElement.lang = previousHtmlLanguage;
});

const slotMachineId = ref('slot-left-1');
const roomRestore = ref(null);
watch([roomId, roomRestore], () => {
  persistLobbyView();
}, { deep: true });

const baccaratController = shallowRef(null);
const baccaratHud = ref(null);
const baccaratBet = ref({ unit: 500, amount: 0, option: null });
function onChipPlaced(bet) { baccaratHud.value?.placeChip(bet); }
let baccaratBoot, bootTimer;
const baccarat = {
  capture() {
    roomRestore.value = sceneRef.value?.captureView() || roomRestore.value;
    sceneRef.value?.prepareForGameExit();
    baccaratController.value = null;
    baccaratBoot = {};
    baccaratBoot.promise = new Promise((resolve, reject) => { baccaratBoot.resolve = resolve; baccaratBoot.reject = reject; });
    bootTimer = setTimeout(() => baccaratBoot?.reject(new Error('바카라 로딩 시간이 초과되었습니다.')), 90000);
  },
  async enter() { await nextTick(); return baccaratBoot.promise; },
  get() { return baccaratController.value; },
  leave() { clearTimeout(bootTimer); baccaratBoot?.reject(new Error('바카라 입장이 취소되었습니다.')); baccaratController.value?.cancel(); baccaratController.value = null; },
};
function onBaccaratReady(game) { clearTimeout(bootTimer); baccaratController.value = game; baccaratBoot?.resolve(game); }
function onBaccaratError(error) { clearTimeout(bootTimer); baccaratBoot?.reject(error); }
const { baccaratTable, handleBaccaratState, activeGame, activeRoom, recentRounds, playing, lastResult, refreshRoomState, handleSelectTable, handleStandUp, handlePlay } = useGameSession({
  api, auth, sceneRef, notify, dispatchHudSync, sound, baccarat,
  getSlotMachineId: () => slotMachineId.value,
  presentSlotResult: (result) => sceneRef.value?.slotRound('presentSlot', result),
});

const isExchanging = ref(false);
const chipPolicy = ref({
  bankruptcyThreshold: 1000,
  reliefAmount: 5000,
  dailyReliefLimit: 2,
  todayChargeCount: 0,
  remainingReliefCount: 2,
  canClaimRelief: false,
  minExchangeAmount: 10000,
  exchangeUnit: 1000,
  minKeepBalance: 1000,
  dailyExchangeLimit: 50000,
  todayExchanged: 0,
  remainingExchangeLimit: 50000,
});

async function refreshChipPolicy() {
  if (!auth.isLoggedIn) return;
  const requestedDay = seoulDay();
  try {
    const policy = await auth.fetchChipPolicy();
    if (policy && requestedDay === seoulDay()) {
      chipPolicy.value = { ...chipPolicy.value, ...policy };
    }
  } catch {
    // 정책 조회 실패 시 현재 보유 칩 기준으로 로컬 표시 유지
  }
}

async function handleJumpVipPool() {
  if (typeof sceneRef.value?.goToRoom === 'function') {
    sceneRef.value.goToRoom('vip-pool-room');
    return;
  }
  if (activeGame.value) {
    await handleStandUp();
  }
  closeTablet();
  closeCardGame();
  closeBlackjack();

  if (typeof sceneRef.value?.switchRoom === 'function') {
    sceneRef.value.switchRoom('vip-pool-room');
    return;
  }
  if (typeof sceneRef.value?.enterRoom === 'function') {
    sceneRef.value.enterRoom('vip-pool-room');
    return;
  }

  window.dispatchEvent(
    new CustomEvent('casino:switch-room', {
      detail: { roomId: 'vip-pool-room' },
    })
  );
  notify('VIP 수영장으로 이동을 요청했습니다.');
}

const HoldemGameView = defineAsyncComponent(() =>
  import('../three/rooms/holdem/HoldemGameView.vue')
);
const holdemInitialVariant = ref('HOLDEM');
const activeHoldem = ref(false);
const holdemSocket = shallowRef(null);

function ensureHoldemSocket() {
  if (holdemSocket.value) return holdemSocket.value;
  const realtimeUrl = window.location.protocol === 'https:'
    ? window.location.origin
    : `http://${window.location.hostname}:3001`;
  holdemSocket.value = io(realtimeUrl, { transports: ['websocket', 'polling'] });
  return holdemSocket.value;
}

function disconnectHoldemSocket() {
  holdemSocket.value?.disconnect();
  holdemSocket.value = null;
}

function openHoldem() {
  if (activeHoldem.value || activeDice.value || activeBlackjack.value || activeGame.value) return;
  roomRestore.value = sceneRef.value?.captureView?.() || roomRestore.value;
  sceneRef.value?.prepareForGameExit();
  ensureHoldemSocket();
  pokerMode.value = holdemInitialVariant.value === 'SEOTDA' ? 'seotda' : 'holdem';
  activeHoldem.value = true;
}
async function closeHoldem() {
  await settleChain;
  activeHoldem.value = false;
  disconnectHoldemSocket();
  sceneRef.value?.resumeWalk?.();
}

const BaccaratSpectator = defineAsyncComponent(() => import('../components/games/baccarat/BaccaratSpectator.vue'));
const watchingBaccarat = ref(false);
const BlackjackSpectator = defineAsyncComponent(() => import('../components/games/blackjack/BlackjackSpectator.vue'));
const watchingBlackjack = ref(false);
const BlackjackGameView = defineAsyncComponent(() => import('../components/games/blackjack/BlackjackGameView.vue'));
const activeBlackjack = ref(null), blackjackEntering = ref(false);
async function enterBlackjack() {
  if (blackjackEntering.value || activeBlackjack.value) return;
  blackjackEntering.value = true;
  try {
    const captured = sceneRef.value?.captureView?.() || roomRestore.value;
    const match = /^bj-player-([1-6])$/.exec(captured?.seatId || '');
    const res = await api.post('/blackjack/join', { preferredSeat: match ? Number(match[1]) : 3 });
    roomRestore.value = captured;
    sceneRef.value?.prepareForGameExit();
    activeBlackjack.value = res.data.data;
  } catch (e) {
    notify(e.response?.data?.message || '블랙잭 입장에 실패했습니다.');
    sceneRef.value?.resumeWalk();
  } finally {
    blackjackEntering.value = false;
  }
}
function onBlackjackBalance(balance) { if (auth.user && Number.isFinite(balance)) { auth.user.chipBalance = balance; dispatchHudSync(balance); } }
function onBlackjackSettled() { auth.fetchMe().then(() => dispatchHudSync(auth.user?.chipBalance)).catch(() => {}); }
function closeBlackjack() { activeBlackjack.value = null; }
const DiceGameView = defineAsyncComponent(() => import('../components/games/dice/DiceGameView.vue'));
const activeDice = ref(false);
function closeDice() { activeDice.value = false; auth.fetchMe().then(() => dispatchHudSync(auth.user?.chipBalance)).catch(() => {}); }
function enterDice() {
  if (activeDice.value || activeBlackjack.value || activeGame.value) return;
  roomRestore.value = sceneRef.value?.captureView?.() || roomRestore.value;
  sceneRef.value?.prepareForGameExit();
  activeDice.value = true;
}
const activeCardGame = ref(null);
const guideContext = computed(() => {
  let game = 'lobby';
  if (watchingBlackjack.value || watchingBaccarat.value) game = 'spectate';
  else if (activeHoldem.value) game = pokerMode.value;
  else if (activeDice.value) game = 'dice';
  else if (activeBlackjack.value) game = 'blackjack';
  else if (activeGame.value || activeCardGame.value) game = String(activeGame.value || activeCardGame.value).toLowerCase();
  else if (roomId.value && !['lobby-room', 'entrance-room'].includes(roomId.value)) game = 'room';
  return { game, room: roomId.value, skin: equippedSkin.value };
});

const statusToast = ref('');

// 통합 태블릿 상태 ('RANKING' | 'EXCHANGE')
const tabletVisible = ref(false);
const tabletTab = ref('HOME');
const tabletProfile = shallowRef(null);
const tabletChips = computed(() => {
  const balance = auth.user?.chipBalance;
  const profile = tabletProfile.value;
  if (typeof balance === 'number' && !Number.isSafeInteger(balance)) {
    return profile?.userId === auth.user?.userId && profile?.chipBalance === balance
      ? profile?.chipBalanceText : undefined;
  }
  return balance;
});
function changeTabletTab(tab) {
  tabletTab.value = tab;
  if (tab === 'MISSIONS') void loadMissions();
}
function openTabletSettings(event) {
  closeTablet();
  openMenu('settings', event.currentTarget);
}
const exchangeAmount = ref(10000);
const claimingDailyBonus = ref(false);
const checkingDailyBonus = ref(false);
const DAY_MS = 24 * 60 * 60 * 1000;
const SEOUL_OFFSET_MS = 9 * 60 * 60 * 1000;
let dailyResetTimer;
let dailyViewDisposed = false;

function seoulDay() {
  return Math.floor((Date.now() + SEOUL_OFFSET_MS) / DAY_MS);
}

function refreshTabletDaily() {
  if (dailyViewDisposed) return;

  checkingDailyBonus.value = true;
  void refreshChipPolicy().finally(() => {
    checkingDailyBonus.value = false;
  });
  if (tabletTab.value === 'MISSIONS') void loadMissions();

  clearTimeout(dailyResetTimer);
  const untilMidnight = DAY_MS - ((Date.now() + SEOUL_OFFSET_MS) % DAY_MS);
  dailyResetTimer = setTimeout(() => {
    chipPolicy.value.dailyBonusClaimed = false;
    missions.value = [];
    if (tabletVisible.value) refreshTabletDaily();
  }, untilMidnight + 100);
}

const ZONE_TO_GAME = {
  baccarat: 'BACCARAT',
  roulette: 'ROULETTE',
  'slot-left-1': 'SLOT',
  'slot-left-2': 'SLOT',
  'slot-right-1': 'SLOT',
  'slot-right-2': 'SLOT',
  'slot-right-3': 'SLOT',
};

function dispatchHudSync(chipBalance) {
  window.dispatchEvent(
    new CustomEvent('casino:hud-sync', {
      detail: {
        chipBalance: chipBalance ?? auth.user?.chipBalance,
      },
    })
  );
}

function syncAuthFromHud(hud) {
  if (!auth.user || !hud) return;
  auth.user.chipBalance = hud.chipBalance;
  if (hud.vipTierName) auth.user.vipTierName = hud.vipTierName;
  if (hud.vipTierCode) auth.user.vipTierCode = hud.vipTierCode;
  if (hud.vipTierLevel !== undefined) auth.user.vipTierLevel = hud.vipTierLevel;
  if (hud.badgeColor) auth.user.badgeColor = hud.badgeColor;
}

function openTablet(tab = 'HOME') {
  tabletProfile.value = null;
  tabletTab.value = tab;
  tabletVisible.value = true;
  sceneRef.value?.pauseWalk();
  refreshTabletDaily();
}

function closeTablet() {
  tabletVisible.value = false;
  dispatchHudSync(auth.user?.chipBalance);
  if (!activeGame.value && !activeCardGame.value && !activeHoldem.value) {
    sceneRef.value?.resumeWalk();
  }
}

function openCardGame(gameCode) {
  if (gameCode === 'BLACKJACK') return enterBlackjack();
  if (gameCode === 'DICE') return enterDice();
  activeCardGame.value = gameCode;
  sceneRef.value?.pauseWalk();
}

function closeCardGame() {
  activeCardGame.value = null;
  sceneRef.value?.resumeWalk();
}

function onGlobalKeyDown(e) {
  if (watchingBlackjack.value || watchingBaccarat.value) return;
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Tab') {
    e.preventDefault();
    if (tabletVisible.value) closeTablet();
    else openTablet();
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeyDown));
onBeforeUnmount(() => { clearTimeout(bootTimer); baccarat.leave(); window.removeEventListener('keydown', onGlobalKeyDown); });
onBeforeUnmount(() => {
  dailyViewDisposed = true;
  clearTimeout(dailyResetTimer);
  disconnectHoldemSocket();
});

function notify(msg) {
  statusToast.value = msg;
  setTimeout(() => {
    statusToast.value = '';
  }, 3000);
}

async function handleDailyBonus() {
  if (checkingDailyBonus.value || claimingDailyBonus.value || chipPolicy.value.dailyBonusClaimed) return;
  claimingDailyBonus.value = true;
  try {
    const res = await auth.claimDailyBonus();
    chipPolicy.value.dailyBonusClaimed = true;
    dispatchHudSync(auth.user?.chipBalance);
    notify(res.message || '일일 보너스를 수령했습니다.');
  } catch (err) {
    notify(err.response?.data?.message || '보너스 수령에 실패했습니다.');
  } finally {
    await refreshChipPolicy();
    claimingDailyBonus.value = false;
  }
}

async function handleCharge() {
  try {
    const res = await auth.chargeChips(Number(exchangeAmount.value));
    dispatchHudSync(auth.user?.chipBalance);
    notify(res.message || '칩 충전 완료');
  } catch (err) {
    notify(err.response?.data?.message || '충전에 실패했습니다.');
  }
}

const missions = ref([]);
const missionError = ref(false);
const loadingMissions = ref(false);
const claimingMissionCode = ref('');

async function loadMissions() {
  if (dailyViewDisposed || !auth.isLoggedIn || loadingMissions.value) return;
  const requestedDay = seoulDay();
  loadingMissions.value = true;
  missionError.value = false;
  try {
    const res = await api.get('/chips/missions');
    const list = res.data?.data;
    if (!Array.isArray(list)) throw new Error('Invalid missions response');
    if (requestedDay === seoulDay()) missions.value = list;
  } catch {
    if (requestedDay === seoulDay()) missionError.value = true;
  } finally {
    loadingMissions.value = false;
    if (!dailyViewDisposed && requestedDay !== seoulDay() &&
        tabletVisible.value && tabletTab.value === 'MISSIONS') {
      void loadMissions();
    }
  }
}

async function handleClaimMission(mission) {
  if (!mission || mission.claimed || claimingMissionCode.value) return;
  if (Number(mission.progress) < Number(mission.target)) {
    notify('아직 미션 달성 조건을 채우지 못했습니다.');
    return;
  }

  claimingMissionCode.value = mission.code;
  try {
    const res = await api.post(`/chips/missions/${mission.code}/claim`, {});
    mission.claimed = true;
    await auth.fetchMe();
    dispatchHudSync(auth.user?.chipBalance);
    await refreshChipPolicy();
    notify(res.data?.message || `${Number(mission.reward).toLocaleString()} CHIPS 보상을 받았습니다.`);
  } catch (err) {
    notify(err.response?.data?.message || '미션 보상 수령에 실패했습니다.');
  } finally {
    claimingMissionCode.value = '';
  }
}

async function handleClaimRelief() {
  if (isExchanging.value) return;
  const currentBalance = Number(auth.user?.chipBalance ?? 0);
  if (currentBalance >= chipPolicy.value.bankruptcyThreshold) {
    notify(
      `보유 칩이 ${chipPolicy.value.bankruptcyThreshold.toLocaleString()} CHIPS 미만일 때만 파산 구제를 받을 수 있습니다.`
    );
    return;
  }
  if (chipPolicy.value.remainingReliefCount <= 0) {
    notify('오늘의 파산 구제 횟수를 모두 사용했습니다.');
    return;
  }
}

async function handleWithdraw() {
  if (isExchanging.value) return;
  const amount = Number(exchangeAmount.value);
  const currentBalance = Number(auth.user?.chipBalance ?? 0);
  const minAmount = chipPolicy.value.minExchangeAmount;
  const unit = chipPolicy.value.exchangeUnit;
  const keepMin = chipPolicy.value.minKeepBalance;
  const remainLimit = chipPolicy.value.remainingExchangeLimit;

  if (!Number.isFinite(amount) || amount < minAmount) {
    notify(`최소 환전 금액은 ${minAmount.toLocaleString()} CHIPS입니다.`);
    return;
  }
  if (amount % unit !== 0) {
    notify(`${unit.toLocaleString()} CHIPS 단위로 입력해 주세요.`);
    return;
  }
  if (currentBalance - amount < keepMin) {
    notify(`환전 후 최소 ${keepMin.toLocaleString()} CHIPS가 남아야 합니다.`);
    return;
  }
  if (amount > remainLimit) {
    notify(`오늘 남은 환전 한도(${remainLimit.toLocaleString()} CHIPS)를 초과했습니다.`);
    return;
  }

  isExchanging.value = true;
  try {
    const res = await auth.claimBankruptcyRelief();
    dispatchHudSync(auth.user?.chipBalance);
    await refreshChipPolicy();
    notify(res.message || '파산 구제 칩이 지급되었습니다.');
  } catch (err) {
    notify(err.response?.data?.message || '파산 구제 신청에 실패했습니다.');
  } finally {
    isExchanging.value = false;
  }
}

let settleChain = Promise.resolve();

function handleCardSettle({ delta, memo, done, receipt } = {}) {
  const numericDelta = Math.round(Number(delta || 0));
  if (!Number.isFinite(numericDelta) || (numericDelta === 0 && !receipt)) {
    done?.();
    return Promise.resolve();
  }

  settleChain = settleChain
    .catch(() => {})
    .then(async () => {
      try {
        const res = await api.post('/chips/settle', {
          userId: auth.user?.userId,
          delta: numericDelta,
          receipt,
          memo: memo || (numericDelta > 0 ? 'CARD GAME WIN' : 'CARD GAME LOSE'),
        });
        const rawBalance = res.data?.data?.chipBalance;
        const serverBalance =
          rawBalance !== null && rawBalance !== undefined && String(rawBalance).trim() !== ''
            ? Number(rawBalance)
            : NaN;
        if (Number.isFinite(serverBalance) && auth.user) {
          auth.user.chipBalance = Math.max(0, serverBalance);
        } else {
          await auth.fetchMe();
        }
        dispatchHudSync(auth.user?.chipBalance);
      } catch (err) {
        const msg = err?.response?.data?.message || '칩 정산 반영에 실패했습니다.';
        notify(msg);
        await auth.fetchMe().catch(() => {});
        dispatchHudSync(auth.user?.chipBalance);
      } finally {
        done?.();
      }
    });

  return settleChain;
}

function onHoldemSyncBalance(balance) {
  const nextBal = Math.max(0, Number(balance ?? 0));
  if (auth.user && Number.isFinite(nextBal)) {
    auth.user.chipBalance = nextBal;
  }
  dispatchHudSync(nextBal);
}

async function handleOpenZone(zoneId, zonePosition) {
  if (zoneId === 'slot-coin-exchange') {
    openTablet('EXCHANGE');
    return;
  }
  if (zoneId === 'holdem-table' || zoneId === 'holdem' || zoneId === 'seotda') {
    holdemInitialVariant.value = zoneId === 'seotda' ? 'SEOTDA' : 'HOLDEM';
    openHoldem();
    return;
  }
  if (zoneId === 'baccarat-spectate') {
    roomRestore.value = sceneRef.value?.captureView?.() || roomRestore.value;
    sceneRef.value?.prepareForGameExit();
    watchingBaccarat.value = true;
    return;
  }
  if (zoneId === 'blackjack-spectate') {
    roomRestore.value = sceneRef.value?.captureView?.() || roomRestore.value;
    sceneRef.value?.prepareForGameExit();
    watchingBlackjack.value = true;
    return;
  }

  if (zoneId === 'blackjack') {
    openCardGame('BLACKJACK');
    return;
  }
  if (zoneId === 'poker') {
    openCardGame('DICE');
    return;
  }

  const gameCode = ZONE_TO_GAME[zoneId];
  if (!gameCode) {
    notify('입장 가능한 게임 테이블이 아닙니다.');
    sceneRef.value?.resumeWalk();
    return;
  }
  if (gameCode === 'SLOT') slotMachineId.value = zoneId;
  await handleSelectTable(gameCode, zonePosition);
}
</script>

<template>
  <div class="lobby-page">
    <div class="hud-top-layer">
      <CasinoHud @open-tablet="openTablet" @open-menu="openMenu" />
    </div>

    <CasinoScene
      v-if="activeGame !== 'BACCARAT' && !activeBlackjack && !activeDice && !activeHoldem && !watchingBlackjack && !watchingBaccarat"
      :restore-view="roomRestore"
      :hide-player-hud="Boolean(activeGame || activeCardGame || activeBlackjack || activeDice || activeHoldem)"
      ref="sceneRef"
      @open-game="handleOpenZone"
      @hud-updated="syncAuthFromHud"
      @room-changed="roomId = $event"
      @skin-changed="equippedSkin = $event"
      @elevator-logout="exitByElevator"
    />

    <div v-if="!activeGame && !activeCardGame && !activeBlackjack && !activeDice && !activeHoldem && !watchingBlackjack && !watchingBaccarat" class="controls-guide">
      <span><strong>V</strong> {{ t('view') }}</span>
      <span><strong>WASD</strong> {{ t('move') }}</span>
      <span><strong>TAB</strong> {{ t('stats') }}</span>
      <span><strong>ESC</strong> {{ t('release') }}</span>
    </div>

    <div v-if="roomId && roomId !== 'entrance-room' && !activeGame && !activeCardGame && !activeBlackjack && !activeDice && !activeHoldem && !watchingBlackjack && !watchingBaccarat" class="quick-warp">
      <span class="warp-title">{{ t('quickJump') }}</span>
      <button @click="handleSelectTable('BACCARAT')">🃏 {{ t('baccarat') }}</button>
      <button @click="handleSelectTable('ROULETTE')">🎡 {{ t('roulette') }}</button>
      <button @click="handleOpenZone('slot-left-1')">🎰 {{ t('slot') }}</button>
      <button @click="openCardGame('BLACKJACK')">🂡 {{ t('blackjack') }}</button>
      <button @click="openCardGame('DICE')">🎲 {{ t('dice') }}</button>
      <button @click="openHoldem()">♠ {{ t('holdemSeotda') }}</button>
      <div class="warp-divider"></div>
      <button
        v-if="auth.user?.role === 'ADMIN'"
        class="admin-btn"
        @click="router.push('/admin')">
        🛠 {{ t('admin') }}
      </button>
    </div>

    <BaccaratGameView v-if="activeGame === 'BACCARAT'" :playing="playing" :room-id="activeRoom?.roomId" :betting="baccaratBet" @table-state="handleBaccaratState" @place-chip="onChipPlaced" @select-chip="baccaratHud?.setChip($event)" @confirm-bet="baccaratHud?.confirmWithGesture()" @ready="onBaccaratReady" @error="onBaccaratError" @exit="handleStandUp" />
    <BaccaratGameHud :table-state="baccaratTable" ref="baccaratHud" v-if="activeGame === 'BACCARAT'" @change="baccaratBet = $event" :room="activeRoom" :playing="playing" :last-result="lastResult" :recent-rounds="recentRounds" @play="handlePlay" @stand-up="handleStandUp" />

    <GameStageOverlay
      v-if="activeGame && !['BACCARAT', 'ROULETTE', 'SLOT'].includes(activeGame)"
      ref="gameStageRef"
      :gameCode="activeGame"
      :playing="playing"
      :lastResult="lastResult"
      :recentRounds="recentRounds"
      :slot-machine-id="slotMachineId"
      @slot-spin="tablePlayHudRef?.submitPlay()"
    />

    <div v-if="activeGame && activeGame !== 'BACCARAT'" class="hud-play-layer">
      <TablePlayHud
        ref="tablePlayHudRef"
        :gameCode="activeGame"
        :chip-balance="auth.user?.chipBalance"
        :room="activeRoom"
        :slot-machine-id="slotMachineId"
        @lever-pull="sceneRef?.slotRound('setLeverPull', $event)"
        :playing="playing"
        :lastResult="lastResult"
        :recentRounds="recentRounds"
        @play="handlePlay"
        @look="sceneRef?.trackRouletteLook($event)"
        @stand-up="handleStandUp"
      />
    </div>
    <BaccaratSpectator v-if="watchingBaccarat" @exit="watchingBaccarat = false" />
    <BlackjackSpectator v-if="watchingBlackjack" @exit="watchingBlackjack = false" />
    <BlackjackGameView v-if="activeBlackjack" :room-id="activeBlackjack.roomId" @balance="onBlackjackBalance" @settled="onBlackjackSettled" @exit="closeBlackjack" />

    <DiceGameView v-if="activeDice" @balance="onBlackjackBalance" @exit="closeDice" />

    <HoldemGameView
      v-if="activeHoldem"
      :chip-balance="auth.user?.chipBalance ?? 0"
      :initial-variant="holdemInitialVariant"
      :room-id="'holdem-room-1'"
      :socket="holdemSocket"
      :user="auth.user"
      @sync-balance="onHoldemSyncBalance"
      @settle="handleCardSettle"
      @change-mode="pokerMode = $event === 'sevencard' ? 'seven' : $event"
      @exit="closeHoldem"
    />

    <CardTableOverlay
      v-if="activeCardGame"
      :gameCode="activeCardGame"
      :chipBalance="auth.user?.chipBalance ?? 0"
      @close="closeCardGame"
      @settle="handleCardSettle"
    />

    <GameGuide v-if="activeMenu === 'guide'" ref="menuRef" :context="guideContext" @close="closeGameMenu()" />
    <GameSettings v-if="activeMenu === 'settings'" ref="menuRef" @close="closeGameMenu()" />

    <!-- 통합 태블릿 UI (실시간 랭킹 / 내 게임 전적 / 칩 환전소) -->
    <CasinoTablet
      :visible="tabletVisible"
      :activeTab="tabletTab"
      :chips="tabletChips"
      :vip-tier-name="auth.user?.vipTierName || auth.user?.vipTierCode"
      :nickname="auth.user?.nickname || ''"
      @close="closeTablet"
      @change-tab="changeTabletTab"
      :bonus-claimed="chipPolicy.dailyBonusClaimed === true"
      :bonus-busy="checkingDailyBonus || claimingDailyBonus"
      @claim-bonus="handleDailyBonus"
    >
      <template v-for="page in ['HOME', 'PROFILE', 'RANKING', 'STATS', 'TRANSACTIONS']" :key="page" #[page.toLowerCase()]>
        <TabletAccount :mode="page" :user="auth.user" @navigate="changeTabletTab" @profile-loaded="tabletProfile = $event" />
      </template>
      <template #shop>
        <TabletCollection mode="SHOP" :collection="sceneRef?.tabletCollection" />
      </template>
      <template #inventory>
        <TabletCollection mode="INVENTORY" :collection="sceneRef?.tabletCollection" />
      </template>
      <template #settings>
        <section class="os-page">
          <h2>환경설정</h2>
          <p>그래픽, 사운드, 언어를 조절할 수 있어요.</p>
          <button @click="openTabletSettings">환경설정 열기</button>
        </section>
      </template>

      <template #exchange>
        <div class="exchange-panel">
          <h3>💱 CASH-NO 칩 환전소</h3>
          <p class="exchange-sub">
            현재 보유 칩: <strong>{{ (auth.user?.chipBalance ?? 0).toLocaleString() }}</strong> CHIPS
            · 오늘 잔여 환전 한도: <strong>{{ chipPolicy.remainingExchangeLimit.toLocaleString() }}</strong> CHIPS
          </p>

          <p class="policy-hint">
            파산 구제: 보유 칩 {{ chipPolicy.bankruptcyThreshold.toLocaleString() }} 미만 시
            {{ chipPolicy.reliefAmount.toLocaleString() }} CHIPS 지급
            (오늘 남은 횟수 {{ chipPolicy.remainingReliefCount }} / {{ chipPolicy.dailyReliefLimit }}회)
          </p>

          <div class="exchange-input-wrap">
            <input
              v-model.number="exchangeAmount"
              type="number"
              :min="chipPolicy.minExchangeAmount"
              :step="chipPolicy.exchangeUnit"
            />
            <span>CHIPS</span>
          </div>

          <div class="quick-amounts">
            <button @click="exchangeAmount = 10000">10,000</button>
            <button @click="exchangeAmount = 50000">50,000</button>
            <button @click="exchangeAmount = 100000">100,000</button>
            <button @click="exchangeAmount = 500000">500,000</button>
          </div>

          <div class="exchange-actions">
            <button
              class="btn-charge"
              :disabled="isExchanging || (auth.user?.chipBalance ?? 0) >= chipPolicy.bankruptcyThreshold || chipPolicy.remainingReliefCount <= 0"
              @click="handleClaimRelief"
            >
              {{ isExchanging ? '처리 중...' : `파산 구제 (+${chipPolicy.reliefAmount.toLocaleString()})` }}
            </button>
            <button
              class="btn-withdraw"
              :disabled="isExchanging"
              @click="handleWithdraw"
            >
              {{ isExchanging ? '처리 중...' : '칩 환전하기' }}
            </button>
          </div>
        </div>
      </template>

      <template #missions>
        <div class="missions-panel">
          <div class="missions-header">
            <div>
              <h3>🎯 일일 미션</h3>
              <p class="missions-sub">
                파산 구제나 환전 한도를 다 쓴 경우에도 미션을 완료해 칩을 복구할 수 있습니다.
              </p>
            </div>
            <button class="btn-refresh-mission" :disabled="loadingMissions" @click="loadMissions">
              {{ loadingMissions ? '갱신 중...' : '진행도 새로고침' }}
            </button>
          </div>

          <p v-if="missionError" role="alert">미션을 불러오지 못했어요. 진행도 새로고침을 눌러 주세요.</p>
          <p v-else-if="loadingMissions && !missions.length" role="status">미션을 불러오는 중…</p>
          <p v-else-if="!missions.length">표시할 미션이 없어요.</p>
          <div v-else class="mission-list">
            <div v-for="m in missions" :key="m.code" class="mission-card">
              <div class="mission-info">
                <div class="mission-title">{{ m.title }}</div>
                <div class="mission-desc">{{ m.desc }}</div>
                <div class="mission-progress">
                  진행도: <strong>{{ Math.min(Number(m.progress), Number(m.target)).toLocaleString() }}</strong>
                  / {{ Number(m.target).toLocaleString() }}
                </div>
              </div>

              <div class="mission-right">
                <div class="mission-reward">+{{ Number(m.reward).toLocaleString() }} CHIPS</div>
                <button
                  class="btn-claim-mission"
                  :disabled="m.claimed || Number(m.progress) < Number(m.target) || claimingMissionCode === m.code"
                  @click="handleClaimMission(m)"
                >
                  {{
                    m.claimed
                      ? '수령 완료'
                      : claimingMissionCode === m.code
                        ? '지급 중...'
                        : Number(m.progress) >= Number(m.target)
                          ? '보상 받기'
                          : Number(m.progress) === 0 ? '미시작' : '진행 중'
                  }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </CasinoTablet>

    <div v-if="statusToast" class="status-toast">{{ statusToast }}</div>
  </div>
</template>

<style scoped>
.quick-warp button.admin-btn {
  border-color: rgba(248, 113, 113, 0.65);
  background: rgba(248, 113, 113, 0.16);
  color: #fca5a5;
}
.quick-warp button.vip-btn {
  border-color: rgba(56, 189, 248, 0.55);
  background: rgba(56, 189, 248, 0.14);
  color: #7dd3fc;
}

.quick-warp {
  position: fixed;
  right: 22px;
  bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(10, 14, 19, 0.86);
  border: 1px solid rgba(212, 175, 55, 0.4);
  z-index: 30;
}

.hud-top-layer {
  position: relative;
  z-index: 65;
}
.hud-play-layer {
  position: relative;
  z-index: 35;
}

.warp-title {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
  color: #f5d77f;
  text-align: center;
  margin-bottom: 2px;
}
.warp-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.12);
  margin: 2px 0;
}
.quick-warp button {
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}
.quick-warp button:hover {
  border-color: #d4af37;
  background: rgba(212, 175, 55, 0.2);
}
.quick-warp button.tablet-btn {
  border-color: rgba(212, 175, 55, 0.55);
  background: rgba(212, 175, 55, 0.14);
  color: #fde047;
}
.lobby-page {
  --casino-hud-height: 60px;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  position: relative;
}
.controls-guide {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 18px;
  padding: 10px 20px;
  border-radius: 999px;
  background: rgba(10, 14, 19, 0.8);
  border: 1px solid rgba(212, 175, 55, 0.35);
  color: #cbd5e1;
  font-size: 13px;
  z-index: 30;
  pointer-events: none;
}
.controls-guide strong {
  color: #f5d77f;
  margin-right: 4px;
}
.status-toast {
  position: fixed;
  top: 76px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 18px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.95);
  border: 1px solid #d4af37;
  color: #f8e49c;
  font-size: 13px;
  z-index: 100;
}

/* 기존 모달 컴포넌트를 태블릿 내부에 자연스럽게 안착 */
.tablet-embed :deep(.modal-backdrop) {
  position: static;
  background: transparent;
  inset: auto;
  display: block;
}
.tablet-embed :deep(.modal-card),
.tablet-embed :deep(.ranking-card) {
  width: 100%;
  max-width: none;
  max-height: none;
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0;
}

/* 태블릿 환전소 패널 */
.exchange-panel {
  max-width: 480px;
  margin: 24px auto;
  padding: 28px;
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.65);
  border: 1px solid rgba(212, 175, 55, 0.35);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.exchange-panel h3 {
  margin: 0;
  color: #f5d77f;
  font-size: 20px;
}
.exchange-sub {
  margin: 0;
  color: #94a3b8;
  font-size: 14px;
}
.exchange-sub strong {
  color: #fde047;
  font-size: 16px;
}
.exchange-input-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #070a10;
  border: 1px solid rgba(212, 175, 55, 0.45);
}
.exchange-input-wrap input {
  flex: 1;
  background: transparent;
  border: none;
  color: #fff;
  font-size: 20px;
  font-weight: 800;
  outline: none;
}
.exchange-input-wrap span {
  color: #d4af37;
  font-size: 12px;
  font-weight: 800;
}
.quick-amounts {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.quick-amounts button {
  padding: 8px;
  border-radius: 8px;
  border: 1px solid rgba(212, 175, 55, 0.35);
  background: rgba(212, 175, 55, 0.08);
  color: #f8fafc;
  font-weight: 700;
  cursor: pointer;
}
.quick-amounts button:hover {
  background: rgba(212, 175, 55, 0.22);
}
.exchange-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 6px;
}
.btn-charge {
  padding: 12px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #d4af37, #fde047);
  color: #0f172a;
  font-size: 15px;
  font-weight: 900;
  cursor: pointer;
}
.btn-withdraw {
  padding: 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.missions-panel {
  max-width: 680px;
  margin: 12px auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.missions-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.missions-header h3 {
  margin: 0 0 4px;
  color: #f5d77f;
  font-size: 20px;
}
.missions-sub {
  margin: 0;
  color: #94a3b8;
  font-size: 13px;
}
.btn-refresh-mission {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(212, 175, 55, 0.4);
  background: rgba(212, 175, 55, 0.1);
  color: #fde047;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.mission-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.mission-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 18px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(212, 175, 55, 0.25);
}
.mission-title {
  color: #f8fafc;
  font-size: 15px;
  font-weight: 800;
}
.mission-desc {
  color: #94a3b8;
  font-size: 12px;
  margin-top: 3px;
}
.mission-progress {
  color: #cbd5e1;
  font-size: 12px;
  margin-top: 8px;
}
.mission-progress strong {
  color: #fde047;
}
.mission-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  min-width: 120px;
}
.mission-reward {
  color: #86efac;
  font-size: 13px;
  font-weight: 800;
}
.btn-claim-mission {
  padding: 8px 14px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #d4af37, #fde047);
  color: #0f172a;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
}
.btn-claim-mission:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
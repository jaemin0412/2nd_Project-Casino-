<script setup>
import { ref, shallowRef, nextTick, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue';
import { useRouter } from 'vue-router';
import { useGameSession } from '../composables/common/useGameSession.js';
import api from '../api';
import { useAuthStore } from '../stores/auth';
import { sound } from '../utils/sound';
import BaccaratGameView from '../components/games/baccarat/BaccaratGameView.vue';
import BaccaratGameHud from '../components/games/baccarat/BaccaratGameHud.vue';
import CasinoHud from '../components/CasinoHud.vue';
import CasinoScene from '../components/CasinoScene.vue';
import GameStageOverlay from '../components/GameStageOverlay.vue';
import TablePlayHud from '../components/TablePlayHud.vue';
import CardTableOverlay from '../components/CardTableOverlay.vue';
import CasinoTablet from '../components/CasinoTablet.vue';
import RankingModal from '../components/RankingModal.vue';

const router = useRouter();
const auth = useAuthStore();

const sceneRef = ref(null);
const tablePlayHudRef = ref(null);
const gameStageRef = ref(null);
const slotMachineId = ref('slot-left-1');
const roomRestore = ref(null);

const baccaratController = shallowRef(null);
const baccaratHud = ref(null);
const baccaratBet = ref({ unit: 500, amount: 0, option: null });

function onChipPlaced(bet) {
  baccaratHud.value?.placeChip(bet);
}

let baccaratBoot, bootTimer;
const baccarat = {
  capture() {
    roomRestore.value = sceneRef.value?.captureView() || roomRestore.value;
    sceneRef.value?.prepareForGameExit();
    baccaratController.value = null;
    baccaratBoot = {};
    baccaratBoot.promise = new Promise((resolve, reject) => {
      baccaratBoot.resolve = resolve;
      baccaratBoot.reject = reject;
    });
    bootTimer = setTimeout(
      () => baccaratBoot?.reject(new Error('바카라 로딩 시간이 초과되었습니다.')),
      90000
    );
  },
  async enter() {
    await nextTick();
    return baccaratBoot.promise;
  },
  get() {
    return baccaratController.value;
  },
  leave() {
    clearTimeout(bootTimer);
    baccaratBoot?.reject(new Error('바카라 입장이 취소되었습니다.'));
    baccaratController.value?.cancel();
    baccaratController.value = null;
  },
};

function onBaccaratReady(game) {
  clearTimeout(bootTimer);
  baccaratController.value = game;
  baccaratBoot?.resolve(game);
}

function onBaccaratError(error) {
  clearTimeout(bootTimer);
  baccaratBoot?.reject(error);
}

const {
  baccaratTable,
  handleBaccaratState,
  activeGame,
  activeRoom,
  recentRounds,
  playing,
  lastResult,
  handleSelectTable,
  handleStandUp,
  handlePlay,
} = useGameSession({
  api,
  auth,
  sceneRef,
  notify,
  dispatchHudSync,
  sound,
  baccarat,
  getSlotMachineId: () => slotMachineId.value,
  presentSlotResult: (result) => sceneRef.value?.slotRound('presentSlot', result),
});

const BlackjackGameView = defineAsyncComponent(() =>
  import('../components/games/blackjack/BlackjackGameView.vue')
);
const activeBlackjack = ref(null);
const blackjackEntering = ref(false);

async function enterBlackjack() {
  if (blackjackEntering.value || activeBlackjack.value) return;
  blackjackEntering.value = true;
  try {
    const captured = sceneRef.value?.captureView?.() || roomRestore.value;
    const match = /^bj-player-([1-6])$/.exec(captured?.seatId || '');
    const res = await api.post('/blackjack/join', {
      preferredSeat: match ? Number(match[1]) : 3,
    });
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

function onBlackjackBalance(balance) {
  if (auth.user && Number.isFinite(balance)) {
    auth.user.chipBalance = balance;
    dispatchHudSync(balance);
  }
}

function onBlackjackSettled() {
  auth.fetchMe().then(() => dispatchHudSync(auth.user?.chipBalance)).catch(() => {});
}

function closeBlackjack() {
  activeBlackjack.value = null;
}

const DiceGameView = defineAsyncComponent(() =>
  import('../components/games/dice/DiceGameView.vue')
);
const activeDice = ref(false);

function enterDice() {
  if (activeDice.value || activeBlackjack.value || activeGame.value) return;
  roomRestore.value = sceneRef.value?.captureView?.() || roomRestore.value;
  sceneRef.value?.prepareForGameExit();
  activeDice.value = true;
}

const activeCardGame = ref(null);
const statusToast = ref('');

// 셀카 모드 상태 (포토월 열기 시 캐릭터 얼굴 + 포토월 배경 구도로 전환)
const selfieMode = ref(false);

function enterSelfieView() {
  if (selfieMode.value) return;
  selfieMode.value = true;
  sceneRef.value?.pauseWalk?.();

  if (typeof sceneRef.value?.enterSelfiePhotoMode === 'function') {
    sceneRef.value.enterSelfiePhotoMode();
  } else {
    window.dispatchEvent(
      new CustomEvent('casino:photowall-selfie', { detail: { active: true } })
    );
  }
}

function exitSelfieView() {
  if (!selfieMode.value) return;
  selfieMode.value = false;

  if (typeof sceneRef.value?.exitSelfiePhotoMode === 'function') {
    sceneRef.value.exitSelfiePhotoMode();
  } else {
    window.dispatchEvent(
      new CustomEvent('casino:photowall-selfie', { detail: { active: false } })
    );
  }
  sceneRef.value?.resumeWalk?.();
}

// 통합 태블릿 상태
const tabletVisible = ref(false);
const tabletTab = ref('RANKING');
const exchangeAmount = ref(10000);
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

async function refreshChipPolicy() {
  if (!auth.isLoggedIn) return;
  try {
    const policy = await auth.fetchChipPolicy();
    if (policy) {
      chipPolicy.value = { ...chipPolicy.value, ...policy };
    }
  } catch {
    // 정책 조회 실패 시 현재 보유 칩 기준으로 로컬 표시 유지
  }
}

function openTablet(tab = 'RANKING') {
  exitSelfieView();
  tabletTab.value = tab === 'SHOP' ? 'RANKING' : tab;
  tabletVisible.value = true;
  sceneRef.value?.pauseWalk();
}

function closeTablet() {
  tabletVisible.value = false;
  dispatchHudSync(auth.user?.chipBalance);
  if (!activeGame.value && !activeCardGame.value && !selfieMode.value) {
    sceneRef.value?.resumeWalk();
  }
}

function openCardGame(gameCode) {
  exitSelfieView();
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
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Tab') {
    e.preventDefault();
    if (tabletVisible.value) closeTablet();
    else openTablet(tabletTab.value);
  } else if (e.code === 'Escape' && selfieMode.value) {
    exitSelfieView();
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeyDown));
onBeforeUnmount(() => {
  clearTimeout(bootTimer);
  baccarat.leave();
  window.removeEventListener('keydown', onGlobalKeyDown);
});

function notify(msg) {
  statusToast.value = msg;
  setTimeout(() => {
    statusToast.value = '';
  }, 3000);
}

async function handleDailyBonus() {
  try {
    const res = await auth.claimDailyBonus();
    dispatchHudSync(auth.user?.chipBalance);
    notify(res.message || '일일 보너스를 수령했습니다.');
  } catch (err) {
    notify(err.response?.data?.message || '보너스 수령에 실패했습니다.');
  }
}

// 일일 미션 상태 및 핸들러
const missions = ref([
  {
    code: 'PLAY_3',
    title: '오늘의 테이블 3판 참여',
    desc: '어떤 게임이든 오늘 3판 플레이하기',
    progress: 0,
    target: 3,
    reward: 3000,
    claimed: false,
  },
  {
    code: 'WIN_1',
    title: '승리의 한 수',
    desc: '오늘 게임에서 1회 이상 승리하기',
    progress: 0,
    target: 1,
    reward: 5000,
    claimed: false,
  },
  {
    code: 'WAGER_10K',
    title: '오늘의 베팅 10,000 CHIPS 달성',
    desc: '오늘 누적 베팅 금액 10,000 CHIPS 채우기',
    progress: 0,
    target: 10000,
    reward: 7000,
    claimed: false,
  },
]);
const loadingMissions = ref(false);
const claimingMissionCode = ref('');

async function loadMissions() {
  if (!auth.isLoggedIn || loadingMissions.value) return;
  loadingMissions.value = true;
  try {
    const res = await api.get('/chips/missions');
    const list = res.data?.data;
    if (Array.isArray(list) && list.length > 0) {
      missions.value = list;
    }
  } catch {
    // 백엔드 미션 API 연결 전에는 기본 카드 UI 유지
  } finally {
    loadingMissions.value = false;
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
    const res = await auth.withdrawChips(amount);
    dispatchHudSync(auth.user?.chipBalance);
    await refreshChipPolicy();
    notify(res.message || '칩 환전이 완료되었습니다.');
  } catch (err) {
    notify(err.response?.data?.message || '환전에 실패했습니다.');
  } finally {
    isExchanging.value = false;
  }
}

async function handleCardSettle({ delta, memo, done }) {
  try {
    if (delta > 0) {
      await api.post('/chips/charge', {
        userId: auth.user?.userId,
        amount: delta,
        memo: memo || 'CARD GAME WIN',
      });
    } else if (delta < 0) {
      await api.post('/chips/withdraw', {
        userId: auth.user?.userId,
        amount: Math.abs(delta),
        memo: memo || 'CARD GAME LOSE',
      });
    }
    await auth.fetchMe();
    dispatchHudSync(auth.user?.chipBalance);
  } catch (err) {
    notify(err.response?.data?.message || '칩 정산 반영에 실패했습니다.');
  } finally {
    done?.();
  }
}

async function handleOpenZone(zoneId, zonePosition) {
  if (zoneId === 'slot-coin-exchange') {
    openTablet('EXCHANGE');
    return;
  }

  exitSelfieView();
  // 아래 기존 코드 계속
  
  exitSelfieView();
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
      <CasinoHud @open-tablet="openTablet" />
    </div>

    <CasinoScene
      v-if="activeGame !== 'BACCARAT' && !activeBlackjack && !activeDice"
      ref="sceneRef"
      :restore-view="roomRestore"
      :hide-player-hud="Boolean(activeGame || activeCardGame || activeBlackjack || activeDice)"
      @open-game="handleOpenZone"
      @hud-updated="syncAuthFromHud"
      @photowall-open="enterSelfieView"
      @photowall-close="exitSelfieView"
    />

    <div
      v-if="!activeGame && !activeCardGame && !activeBlackjack && !activeDice && !selfieMode"
      class="controls-guide"
    >
      <span><strong>V키</strong> 시점 변경</span>
      <span><strong>WASD</strong> 이동</span>
      <span><strong>TAB</strong> 전적/자산</span>
      <span><strong>ESC</strong> 커서 해제</span>
    </div>

    <div
      v-if="!activeGame && !activeCardGame && !activeBlackjack && !activeDice && !selfieMode"
      class="quick-warp"
    >
      <span class="warp-title">QUICK JUMP</span>
      <button @click="handleSelectTable('BACCARAT')">🃏 바카라</button>
      <button @click="handleSelectTable('ROULETTE')">🎡 룰렛</button>
      <button @click="handleOpenZone('slot-left-1')">🎰 슬롯</button>
      <button @click="openCardGame('BLACKJACK')">🂡 블랙잭</button>
      <button @click="openCardGame('DICE')">🎲 주사위</button>
      <div class="warp-divider"></div>
      <button
        v-if="auth.user?.role === 'ADMIN'"
        class="admin-btn"
        @click="router.push('/admin')"
      >
        🛠 관리자 콘솔
      </button>
    </div>

    <!-- 셀카 촬영 모드 종료 컨트롤 -->
    <div v-if="selfieMode" class="selfie-bar">
      <span>📸 포토월 셀카 모드 (정면 얼굴 촬영)</span>
      <button class="btn-exit-selfie" @click="exitSelfieView">촬영 종료 (ESC)</button>
    </div>

    <BaccaratGameView
      v-if="activeGame === 'BACCARAT'"
      :playing="playing"
      :room-id="activeRoom?.roomId"
      :betting="baccaratBet"
      @table-state="handleBaccaratState"
      @place-chip="onChipPlaced"
      @select-chip="baccaratHud?.setChip($event)"
      @ready="onBaccaratReady"
      @error="onBaccaratError"
      @exit="handleStandUp"
    />

    <BaccaratGameHud
      v-if="activeGame === 'BACCARAT'"
      ref="baccaratHud"
      :table-state="baccaratTable"
      :room="activeRoom"
      :playing="playing"
      :last-result="lastResult"
      :recent-rounds="recentRounds"
      @change="baccaratBet = $event"
      @play="handlePlay"
      @stand-up="handleStandUp"
    />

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
        :playing="playing"
        :lastResult="lastResult"
        :recentRounds="recentRounds"
        @lever-pull="sceneRef?.slotRound('setLeverPull', $event)"
        @play="handlePlay"
        @look="sceneRef?.trackRouletteLook($event)"
        @stand-up="handleStandUp"
      />
    </div>

    <BlackjackGameView
      v-if="activeBlackjack"
      :room-id="activeBlackjack.roomId"
      @balance="onBlackjackBalance"
      @settled="onBlackjackSettled"
      @exit="closeBlackjack"
    />

    <DiceGameView v-if="activeDice" @exit="activeDice = false" />

    <CardTableOverlay
      v-if="activeCardGame"
      :gameCode="activeCardGame"
      :chipBalance="auth.user?.chipBalance ?? 0"
      @close="closeCardGame"
      @settle="handleCardSettle"
    />

    <CasinoTablet
      :visible="tabletVisible"
      :activeTab="tabletTab"
      :chips="auth.user?.chipBalance ?? 0"
      :nickname="auth.user?.nickname || ''"
      @close="closeTablet"
      @change-tab="(tab) => { tabletTab = tab; if (tab === 'MISSIONS') loadMissions(); }"
      @claim-bonus="handleDailyBonus"
    >
      <template #ranking>
        <div class="tablet-embed">
          <RankingModal @close="closeTablet" @toast="notify" />
        </div>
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
              :disabled="
                isExchanging ||
                (auth.user?.chipBalance ?? 0) >= chipPolicy.bankruptcyThreshold ||
                chipPolicy.remainingReliefCount <= 0
              "
              @click="handleClaimRelief"
            >
              {{ isExchanging ? '처리 중...' : `파산 구제 (+${chipPolicy.reliefAmount.toLocaleString()})` }}
            </button>
            <button class="btn-withdraw" :disabled="isExchanging" @click="handleWithdraw">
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

          <div class="mission-list">
            <div v-for="m in missions" :key="m.code" class="mission-card">
              <div class="mission-info">
                <div class="mission-title">{{ m.title }}</div>
                <div class="mission-desc">{{ m.desc }}</div>
                <div class="mission-progress">
                  진행도:
                  <strong>{{ Math.min(Number(m.progress), Number(m.target)).toLocaleString() }}</strong>
                  / {{ Number(m.target).toLocaleString() }}
                </div>
              </div>

              <div class="mission-right">
                <div class="mission-reward">+{{ Number(m.reward).toLocaleString() }} CHIPS</div>
                <button
                  class="btn-claim-mission"
                  :disabled="
                    m.claimed ||
                    Number(m.progress) < Number(m.target) ||
                    claimingMissionCode === m.code
                  "
                  @click="handleClaimMission(m)"
                >
                  {{
                    m.claimed
                      ? '수령 완료'
                      : claimingMissionCode === m.code
                        ? '지급 중...'
                        : Number(m.progress) >= Number(m.target)
                          ? '보상 받기'
                          : '진행 중'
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
.lobby-page {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  position: relative;
}

.hud-top-layer {
  position: relative;
  z-index: 45;
}

.hud-play-layer {
  position: relative;
  z-index: 35;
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

.quick-warp button.admin-btn {
  border-color: rgba(248, 113, 113, 0.65);
  background: rgba(248, 113, 113, 0.16);
  color: #fca5a5;
}

.selfie-bar {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 18px;
  border-radius: 999px;
  background: rgba(10, 14, 19, 0.9);
  border: 1px solid rgba(212, 175, 55, 0.6);
  color: #f8fafc;
  font-size: 13px;
  font-weight: 700;
  z-index: 40;
}

.btn-exit-selfie {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgba(248, 113, 113, 0.6);
  background: rgba(239, 68, 68, 0.22);
  color: #fecaca;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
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

.policy-hint {
  margin: 0;
  color: #cbd5e1;
  font-size: 12px;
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
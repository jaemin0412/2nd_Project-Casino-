<script setup>
import {useGameSession} from '../composables/common/useGameSession.js';

import { ref, shallowRef, nextTick, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue';
import BaccaratGameView from '../components/games/baccarat/BaccaratGameView.vue';
import BaccaratGameHud from '../components/games/baccarat/BaccaratGameHud.vue';
import api from '../api';
import { useAuthStore } from '../stores/auth';
import { sound } from '../utils/sound';
import CasinoHud from '../components/CasinoHud.vue';
import CasinoScene from '../components/CasinoScene.vue';
import GameStageOverlay from '../components/GameStageOverlay.vue';
import TablePlayHud from '../components/TablePlayHud.vue';
import CardTableOverlay from '../components/CardTableOverlay.vue';
import CasinoTablet from '../components/CasinoTablet.vue';
import ShopModal from '../components/ShopModal.vue';
import RankingModal from '../components/RankingModal.vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const auth = useAuthStore();
const sceneRef = ref(null);
const tablePlayHudRef = ref(null);
const gameStageRef = ref(null);
const slotMachineId = ref('slot-left-1');
const roomRestore = ref(null);
const baccaratController = shallowRef(null);
const baccaratHud = ref(null);
const baccaratBet = ref({unit:500,amount:0,option:null});
function onChipPlaced(bet){baccaratHud.value?.placeChip(bet);}
let baccaratBoot, bootTimer;
const baccarat = {
  capture() {
    roomRestore.value = sceneRef.value?.captureView() || roomRestore.value;
    sceneRef.value?.prepareForGameExit();
    baccaratController.value = null;
    baccaratBoot = {};
    baccaratBoot.promise = new Promise((resolve,reject)=>{baccaratBoot.resolve=resolve;baccaratBoot.reject=reject;});
    bootTimer=setTimeout(()=>baccaratBoot?.reject(new Error('바카라 로딩 시간이 초과되었습니다.')),90000);
  },
  async enter(){await nextTick();return baccaratBoot.promise;},
  get(){return baccaratController.value;},
  leave(){clearTimeout(bootTimer);baccaratBoot?.reject(new Error('바카라 입장이 취소되었습니다.'));baccaratController.value?.cancel();baccaratController.value=null;},
};
function onBaccaratReady(game){clearTimeout(bootTimer);baccaratController.value=game;baccaratBoot?.resolve(game);}
function onBaccaratError(error){clearTimeout(bootTimer);baccaratBoot?.reject(error);}
const {baccaratTable,handleBaccaratState,activeGame,activeRoom,recentRounds,playing,lastResult,refreshRoomState,handleSelectTable,handleStandUp,handlePlay}=useGameSession({
  api, auth, sceneRef, notify, dispatchHudSync, sound, baccarat,
  getSlotMachineId: () => slotMachineId.value,
  presentSlotResult: (result) => gameStageRef.value?.presentSlotResult(result),
});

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

  // CasinoScene 내부에 방 전환 메서드가 있는 경우 호출
  if (typeof sceneRef.value?.switchRoom === 'function') {
    sceneRef.value.switchRoom('vip-pool-room');
    return;
  }
  if (typeof sceneRef.value?.enterRoom === 'function') {
    sceneRef.value.enterRoom('vip-pool-room');
    return;
  }

  // 폴백: 전역 커스텀 이벤트로 방 전환 신호 전달
  window.dispatchEvent(
    new CustomEvent('casino:switch-room', {
      detail: { roomId: 'vip-pool-room' },
    })
  );
  notify('VIP 수영장으로 이동을 요청했습니다.');
}

const BlackjackGameView=defineAsyncComponent(()=>import('../components/games/blackjack/BlackjackGameView.vue'));
const activeBlackjack=ref(null),blackjackEntering=ref(false);
async function enterBlackjack(){
  if(blackjackEntering.value||activeBlackjack.value)return;blackjackEntering.value=true;
  try{const captured=sceneRef.value?.captureView?.()||roomRestore.value;const match=/^bj-player-([1-6])$/.exec(captured?.seatId||'');const res=await api.post('/blackjack/join',{preferredSeat:match?Number(match[1]):3});roomRestore.value=captured;sceneRef.value?.prepareForGameExit();activeBlackjack.value=res.data.data;}
  catch(e){notify(e.response?.data?.message||'블랙잭 입장에 실패했습니다.');sceneRef.value?.resumeWalk();}finally{blackjackEntering.value=false;}
}
function onBlackjackBalance(balance){if(auth.user&&Number.isFinite(balance)){auth.user.chipBalance=balance;dispatchHudSync(balance);}}
function onBlackjackSettled(){auth.fetchMe().then(()=>dispatchHudSync(auth.user?.chipBalance)).catch(()=>{});}
function closeBlackjack(){activeBlackjack.value=null;}
const PokerGameView = defineAsyncComponent(() => import('../components/games/poker/PokerGameView.vue'));
const activePoker = ref(null);
const pokerEntering = ref(false);

async function enterPoker() {
  if (pokerEntering.value || activePoker.value || activeBlackjack.value || activeGame.value) return;
  pokerEntering.value = true;
  try {
    const captured = sceneRef.value?.captureView?.() || roomRestore.value;
    const seat = /^poker-chair-([1-8])$/.exec(captured?.seatId || '');
    const response = await api.post('/poker/join', { preferredSeat: seat ? Number(seat[1]) : 1 });
    const room = response.data.data;
    if (!room?.roomId) throw new Error('포커 테이블 번호를 받지 못했습니다.');
    roomRestore.value = captured;
    sceneRef.value?.prepareForGameExit();
    activePoker.value = room;
  } catch (error) {
    notify(error.response?.data?.message || error.message || '포커 입장에 실패했습니다.');
    sceneRef.value?.resumeWalk();
  } finally {
    pokerEntering.value = false;
  }
}

const activeCardGame = ref(null);

const statusToast = ref('');

// VIP 태블릿 상태
const tabletVisible = ref(false);
const tabletTab = ref('SHOP'); // 'SHOP' | 'RANKING' | 'EXCHANGE'
const exchangeAmount = ref(10000);

const ZONE_TO_GAME = {
  baccarat: 'BACCARAT',
  roulette: 'ROULETTE',
  'slot-left-1': 'SLOT',
  'slot-left-2': 'SLOT',
  'slot-right-1': 'SLOT',
  'slot-right-2': 'SLOT',
  'slot-right-3': 'SLOT',
};

// CasinoScene의 3D HUD에 최신 칩·스탯 동기화 신호 전송
function dispatchHudSync(chipBalance) {
  window.dispatchEvent(
    new CustomEvent('casino:hud-sync', {
      detail: {
        chipBalance: chipBalance ?? auth.user?.chipBalance,
      },
    })
  );
}

// 3D HUD가 갱신될 때 Pinia 스토어(상단 바 CasinoHud)도 최신 값으로 맞춤
function syncAuthFromHud(hud) {
  if (!auth.user || !hud) return;
  auth.user.chipBalance = hud.chipBalance;
  if (hud.vipTierName) auth.user.vipTierName = hud.vipTierName;
  if (hud.vipTierCode) auth.user.vipTierCode = hud.vipTierCode;
  if (hud.vipTierLevel !== undefined) auth.user.vipTierLevel = hud.vipTierLevel;
  if (hud.badgeColor) auth.user.badgeColor = hud.badgeColor;
}

function openTablet(tab = 'SHOP') {
  tabletTab.value = tab;
  tabletVisible.value = true;
  sceneRef.value?.pauseWalk();
}

function closeTablet() {
  tabletVisible.value = false;
  // 태블릿 내 상점 구매·장착 등 변경사항을 3D HUD에 반영
  dispatchHudSync(auth.user?.chipBalance);
  if (!activeGame.value && !activeCardGame.value) {
    sceneRef.value?.resumeWalk();
  }
}

function openCardGame(gameCode) {
  if(gameCode==='BLACKJACK')return enterBlackjack();
  if (gameCode === 'POKER') return enterPoker();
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
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeyDown));
onBeforeUnmount(() => { clearTimeout(bootTimer);baccarat.leave();window.removeEventListener('keydown', onGlobalKeyDown); });

function notify(msg) {
  statusToast.value = msg;
  setTimeout(() => {
    statusToast.value = '';
  }, 3000);
}

// 태블릿 내 일일 보너스 / 충전 / 환전 처리
async function handleDailyBonus() {
  try {
    const res = await auth.claimDailyBonus();
    dispatchHudSync(auth.user?.chipBalance);
    notify(res.message || '일일 보너스를 수령했습니다.');
  } catch (err) {
    notify(err.response?.data?.message || '보너스 수령에 실패했습니다.');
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

async function handleWithdraw() {
  try {
    const res = await auth.withdrawChips(Number(exchangeAmount.value));
    dispatchHudSync(auth.user?.chipBalance);
    notify(res.message || '칩 환전 완료');
  } catch (err) {
    notify(err.response?.data?.message || '환전에 실패했습니다.');
  }
}

// 블랙잭·포커 정산 결과를 백엔드 칩 잔액 및 3D HUD에 실시간 반영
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

async function handleOpenZone(zoneId) {
  if (zoneId === 'blackjack') {
    openCardGame('BLACKJACK');
    return;
  }
  if (zoneId === 'poker') {
    openCardGame('POKER');
    return;
  }

  const gameCode = ZONE_TO_GAME[zoneId];
  if (!gameCode) {
    notify('입장 가능한 게임 테이블이 아닙니다.');
    sceneRef.value?.resumeWalk();
    return;
  }
  if (gameCode === 'SLOT') slotMachineId.value = zoneId;
  await handleSelectTable(gameCode);
}

</script>

<template>
  <div class="lobby-page">
    <div class="hud-top-layer">
      <CasinoHud @open-tablet="openTablet" />
    </div>

    <CasinoScene
      v-if="activeGame !== 'BACCARAT' && !activeBlackjack && !activePoker"
      :restore-view="roomRestore"
      ref="sceneRef"
      @open-game="handleOpenZone"
      @hud-updated="syncAuthFromHud"
    />

    <div v-if="!activeGame && !activeCardGame && !activeBlackjack && !activePoker" class="controls-guide">
      <span><strong>화면 클릭</strong> 1인칭 시점</span>
      <span><strong>WASD</strong> 이동</span>
      <span><strong>TAB</strong> VIP 태블릿</span>
      <span><strong>ESC</strong> 커서 해제</span>
    </div>

    <div v-if="!activeGame && !activeCardGame && !activeBlackjack && !activePoker" class="quick-warp">
      <span class="warp-title">QUICK JUMP</span>
      <button @click="handleSelectTable('BACCARAT')">🃏 바카라</button>
      <button @click="handleSelectTable('ROULETTE')">🎡 룰렛</button>
      <button @click="handleOpenZone('slot-left-1')">🎰 슬롯</button>
      <button @click="openCardGame('BLACKJACK')">🂡 블랙잭</button>
      <button @click="openCardGame('POKER')">♠️ 포커</button>
      <button class="vip-btn" @click="handleJumpVipPool">🏊 VIP 수영장</button>
      <div class="warp-divider"></div>
      <button class="tablet-btn" @click="openTablet('SHOP')">📱 VIP 태블릿</button>
      <button
        v-if="auth.user?.role === 'ADMIN'"
        class="admin-btn"
        @click="router.push('/admin')">
        🛠 관리자 콘솔
      </button>
    </div>

    <BaccaratGameView v-if="activeGame === 'BACCARAT'" :playing="playing" :room-id="activeRoom?.roomId" :betting="baccaratBet" @table-state="handleBaccaratState" @place-chip="onChipPlaced" @select-chip="baccaratHud?.setChip($event)" @ready="onBaccaratReady" @error="onBaccaratError" @exit="handleStandUp" />
    <BaccaratGameHud :table-state="baccaratTable" ref="baccaratHud" v-if="activeGame === 'BACCARAT'" @change="baccaratBet = $event" :room="activeRoom" :playing="playing" :last-result="lastResult" :recent-rounds="recentRounds" @play="handlePlay" @stand-up="handleStandUp" />

    <GameStageOverlay
      v-if="activeGame && activeGame !== 'BACCARAT'"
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
        :room="activeRoom"
        :playing="playing"
        :lastResult="lastResult"
        :recentRounds="recentRounds"
        @play="handlePlay"
        @stand-up="handleStandUp"
      />
    </div>

    <BlackjackGameView v-if="activeBlackjack" :room-id="activeBlackjack.roomId" @balance="onBlackjackBalance" @settled="onBlackjackSettled" @exit="closeBlackjack" />

    <PokerGameView
      v-if="activePoker"
      :room-id="activePoker.roomId"
      @balance="onBlackjackBalance"
      @exit="activePoker = null"
    />

    <CardTableOverlay
      v-if="activeCardGame"
      :gameCode="activeCardGame"
      :chipBalance="auth.user?.chipBalance ?? 0"
      @close="closeCardGame"
      @settle="handleCardSettle"
    />

    <!-- VIP 태블릿 통합 UI -->
    <CasinoTablet
      :visible="tabletVisible"
      :activeTab="tabletTab"
      :chips="auth.user?.chipBalance ?? 0"
      :nickname="auth.user?.nickname || ''"
      @close="closeTablet"
      @change-tab="(tab) => (tabletTab = tab)"
      @claim-bonus="handleDailyBonus"
    >
      <template #shop>
        <div class="tablet-embed">
          <ShopModal @close="closeTablet" @toast="notify" />
        </div>
      </template>

      <template #ranking>
        <div class="tablet-embed">
          <RankingModal @close="closeTablet" @toast="notify" />
        </div>
      </template>

      <template #exchange>
        <div class="exchange-panel">
          <h3>💱 AUREUM 칩 환전소</h3>
          <p class="exchange-sub">
            현재 보유 칩: <strong>{{ (auth.user?.chipBalance ?? 0).toLocaleString() }}</strong> CHIPS
          </p>

          <div class="exchange-input-wrap">
            <input v-model.number="exchangeAmount" type="number" min="100" step="1000" />
            <span>CHIPS</span>
          </div>

          <div class="quick-amounts">
            <button @click="exchangeAmount = 5000">5,000</button>
            <button @click="exchangeAmount = 10000">10,000</button>
            <button @click="exchangeAmount = 50000">50,000</button>
            <button @click="exchangeAmount = 100000">100,000</button>
          </div>

          <div class="exchange-actions">
            <button class="btn-charge" @click="handleCharge">칩 충전하기</button>
            <button class="btn-withdraw" @click="handleWithdraw">칩 환전하기</button>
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
  z-index: 45;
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
.tablet-embed :deep(.shop-card),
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
</style>
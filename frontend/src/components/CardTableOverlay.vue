<template>

  <div class="card-stage-overlay" :class="gameCode === 'POKER' ? 'theme-poker' : 'theme-blackjack'">
    <!-- 상단 상태 배너 -->
    <div class="stage-topbar">
      <div class="phase-pill">
        <span class="dot" :class="{ busy: phase === 'PLAYING' || phase === 'FLOP' }"></span>
        <strong>{{ gameCode === 'BLACKJACK' ? 'CASH-NO BLACKJACK' : 'CASH-NO TEXAS HOLD\'EM' }}</strong>
        <span class="sep">|</span>
        <span class="state-text">{{ phaseLabel }}</span>
      </div>
      <button type="button" class="exit-btn" @click="handleExit">
        ESC 테이블 나가기
      </button>
    </div>

    <!-- ==================== 1. 블랙잭 무대 ==================== -->
    <BlackjackTable v-if="gameCode === 'BLACKJACK'" :state="state" />

    <!-- ==================== 2. 포커 (카지노 홀덤) 무대 ==================== -->
    <PokerTable v-else :state="state" />

    <!-- ==================== 하단 베팅 & 액션 패널 ==================== -->
    <div class="bottom-panel">
      <!-- 대기/정산 상태: 칩 선택 + 딜 시작 -->
      <template v-if="phase === 'BETTING' || phase === 'RESULT'">
        <div class="bet-summary">
          <span class="bet-label">{{ gameCode === 'POKER' ? 'ANTE BET' : 'CURRENT BET' }}</span>
          <strong class="bet-value">{{ betAmount.toLocaleString() }} <small>CHIPS</small></strong>
          <span class="balance-note">보유: {{ chipBalance.toLocaleString() }}</span>
        </div>

        <div class="bet-controls">
          <div class="chip-rack">
            <button
              v-for="chip in CHIP_DENOMS"
              :key="chip.value"
              type="button"
              class="casino-chip"
              :class="{ active: betAmount === chip.value }"
              :style="{ backgroundColor: chip.color, color: chip.text }"
              @click="selectChip(chip.value)"
            >
              {{ chip.value >= 1000 ? `${chip.value / 1000}K` : chip.value }}
            </button>
          </div>

          <div class="adjust-group">
            <button type="button" class="adj-btn" @click="adjustBet(-500)">-500</button>
            <button type="button" class="adj-btn" @click="adjustBet(500)">+500</button>
            <button
              type="button"
              class="primary-action-btn"
              :disabled="settling || chipBalance < betAmount"
              @click="startRound"
            >
              {{ phase === 'RESULT' ? '다시 딜 (SPACE)' : '게임 시작 (SPACE)' }}
            </button>
          </div>
        </div>
      </template>

      <!-- 블랙잭 진행 중 액션 -->
      <template v-else-if="gameCode === 'BLACKJACK' && phase === 'PLAYING'">
        <div class="action-bar">
          <button type="button" class="act-btn hit" :disabled="settling" @click="bjHit">
            HIT (카드 받기)
          </button>
          <button type="button" class="act-btn stand" :disabled="settling" @click="bjStand">
            STAND (멈추기)
          </button>
          <button
            type="button"
            class="act-btn double"
            :disabled="settling || bjPlayerHand.length !== 2 || chipBalance < betAmount * 2"
            @click="bjDoubleDown"
          >
            DOUBLE (×2 · {{ (betAmount * 2).toLocaleString() }})
          </button>
        </div>
      </template>

      <!-- 포커 진행 중 액션 (플랍 후 CALL / FOLD) -->
      <template v-else-if="gameCode === 'POKER' && phase === 'FLOP'">
        <div class="action-bar">
          <button
            type="button"
            class="act-btn hit"
            :disabled="settling || chipBalance < betAmount * 2"
            @click="pkCallShowdown"
          >
            CALL & SHOWDOWN (+{{ betAmount.toLocaleString() }} CHIPS)
          </button>
          <button type="button" class="act-btn fold" :disabled="settling" @click="pkFold">
            FOLD (기권 · -{{ betAmount.toLocaleString() }})
          </button>
        </div>
      </template>
    </div>
  </div>

</template>
<script setup>
import {useCardTableSession} from '../composables/common/useCardTableSession.js';
import BlackjackTable from './games/blackjack/BlackjackTable.vue';
import PokerTable from './games/poker/PokerTable.vue';
const props = defineProps({
  gameCode: { type: String, required: true }, // 'BLACKJACK' | 'POKER'
  chipBalance: { type: Number, default: 0 },
});
const emit = defineEmits(['close', 'settle']);
const state=useCardTableSession(props,emit);
const {CHIP_DENOMS,betAmount,phase,settling,resultBanner,settleRound,phaseLabel,selectChip,adjustBet,startRound,handleExit,onKeyDown,bjPlayerHand,bjDealerHand,bjRevealDealer,bjDoubled,bjPlayerScore,bjDealerDisplayScore,startBlackjack,bjHit,bjStand,bjDoubleDown,pkPlayerHand,pkDealerHand,pkCommunity,pkRevealDealer,pkPot,pkPlayerEval,pkDealerEval,startPoker,pkCallShowdown,pkFold}=state;
</script>
<style scoped src="./games/common/cardTable.css"></style>

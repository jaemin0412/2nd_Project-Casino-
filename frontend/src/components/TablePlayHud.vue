<template>
  <RouletteBetting
    v-if="gameCode === 'ROULETTE'"
    :state="state"
    :chip-balance="chipBalance"
    :min-bet="room?.minBet"
    :playing="playing"
    :last-result="lastResult"
    @play="$emit('play', $event)"
    @look="$emit('look', $event)"
    @exit="$emit('stand-up')"
  />
  <SlotCabinetHud
    v-else-if="gameCode === 'SLOT'"
    :state="state"
    :playing="playing"
    :last-result="lastResult"
    :machine-id="slotMachineId"
    @lever-pull="$emit('lever-pull', $event)"
    @look="$emit('look', $event)"
    @exit="$emit('stand-up')"
  />
  <template v-else>

  <!-- 1. 상단 중앙: 시뮬레이터 단계 배너 -->
  <div class="phase-banner" :class="{ active: playing }">
    <span class="phase-dot"></span>
    <span class="phase-game">{{ room?.roomName || gameCode }}</span>
    <span class="phase-sep">|</span>
    <strong class="phase-state">{{ playing ? '라운드 진행 중...' : '베팅 단계' }}</strong>
  </div>

  <!-- 2. 중앙 팝업: WIN / BIG WIN / 패배 연출 -->
  <ResultPopup
    :visible="showResultPopup"
    :isWin="!!lastResult?.isWin"
    :payout="popupPayout"
    :betAmount="Number(betAmount)"
    :summary="lastResult?.detail || lastResult?.headline || ''"
  />

  <!-- 3. 우측 고정: 시뮬레이터 스타일 컨트롤 카드 -->
  <aside class="sim-control-card">
    <div class="sim-card-title">TABLE CONTROLS</div>

    <button class="sim-row-btn" :disabled="playing" @click="adjustBet(500)">
      <span class="key-cap">↑</span>
      <span>레이즈 (+500)</span>
    </button>
    <button class="sim-row-btn" :disabled="playing" @click="adjustBet(-500)">
      <span class="key-cap">↓</span>
      <span>낮추기 (-500)</span>
    </button>
    <button class="sim-row-btn" :disabled="playing" @click="resetBet">
      <span class="key-cap">R</span>
      <span>베팅 초기화</span>
    </button>

    <div class="sim-divider"></div>

    <button class="sim-play-btn" :disabled="playing" @click="submitPlay">
      <span class="key-cap dark">SPACE</span>
      <strong>{{ playing ? '추첨 중...' : gameCode === 'SLOT' ? '스핀 시작' : '베팅 완료' }}</strong>
    </button>

    <div class="sim-footer-row">
      <button class="sim-mini-btn" @click="toggleMute">
        {{ isMuted ? '🔇 음소거' : '🔊 사운드' }}
      </button>
      <button class="sim-mini-btn exit" @click="$emit('stand-up')">
        ESC 일어서기
      </button>
    </div>
  </aside>

  <!-- 4. 하단 중앙: 네온 베팅 배지 + 게임 테이블 베팅 판 -->
  <div class="bottom-dock">
    <div class="neon-bet-badge">
      <span class="neon-label">CURRENT BET · {{ selectedOption }}</span>
      <strong class="neon-amount">{{ betAmount.toLocaleString() }} <small>CHIPS</small></strong>
    </div>

    <div class="table-hud" :class="{ 'win-glow': lastResult?.isWin }">
      <!-- 바카라 로드맵 -->
      <BaccaratRoadmap v-if="gameCode === 'BACCARAT' && baccaratRoadmap.length" :state="state" />

      <!-- 바카라 베팅 구역 -->
      <BaccaratBetting v-if="gameCode === 'BACCARAT'" :state="state" />

      <!-- 하단 칩 랙 -->
      <div class="chip-rack-area">
        <div class="chip-rack">
          <button
            v-for="chip in CHIP_DENOMS"
            :key="chip.value"
            type="button"
            class="casino-chip shared-chip"
            :class="['chip-' + chip.value, { active: betAmount === chip.value }]"
            @click="selectChip(chip.value)"
          >
            ${{ chip.value.toLocaleString() }}
          </button>
        </div>
      </div>
    </div>
  </div>

  </template>
</template>
<script setup>
import './games/common/chipVisual.css';
import ResultPopup from './ResultPopup.vue';
import {useTableBetting} from '../composables/common/useTableBetting.js';
import SlotCabinetHud from './games/slot/SlotCabinetHud.vue';
import RouletteBetting from './games/roulette/RouletteBetting.vue';
import BaccaratBetting from './games/baccarat/BaccaratBetting.vue';
import BaccaratRoadmap from './games/baccarat/BaccaratRoadmap.vue';
const props = defineProps({
  gameCode: { type: String, required: true },
  chipBalance: Number,
  slotMachineId: String,
  room: { type: Object, default: null },
  playing: { type: Boolean, default: false },
  lastResult: { type: Object, default: null },
  recentRounds: { type: Array, default: () => [] },
});
const emit = defineEmits(['play', 'stand-up', 'look', 'lever-pull']);
const state=useTableBetting(props,emit);
const {betAmount,activeChip,selectedOption,isMuted,showResultPopup,CHIP_DENOMS,RED_NUMBERS,ROULETTE_GRID_NUMBERS,DOZEN_BETS,OUTSIDE_BETS,popupPayout,winningRouletteNumber,baccaratRoadmap,formatChipText,getPlacedChipStyle,selectOption,placeRouletteChip,selectChip,adjustBet,resetBet,toggleMute,submitPlay,onKeyDown}=state;
defineExpose({ submitPlay });
</script>
<style scoped src="./games/common/tableHud.css"></style>

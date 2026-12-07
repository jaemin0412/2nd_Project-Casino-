<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { sound } from '../utils/sound';
import ResultPopup from './ResultPopup.vue';

const props = defineProps({
  gameCode: { type: String, required: true },
  room: { type: Object, default: null },
  playing: { type: Boolean, default: false },
  lastResult: { type: Object, default: null },
  recentRounds: { type: Array, default: () => [] },
});

const emit = defineEmits(['play', 'stand-up']);

const betAmount = ref(500);
const activeChip = ref(500);
const selectedOption = ref('SPIN');
const isMuted = ref(sound.isMuted());

// WIN / 패배 팝업 상태
const showResultPopup = ref(false);
let popupTimer = null;

const CHIP_DENOMS = [
  { value: 100, color: '#e2e8f0', text: '#0f172a' },
  { value: 500, color: '#7c3aed', text: '#ffffff' },
  { value: 1000, color: '#dc2626', text: '#ffffff' },
  { value: 5000, color: '#d4af37', text: '#111111' },
];

// 유러피언 룰렛 3×12 숫자 배열 (위→아래 행 순서)
const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const ROULETTE_GRID_NUMBERS = [
  3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36,
  2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35,
  1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34,
];

const DOZEN_BETS = [
  { opt: 'DOZEN_1', label: '1st 12', sub: '3x', col: '2 / span 4' },
  { opt: 'DOZEN_2', label: '2nd 12', sub: '3x', col: '6 / span 4' },
  { opt: 'DOZEN_3', label: '3rd 12', sub: '3x', col: '10 / span 4' },
];

const OUTSIDE_BETS = [
  { opt: 'LOW', label: '1 - 18', col: '2 / span 2', tone: 'neutral' },
  { opt: 'EVEN', label: 'EVEN', col: '4 / span 2', tone: 'neutral' },
  { opt: 'RED', label: 'RED', col: '6 / span 2', tone: 'red' },
  { opt: 'BLACK', label: 'BLACK', col: '8 / span 2', tone: 'black' },
  { opt: 'ODD', label: 'ODD', col: '10 / span 2', tone: 'neutral' },
  { opt: 'HIGH', label: '19 - 36', col: '12 / span 2', tone: 'neutral' },
];

watch(
  () => props.gameCode,
  (code) => {
    if (code === 'BACCARAT') selectedOption.value = 'PLAYER';
    else if (code === 'ROULETTE') selectedOption.value = 'RED';
    else selectedOption.value = 'SPIN';
    showResultPopup.value = false;
  },
  { immediate: true }
);

watch(
  () => props.lastResult,
  (res) => {
    if (!res) return;
    showResultPopup.value = true;
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => {
      showResultPopup.value = false;
    }, 2600);
  }
);

const popupPayout = computed(() => {
  const r = props.lastResult;
  if (!r) return 0;
  if (typeof r.payout === 'number') return r.payout;
  if (typeof r.winAmount === 'number') return r.winAmount;
  if (typeof r.parsed?.payout === 'number') return r.parsed.payout;
  const match = `${r.headline || ''} ${r.detail || ''}`.match(/\+?\s*([\d,]+)/);
  return match ? Number(match[1].replace(/,/g, '')) : betAmount.value * 2;
});

const winningRouletteNumber = computed(() => {
  if (props.gameCode !== 'ROULETTE' || props.playing) return null;
  const num = props.lastResult?.parsed?.winningNumber;
  return num !== undefined && num !== null ? Number(num) : null;
});

function parseRoundData(round) {
  try {
    return typeof round.resultData === 'string'
      ? JSON.parse(round.resultData)
      : round.resultData;
  } catch {
    return null;
  }
}

const baccaratRoadmap = computed(() => {
  if (props.gameCode !== 'BACCARAT') return [];
  return props.recentRounds
    .map(parseRoundData)
    .filter((r) => r && r.winner)
    .slice(0, 12)
    .reverse();
});

function formatChipText(amount) {
  if (amount >= 1000) {
    const k = amount / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return String(amount);
}

function getPlacedChipStyle(amount) {
  if (amount >= 5000) return { backgroundColor: '#d4af37', color: '#111111' };
  if (amount >= 1000) return { backgroundColor: '#dc2626', color: '#ffffff' };
  if (amount >= 500) return { backgroundColor: '#7c3aed', color: '#ffffff' };
  return { backgroundColor: '#e2e8f0', color: '#0f172a' };
}

function selectOption(opt) {
  if (props.playing) return;
  sound.chipClick();
  selectedOption.value = opt;
}

// 룰렛 테이블 칸 클릭 시 칩 올리기 / 같은 칸 클릭 시 누적
function placeRouletteChip(opt) {
  if (props.playing) return;
  sound.chipClick();
  if (selectedOption.value === opt) {
    betAmount.value = Math.min(100000, Number(betAmount.value) + activeChip.value);
  } else {
    selectedOption.value = opt;
    betAmount.value = activeChip.value;
  }
}

function selectChip(amt) {
  if (props.playing) return;
  sound.chipClick();
  activeChip.value = amt;
  betAmount.value = amt;
}

function adjustBet(delta) {
  if (props.playing) return;
  sound.chipClick();
  betAmount.value = Math.max(100, Math.min(100000, Number(betAmount.value) + delta));
}

function resetBet() {
  if (props.playing) return;
  sound.chipClick();
  betAmount.value = activeChip.value;
}

function toggleMute() {
  isMuted.value = sound.toggleMute();
}

function submitPlay() {
  if (props.playing) return;
  sound.dealOrSpin();
  emit('play', {
    betOption: selectedOption.value,
    betAmount: Number(betAmount.value),
  });
}

function onKeyDown(e) {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') {
    e.preventDefault();
    submitPlay();
  } else if (e.code === 'ArrowUp' || e.code === 'Equal') {
    e.preventDefault();
    adjustBet(500);
  } else if (e.code === 'ArrowDown' || e.code === 'Minus') {
    e.preventDefault();
    adjustBet(-500);
  } else if (e.code === 'KeyR') {
    resetBet();
  } else if (e.code === 'Escape') {
    emit('stand-up');
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown));
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
  clearTimeout(popupTimer);
});
</script>

<template>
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
  <div class="bottom-dock" :class="{ 'is-roulette': gameCode === 'ROULETTE' }">
    <div class="neon-bet-badge">
      <span class="neon-label">CURRENT BET · {{ selectedOption }}</span>
      <strong class="neon-amount">{{ betAmount.toLocaleString() }} <small>CHIPS</small></strong>
    </div>

    <div class="table-hud" :class="{ 'win-glow': lastResult?.isWin, 'roulette-hud': gameCode === 'ROULETTE' }">
      <!-- 바카라 로드맵 -->
      <div v-if="gameCode === 'BACCARAT' && baccaratRoadmap.length" class="history-bar">
        <span class="history-label">ROADMAP</span>
        <div class="bead-row">
          <span
            v-for="(r, idx) in baccaratRoadmap"
            :key="idx"
            class="bead"
            :class="r.winner.toLowerCase()"
            :title="`P:${r.playerScore} vs B:${r.bankerScore}`"
          >
            {{ r.winner[0] }}
          </span>
        </div>
      </div>

      <!-- 바카라 베팅 구역 -->
      <div v-if="gameCode === 'BACCARAT'" class="baccarat-felt">
        <button
          class="felt-btn player"
          :class="{ active: selectedOption === 'PLAYER' }"
          @click="selectOption('PLAYER')"
        >
          <strong>PLAYER</strong>
          <span>2.0x</span>
        </button>
        <button
          class="felt-btn tie"
          :class="{ active: selectedOption === 'TIE' }"
          @click="selectOption('TIE')"
        >
          <strong>TIE</strong>
          <span>9.0x</span>
        </button>
        <button
          class="felt-btn banker"
          :class="{ active: selectedOption === 'BANKER' }"
          @click="selectOption('BANKER')"
        >
          <strong>BANKER</strong>
          <span>1.95x</span>
        </button>
      </div>

      <!-- 룰렛 직접 칩 배치 테이블 판 -->
      <div v-if="gameCode === 'ROULETTE'" class="roulette-mat-wrap">
        <div class="roulette-mat" @contextmenu.prevent="resetBet">
          <!-- 0번 (좌측 3행 세로) -->
          <button
            type="button"
            class="mat-cell zero"
            :class="{
              selected: selectedOption === 'NUM_0',
              winning: winningRouletteNumber === 0,
            }"
            @click="placeRouletteChip('NUM_0')"
          >
            <span class="cell-num">0</span>
            <span v-if="winningRouletteNumber === 0" class="win-marker">★</span>
            <span
              v-if="selectedOption === 'NUM_0'"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>

          <!-- 1~36번 (3×12 정통 배열) -->
          <button
            v-for="num in ROULETTE_GRID_NUMBERS"
            :key="num"
            type="button"
            class="mat-cell number"
            :class="{
              red: RED_NUMBERS.has(num),
              black: !RED_NUMBERS.has(num),
              selected: selectedOption === `NUM_${num}`,
              winning: winningRouletteNumber === num,
            }"
            @click="placeRouletteChip(`NUM_${num}`)"
          >
            <span class="cell-num">{{ num }}</span>
            <span v-if="winningRouletteNumber === num" class="win-marker">★</span>
            <span
              v-if="selectedOption === `NUM_${num}`"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>

          <!-- 1st / 2nd / 3rd 12 -->
          <button
            v-for="dozen in DOZEN_BETS"
            :key="dozen.opt"
            type="button"
            class="mat-cell outside dozen"
            :class="{ selected: selectedOption === dozen.opt }"
            :style="{ gridColumn: dozen.col, gridRow: 4 }"
            @click="placeRouletteChip(dozen.opt)"
          >
            <span>{{ dozen.label }} <small>({{ dozen.sub }})</small></span>
            <span
              v-if="selectedOption === dozen.opt"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>

          <!-- 1-18 / EVEN / RED / BLACK / ODD / 19-36 -->
          <button
            v-for="out in OUTSIDE_BETS"
            :key="out.opt"
            type="button"
            class="mat-cell outside"
            :class="[out.tone, { selected: selectedOption === out.opt }]"
            :style="{ gridColumn: out.col, gridRow: 5 }"
            @click="placeRouletteChip(out.opt)"
          >
            <span>{{ out.label }}</span>
            <span
              v-if="selectedOption === out.opt"
              class="placed-chip"
              :class="{ stacked: betAmount > activeChip }"
              :style="getPlacedChipStyle(betAmount)"
            >
              {{ formatChipText(betAmount) }}
            </span>
          </button>
        </div>
      </div>

      <!-- 하단 칩 랙 -->
      <div class="chip-rack-area">
        <div class="chip-rack">
          <button
            v-for="chip in CHIP_DENOMS"
            :key="chip.value"
            type="button"
            class="casino-chip"
            :class="{ active: (gameCode === 'ROULETTE' ? activeChip : betAmount) === chip.value }"
            :style="{ backgroundColor: chip.color, color: chip.text }"
            @click="selectChip(chip.value)"
          >
            {{ chip.value >= 1000 ? `${chip.value / 1000}K` : chip.value }}
          </button>
        </div>
        <p v-if="gameCode === 'ROULETTE'" class="chip-hint">
          칩 선택 후 판 위 칸 클릭 · 같은 칸 클릭 시 칩 누적 · 우클릭 초기화
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 1. 상단 단계 배너 */
.phase-banner {
  position: fixed;
  top: 72px;
  left: calc(50% - 110px);
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 20px;
  border-radius: 999px;
  background: rgba(10, 14, 20, 0.88);
  border: 1px solid rgba(212, 175, 55, 0.55);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
  z-index: 36;
  font-size: 13px;
  color: #e2e8f0;
}
.phase-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 8px #4ade80;
}
.phase-banner.active .phase-dot {
  background: #facc15;
  box-shadow: 0 0 10px #facc15;
}
.phase-game { color: #94a3b8; font-weight: 700; }
.phase-sep { color: rgba(255, 255, 255, 0.2); }
.phase-state { color: #fde047; letter-spacing: 0.5px; }

/* 3. 우측 시뮬레이터 컨트롤 카드 */
.sim-control-card {
  position: fixed;
  right: 22px;
  top: 50%;
  transform: translateY(-50%);
  width: 210px;
  padding: 14px;
  border-radius: 14px;
  background: rgba(10, 14, 20, 0.9);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(212, 175, 55, 0.45);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 42;
}
.sim-card-title {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
  color: #f5d77f;
  text-align: center;
  margin-bottom: 2px;
}
.sim-row-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.sim-row-btn:hover:not(:disabled) {
  border-color: rgba(212, 175, 55, 0.6);
  background: rgba(212, 175, 55, 0.14);
}
.sim-row-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.key-cap {
  min-width: 24px;
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.14);
  color: #fde047;
  font-size: 10px;
  font-weight: 900;
  text-align: center;
}
.key-cap.dark { background: rgba(15, 23, 42, 0.25); color: #0f172a; }
.sim-divider { height: 1px; background: rgba(255, 255, 255, 0.1); margin: 2px 0; }
.sim-play-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 12px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #d4af37, #fde047);
  color: #0f172a;
  font-size: 14px;
  cursor: pointer;
  box-shadow: 0 0 18px rgba(250, 204, 21, 0.35);
}
.sim-play-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.sim-footer-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 2px; }
.sim-mini-btn {
  padding: 7px 6px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.05);
  color: #cbd5e1;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.sim-mini-btn.exit { border-color: rgba(248, 113, 113, 0.45); color: #fca5a5; }

/* 4. 하단 중앙 도크 & 네온 베팅 배지 */
.bottom-dock {
  position: fixed;
  left: calc(50% - 110px);
  bottom: 14px;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  z-index: 40;
}
.neon-bet-badge {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 20px;
  border-radius: 999px;
  background: linear-gradient(180deg, #1a1408, #0c0a06);
  border: 2px dashed #facc15;
  box-shadow: 0 0 18px rgba(250, 204, 21, 0.45), inset 0 0 10px rgba(250, 204, 21, 0.18);
}
.neon-label { font-size: 11px; font-weight: 800; letter-spacing: 1px; color: #cbd5e1; }
.neon-amount { font-size: 18px; font-weight: 900; color: #fde047; text-shadow: 0 0 10px rgba(253, 224, 71, 0.55); }
.neon-amount small { font-size: 11px; color: #f5d77f; }

.table-hud {
  width: min(720px, calc(100vw - 280px));
  padding: 12px 16px;
  border-radius: 14px;
  background: rgba(10, 14, 20, 0.9);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(212, 175, 55, 0.45);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.7);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.table-hud.roulette-hud {
  width: min(840px, calc(100vw - 280px));
  background: linear-gradient(180deg, rgba(11, 56, 39, 0.94), rgba(7, 34, 24, 0.96));
  border: 2px solid rgba(212, 175, 55, 0.65);
}
.table-hud.win-glow {
  border-color: #facc15;
  box-shadow: 0 0 28px rgba(250, 204, 21, 0.35), 0 18px 44px rgba(0, 0, 0, 0.7);
}

/* 바카라 로드맵 & 펠트 */
.history-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.35);
}
.history-label { font-size: 10px; font-weight: 800; color: #94a3b8; letter-spacing: 1px; }
.bead-row { display: flex; gap: 5px; flex-wrap: wrap; }
.bead {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  color: #fff;
}
.bead.player { background: #2563eb; }
.bead.banker { background: #dc2626; }
.bead.tie { background: #16a34a; }

.baccarat-felt { display: grid; grid-template-columns: 1fr 0.7fr 1fr; gap: 8px; }
.felt-btn {
  padding: 10px;
  border-radius: 10px;
  border: 2px solid rgba(255, 255, 255, 0.14);
  background: rgba(15, 23, 42, 0.75);
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
}
.felt-btn span { font-size: 11px; opacity: 0.8; }
.felt-btn.player.active { border-color: #60a5fa; background: rgba(37, 99, 235, 0.35); }
.felt-btn.tie.active { border-color: #4ade80; background: rgba(22, 163, 74, 0.35); }
.felt-btn.banker.active { border-color: #f87171; background: rgba(220, 38, 38, 0.35); }

/* 룰렛 정통 펠트 테이블 보드 */
.roulette-mat-wrap {
  padding: 8px;
  border-radius: 10px;
  background: rgba(4, 24, 17, 0.75);
  border: 1px solid rgba(212, 175, 55, 0.5);
}
.roulette-mat {
  display: grid;
  grid-template-columns: 48px repeat(12, 1fr);
  grid-template-rows: repeat(3, 38px) 30px 32px;
  gap: 3px;
  user-select: none;
}
.mat-cell {
  position: relative;
  border: 1px solid rgba(212, 175, 55, 0.45);
  border-radius: 4px;
  color: #ffffff;
  font-weight: 800;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.1s, filter 0.15s, box-shadow 0.15s;
}
.mat-cell:hover {
  filter: brightness(1.22);
  border-color: #fde047;
  z-index: 2;
}
.mat-cell.zero {
  grid-column: 1;
  grid-row: 1 / span 3;
  background: linear-gradient(180deg, #16a34a, #15803d);
  font-size: 16px;
}
.mat-cell.number.red { background: linear-gradient(180deg, #c81e1e, #991b1b); }
.mat-cell.number.black { background: linear-gradient(180deg, #1f2937, #0f172a); }
.mat-cell.outside {
  background: rgba(15, 76, 54, 0.75);
  font-size: 12px;
  letter-spacing: 0.4px;
}
.mat-cell.outside small { font-size: 10px; opacity: 0.8; color: #fde047; }
.mat-cell.outside.red { background: linear-gradient(180deg, #b91c1c, #7f1d1d); }
.mat-cell.outside.black { background: linear-gradient(180deg, #1e293b, #090d16); }

.mat-cell.selected {
  border-color: #fde047;
  box-shadow: inset 0 0 12px rgba(253, 224, 71, 0.55);
}
.mat-cell.winning {
  border: 2px solid #fde047;
  box-shadow: 0 0 18px rgba(253, 224, 71, 0.95), inset 0 0 14px rgba(253, 224, 71, 0.65);
  z-index: 3;
  animation: winPulse 0.85s ease-in-out infinite alternate;
}
@keyframes winPulse {
  from { filter: brightness(1.1); }
  to { filter: brightness(1.45); }
}
.win-marker {
  position: absolute;
  top: 1px;
  right: 3px;
  font-size: 10px;
  color: #fde047;
  text-shadow: 0 1px 4px #000;
  pointer-events: none;
}

/* 테이블 판 위에 직접 올려지는 카지노 칩 */
.placed-chip {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 29px;
  height: 29px;
  border-radius: 50%;
  border: 2.5px dashed rgba(255, 255, 255, 0.88);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  font-weight: 900;
  line-height: 1;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.78), 0 0 0 1.5px rgba(0, 0, 0, 0.65);
  pointer-events: none;
  z-index: 5;
  animation: chipDrop 0.16s ease-out;
}
.placed-chip.stacked {
  box-shadow:
    0 3px 0 rgba(15, 23, 42, 0.95),
    0 5px 0 rgba(253, 224, 71, 0.85),
    0 8px 12px rgba(0, 0, 0, 0.85);
}
@keyframes chipDrop {
  from { transform: translate(-50%, -95%) scale(1.25); opacity: 0.7; }
  to { transform: translate(-50%, -50%) scale(1); opacity: 1; }
}

/* 칩 랙 */
.chip-rack-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}
.chip-rack { display: flex; justify-content: center; gap: 12px; }
.casino-chip {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 3px dashed rgba(255, 255, 255, 0.68);
  font-size: 11px;
  font-weight: 900;
  cursor: pointer;
  transition: transform 0.12s, box-shadow 0.12s;
}
.casino-chip.active {
  transform: translateY(-4px) scale(1.1);
  box-shadow: 0 0 14px rgba(250, 204, 21, 0.9);
}
.chip-hint {
  margin: 0;
  font-size: 11px;
  color: #bbf7d0;
  opacity: 0.85;
}
</style>
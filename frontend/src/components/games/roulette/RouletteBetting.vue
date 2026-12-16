<template>
  <div id="roulette-camera-controls" class="camera-controls"></div>
  <RouletteHandPointer :board="board" :bet-panel="betPanel" :enabled="available" :revision="revision" :action="action" :locked-control="lockedControl"
    @look="emit('look', $event)" @dwell="activate" @hover="hover = $event" @command="handleFist" @lost="cancelConfirmation" @unlock="unlockControl" />

  <button type="button" class="exit" @click="emit('exit')">방으로 돌아가기</button>
  <div v-if="showResult && lastResult?.parsed" class="roulette-result-monitor" role="status">
    <strong :class="lastResult.isWin ? 'success' : 'fail'">{{ lastResult.isWin ? 'SUCCESS' : 'FAIL' }}</strong>
    <span class="roulette-tile outcome-tile" :class="resultTone"
      :aria-label="'당첨 번호 ' + lastResult.parsed.winningNumber">{{ lastResult.parsed.winningNumber }}</span>
  </div>
  <p v-if="seconds" class="roulette-countdown" role="status">베팅 시작까지 {{ seconds }}초</p>

  <section v-else-if="!pending" ref="board" class="roulette-monitor" aria-label="룰렛 베팅판">
    <header>
      <strong>ROULETTE · BETTING</strong>
      <span>검지로 잠깐 가리켜 선택 · 주먹으로 칩 놓기</span>
    </header>

    <div class="roulette-grid">
      <button v-for="zone in zones" :key="zone.id" type="button" class="zone"
        :class="[zone.tone, { selected: chosen === zone.id, covered: covered.has(zone.number),
          muted: chosen && chosen !== zone.id && !covered.has(zone.number), dwelling: hover.hit === zone.id }]"
        :style="[zone.style, progressStyle(zone.id)]" :data-dwell="zone.id"
        :aria-pressed="chosen === zone.id" @click="chooseZone(zone.id)">
        <span>{{ zone.label }}</span>
        <small class="zone-payout">{{ zone.payout }}×</small>
        <small v-if="draft[zone.id]" class="draft-cell">{{ format(draft[zone.id]) }}</small>
      </button>

    </div>
    <div class="chip-tray-slot">
      <section v-if="chosen" ref="betPanel" class="chip-picker" aria-label="룰렛 임시 베팅">
        <div class="roulette-summary">
          <strong class="roulette-tile" :class="selectedZone?.tone" :aria-label="selectedLabel">{{ selectedZone?.label }}</strong>
          <span>배팅금액 <strong>{{ format(targetAmount) }}칩</strong></span>
        </div>
        <div class="chip-options">
          <button v-for="{ value } in denominations" :key="value" type="button" class="shared-chip roulette-chip"
            :class="['chip-' + value, { focused: chip === value, dwelling: hover.hit === 'chip:' + value }]"
            :style="progressStyle('chip:' + value)" :data-dwell="'chip:' + value"
            :aria-pressed="chip === value" @click="selectChip(value)">
            {{ format(value) }}
            <span v-if="chip === value" class="chip-check" aria-hidden="true">✓</span>
          </button>
          <div class="draft-confirm">
            <button type="button" class="bat-button" aria-label="배팅 완료" data-dwell="confirm" :disabled="!total"
              :class="{ dwelling: hover.hit === 'confirm', armed }" :style="progressStyle('confirm')"
              @click="submit">BAT!</button>
            <span :class="{ hidden: !armed }" :aria-hidden="!armed" role="status">주먹으로 확정</span>
          </div>
        </div>
        <div class="draft-actions">
          <button type="button" class="overlay-button" @click="place(chosen, chip)">칩 놓기</button>
          <button type="button" class="overlay-button" :disabled="!history.length" @click="undo">되돌리기</button>
          <button type="button" class="overlay-button" data-dwell="close"
            :class="{ dwelling: hover.hit === 'close' }" :style="progressStyle('close')"
            @click="closeOverlay">닫기</button>
        </div>
      </section>
    </div>
    <footer v-if="total && !chosen">
      <button type="button" class="overlay-button" @click="undo">되돌리기</button>
      <button type="button" class="bat-button" aria-label="배팅 완료" @click="submit">BAT!</button>
    </footer>
    <p class="roulette-gesture-hint" aria-live="polite">{{ gestureHint }}</p>
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
  </section>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import RouletteHandPointer from './RouletteHandPointer.vue';
import '../common/chipVisual.css';
import { playNpcVoice, stopNpcVoice } from '../../../utils/npcVoice.js';
import { playRouletteChip } from '../../../utils/rouletteSfx.js';

const props = defineProps({
  state: { type: Object, required: true },
  playing: Boolean, lastResult: Object, chipBalance: Number, minBet: Number,
});
const emit = defineEmits(['play', 'exit', 'look']);
const { CHIP_DENOMS: denominations, RED_NUMBERS, ROULETTE_GRID_NUMBERS, DOZEN_BETS, OUTSIDE_BETS } = props.state;
const board = ref(null);
const betPanel = ref(null);
const seconds = ref(5);
watch(seconds, (remaining) => {
  if (remaining === 0) {
    playNpcVoice('roulette-dealer-start', { retryOnInput: true });
  }
});
const chosen = ref(null);
const chip = ref(denominations[0].value);
const draft = ref({});
const history = ref([]);
const armed = ref(false);
const lockedControl = ref(null);
const hover = ref({});
const revision = ref(0);
const notice = ref('');
const pending = ref(false);
const showResult = ref(false);
const total = computed(() => Object.values(draft.value).reduce((sum, value) => sum + value, 0));
const targetAmount = computed(() => draft.value[chosen.value] ?? 0);
const available = computed(() => !seconds.value && !pending.value && !props.playing);
const gestureHint = computed(() => {
  if (armed.value) return '주먹을 쥐면 베팅을 확정합니다. 검지를 아래로 내리면 확정 대기를 해제합니다.';
  if (lockedControl.value) return '주먹으로 칩 한 개 · 2초 유지하면 연속 담기 · 검지를 아래로 내리면 칩 선택이 해제됩니다.';
  if (chosen.value) return '검지로 칩을 2초 가리켜 선택하세요. BAT!를 선택하면 확정 대기, 닫기를 가리키면 베팅판으로 돌아갑니다.';
  return '검지로 베팅할 숫자나 구역을 잠깐 가리켜 선택하세요.';
});
const action = computed(() => chosen.value && {
  target: chosen.value, chip: chip.value, confirm: armed.value, revision: revision.value,
});
const format = (amount) => amount.toLocaleString('ko-KR');
let timer;
let confirmFallback;
let resultTimer;

const zones = [
  { id: 'NUM_0', number: 0, label: '0', payout: 36, tone: 'zero', style: { gridColumn: 1, gridRow: '1 / span 5' } },
  ...ROULETTE_GRID_NUMBERS.map((number, index) => ({
    id: 'NUM_' + number, number, label: number, payout: 36, tone: RED_NUMBERS.has(number) ? 'red' : 'black',
    style: { gridColumn: index % 12 + 2, gridRow: Math.floor(index / 12) + 1 },
  })),
  ...DOZEN_BETS.map(({ opt, label, col }) => ({ id: opt, label, payout: 3, style: { gridColumn: col, gridRow: 4 } })),
  ...OUTSIDE_BETS.map(({ opt, label, col, tone }) => ({ id: opt, label, payout: 2, tone, style: { gridColumn: col, gridRow: 5 } })),
];
const groupLabels = {
  RED: '빨강', BLACK: '검정', ODD: '홀수', EVEN: '짝수',
  LOW: '1~18 범위', HIGH: '19~36 범위',
  DOZEN_1: '1~12 범위', DOZEN_2: '13~24 범위', DOZEN_3: '25~36 범위',
};
const selectedZone = computed(() => zones.find(({ id }) => id === chosen.value));
const resultTone = computed(() => {
  const number = Number(props.lastResult?.parsed?.winningNumber);
  return number === 0 ? 'zero' : RED_NUMBERS.has(number) ? 'red' : 'black';
});
const selectedLabel = computed(() => groupLabels[chosen.value] ?? `${chosen.value?.slice(4)}번`);
const covered = computed(() => {
  const target = chosen.value;
  if (!target || target.startsWith('NUM_')) return new Set();
  const dozen = DOZEN_BETS.findIndex(({ opt }) => opt === target);
  return new Set(ROULETTE_GRID_NUMBERS.filter((n) => {
    if (dozen >= 0) return Math.floor((n - 1) / 12) === dozen;
    return {
      RED: RED_NUMBERS.has(n), BLACK: !RED_NUMBERS.has(n),
      EVEN: n % 2 === 0, ODD: n % 2 === 1, LOW: n <= 18, HIGH: n >= 19,
    }[target];
  }));
});

function progressStyle(id) {
  return { '--dwell': hover.value.hit === id ? `${hover.value.progress * 100}%` : '0%' };
}

function invalidate() {
  armed.value = false;
  lockedControl.value = null;
  revision.value++;
}

function chooseZone(id) {
  if (!available.value || id === chosen.value) return;
  chosen.value = id;
  notice.value = '';
  invalidate();
}

function selectChip(value) {
  if (!available.value || (chip.value === value && !armed.value)) return;
  chip.value = value;
  invalidate();
}

function closeOverlay() {
  chosen.value = null;
  invalidate();
}

function activate(id) {
  if (!available.value) return;
  if (id === 'close') {
    if (chosen.value) closeOverlay();
  } else if (id === 'confirm') {
    if (total.value) {
      armed.value = true;
      lockedControl.value = 'confirm';
      revision.value++;
    }
  } else if (id.startsWith('chip:')) {
    selectChip(Number(id.slice(5)));
    lockedControl.value = id;
    revision.value++;
  } else if (!chosen.value) chooseZone(id);
}

function cancelConfirmation() {
  if (armed.value) invalidate();
}

function unlockControl() {
  invalidate();
}

function place(target, value, byFist = false) {
  if (!available.value || !target) return;
  if (total.value + value > 100000 || total.value + value > (props.chipBalance ?? Infinity)) {
    notice.value = total.value + value > (props.chipBalance ?? Infinity)
      ? '보유 칩이 부족합니다.' : '최대 베팅 금액은 100,000칩입니다.';
    return;
  }
  draft.value[target] = (draft.value[target] ?? 0) + value;
  history.value.push({ target, value });
  playRouletteChip();
  notice.value = '';
  if (!byFist) invalidate();
}

function undo() {
  if (!available.value || !history.value.length) return;
  const { target, value } = history.value.pop();
  draft.value[target] -= value;
  if (!draft.value[target]) delete draft.value[target];
  notice.value = '';
  invalidate();
}

function handleFist(captured) {
  if (captured.revision !== revision.value || !available.value) return;
  if (captured.confirm && armed.value) submit();
  else if (!captured.confirm) place(captured.target, captured.chip, true);
}

function submit() {
  if (!available.value || !total.value) return;
  invalidate();
  if (total.value > (props.chipBalance ?? Infinity)) {
    notice.value = '보유 칩이 부족합니다.';
    playNpcVoice('roulette-bet-failed');
    return;
  }
  if (Object.values(draft.value).some((value) => value < (props.minBet ?? 1))) {
    notice.value = `칸마다 최소 ${format(props.minBet)}칩을 놓아주세요.`;
    playNpcVoice('roulette-bet-failed');
    return;
  }
  pending.value = true;
  emit('play', { bets: Object.entries(draft.value).map(([betOption, betAmount]) => ({ betOption, betAmount })) });
  confirmFallback = setTimeout(() => { if (!props.playing) pending.value = false; }, 600);
}

function onKeyDown(event) {
  if (event.defaultPrevented || event.repeat || event.target.closest?.('dialog[open], input, textarea')) return;
  if (event.code === 'Escape') {
    if (chosen.value) closeOverlay();
    else emit('exit');
  }
  if (event.code === 'KeyR') undo();
  if (event.code === 'Space' && !event.target.closest?.('button')) {
    event.preventDefault();
    submit();
  }
}

watch(() => props.lastResult, (result) => {
  clearTimeout(resultTimer);
  showResult.value = Boolean(result?.parsed);
  if (!showResult.value) return;

  playNpcVoice(result.isWin ? 'roulette-bet-success' : 'roulette-bet-failed');

  resultTimer = setTimeout(() => {
    showResult.value = false;
  }, 3200);
});

watch(() => props.playing, (playing, wasPlaying) => {
  if (playing) clearTimeout(confirmFallback);
  if (!playing && wasPlaying) {
    pending.value = false;
    if (props.lastResult) {
      draft.value = {};
      history.value = [];
      chip.value = denominations[0].value;
      closeOverlay();
      notice.value = '';
    }
  }
});

onMounted(() => {
  const deadline = performance.now() + 5000;
  timer = setInterval(() => {
    seconds.value = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    if (!seconds.value) clearInterval(timer);
  }, 100);
  window.addEventListener('keydown', onKeyDown);
});
onBeforeUnmount(() => {
  stopNpcVoice();
  clearInterval(timer);
  clearTimeout(confirmFallback);
  clearTimeout(resultTimer);
  window.removeEventListener('keydown', onKeyDown);
});
</script>

<style scoped src="./rouletteMonitor.css"></style>

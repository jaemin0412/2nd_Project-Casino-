<template>
  <div id="roulette-camera-controls" class="camera-controls"></div>
  <RouletteHandPointer
    :board="board"
    :phase="phase"
    @look="emit('look', $event)"
    @choose-zone="chooseZone"
    @move-chip="moveChip"
    @add-chip="addChip(denominations[chipIndex].value)"
    @review="review"
    @submit="submit"
  />

  <button type="button" class="exit" @click="emit('exit')">방으로 돌아가기</button>
  <p v-if="lastResult?.parsed && phase !== 'spinning'" class="roulette-last-result" role="status">
    당첨 {{ lastResult.parsed.winningNumber }} · {{ lastResult.isWin ? '적중' : '미적중' }}
  </p>
  <p v-if="phase === 'waiting'" class="roulette-countdown" role="status">베팅 시작까지 {{ seconds }}초</p>

  <section v-else-if="phase !== 'spinning'" class="roulette-monitor" :class="{ picking: phase === 'chips' }" aria-label="룰렛 베팅판">
    <header>
      <strong>ROULETTE · BETTING</strong>
      <span>{{ heading }}</span>
    </header>

    <div ref="board" class="roulette-grid" :inert="phase === 'chips'">
      <button
        v-for="zone in zones"
        :key="zone.id"
        type="button"
        class="zone"
        :class="[zone.tone, { selected: chosen === zone.id }]"
        :style="zone.style"
        :data-zone="zone.id"
        :aria-pressed="chosen === zone.id"
        @click="chooseZone(zone.id)"
      >
        {{ zone.label }}
      </button>
    </div>

    <div v-if="phase === 'chips'" class="chip-picker">
      <p><span class="selected-zone">{{ chosenLabel }}</span> · <strong>${{ amount.toLocaleString() }}</strong></p>
      <div class="chip-options" aria-label="칩 금액">
        <button
          v-for="(chip, index) in denominations"
          :key="chip.value"
          type="button"
          class="shared-chip roulette-chip"
          :class="['chip-' + chip.value, { focused: index === chipIndex }]"
          @click="chipIndex = index; addChip(chip.value)"
        >${{ chip.value.toLocaleString() }}</button>
      </div>
      <small>검지 좌우 이동 · 주먹으로 담기 · 계속 쥐면 반복 · 검지 아래로 확인</small>
    </div>

    <footer v-if="phase !== 'zones'">
      <button type="button" @click="reset">초기화</button>
      <button v-if="phase === 'chips'" type="button" :disabled="!amount" @click="review">담기 완료</button>
      <template v-else>
        <span>{{ chosenLabel }} · ${{ amount.toLocaleString() }}</span>
        <button type="button" @click="phase = 'chips'">칩 더 담기</button>
        <button type="button" @click="submit">베팅 확정 · 주먹</button>
      </template>
    </footer>
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
  </section>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import RouletteHandPointer from './RouletteHandPointer.vue';
import '../common/chipVisual.css';

const props = defineProps({ state: { type: Object, required: true }, playing: Boolean, lastResult: Object });
const emit = defineEmits(['play', 'exit', 'look']);
const { CHIP_DENOMS: denominations, RED_NUMBERS, ROULETTE_GRID_NUMBERS, DOZEN_BETS, OUTSIDE_BETS } = props.state;
const board = ref(null);
const phase = ref('waiting');
const seconds = ref(5);
const chosen = ref(null);
const amount = ref(0);
const chipIndex = ref(0);
const notice = ref('');
const maxBet = 100000;
let timer;
let confirmFallback;

const zones = [
  { id: 'NUM_0', label: '0', tone: 'zero', style: { gridColumn: 1, gridRow: '1 / span 3' } },
  ...ROULETTE_GRID_NUMBERS.map((number, index) => ({
    id: 'NUM_' + number, label: number, tone: RED_NUMBERS.has(number) ? 'red' : 'black',
    style: { gridColumn: index % 12 + 2, gridRow: Math.floor(index / 12) + 1 },
  })),
  ...DOZEN_BETS.map(({ opt, label, col }) => ({ id: opt, label, style: { gridColumn: col, gridRow: 4 } })),
  ...OUTSIDE_BETS.map(({ opt, label, col, tone }) => ({ id: opt, label, tone, style: { gridColumn: col, gridRow: 5 } })),
];
const chosenLabel = computed(() => zones.find(({ id }) => id === chosen.value)?.label);
const heading = computed(() => ({
  zones: '베팅할 곳을 고르세요 · 엄지와 검지를 모으면 선택',
  chips: '얼마를 베팅할까요?',
  review: '베팅을 확인하고 주먹을 쥐세요',
})[phase.value]);

function reset() {
  chosen.value = null;
  amount.value = 0;
  chipIndex.value = 0;
  notice.value = '';
  phase.value = 'zones';
}

function chooseZone(id) {
  if (!['zones', 'review'].includes(phase.value) || !zones.some((zone) => zone.id === id)) return;
  if (chosen.value !== id) amount.value = 0;
  chosen.value = id;
  phase.value = 'chips';
}

function moveChip(direction) {
  if (phase.value !== 'chips') return;
  chipIndex.value = Math.max(0, Math.min(denominations.length - 1, chipIndex.value + direction));
}

function addChip(value) {
  if (phase.value !== 'chips' || !chosen.value) return;
  if (amount.value + value > maxBet) {
    notice.value = '최대 베팅 금액은 $100,000입니다.';
    return;
  }
  notice.value = '';
  amount.value += value;
}

function review() {
  if (phase.value !== 'chips') return;
  if (amount.value < denominations[0].value) {
    notice.value = '칩을 한 개 이상 담아주세요.';
    return;
  }
  notice.value = '';
  phase.value = 'review';
}

function submit() {
  if (phase.value !== 'review' || props.playing || !chosen.value || !amount.value) return;
  phase.value = 'spinning';
  emit('play', { betOption: chosen.value, betAmount: amount.value });
  confirmFallback = setTimeout(() => {
    if (!props.playing && phase.value === 'spinning') phase.value = 'review';
  }, 500);
}

function onKeyDown(event) {
  if (event.defaultPrevented || event.repeat || event.target.closest?.('dialog[open], input, textarea')) return;
  if (event.code === 'Escape') emit('exit');
  if (event.code === 'Space' && phase.value === 'review' && !event.target.closest?.('button')) {
    event.preventDefault();
    submit();
  }
}

watch(() => props.playing, (playing, wasPlaying) => {
  if (playing) clearTimeout(confirmFallback);
  if (!playing && wasPlaying) {
    if (props.lastResult) reset();
    else phase.value = 'review';
  }
});

onMounted(() => {
  const deadline = performance.now() + 5000;
  timer = setInterval(() => {
    seconds.value = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    if (!seconds.value) {
      clearInterval(timer);
      reset();
    }
  }, 100);
  window.addEventListener('keydown', onKeyDown);
});
onBeforeUnmount(() => {
  clearInterval(timer);
  clearTimeout(confirmFallback);
  window.removeEventListener('keydown', onKeyDown);
});
</script>

<style scoped src="./rouletteMonitor.css"></style>

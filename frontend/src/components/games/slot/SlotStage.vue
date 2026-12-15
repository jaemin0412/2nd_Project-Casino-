<template>
  <section class="slot-stage" :style="{ '--slot-accent': theme.accent }" :aria-label="theme.name">
    <div class="machine-view">
      <div ref="viewport" class="machine-viewport" aria-hidden="true"></div>
      <aside v-if="theme.freeSpins" class="bonus-panel" :class="{ 'bonus-active': bonusProgress }"
        aria-label="4번 기계 프리스핀">
        <strong>{{ theme.name }}</strong>
        <p class="bonus-title">프리스핀 보너스</p>
        <p class="bonus-condition">🔔 2개 이상 → 무료 3회</p>
        <p class="bonus-counter" role="status">{{ bonusStatus }}</p>
        <div class="bonus-payouts" aria-label="배당표">
          <span v-for="payout in payouts" :key="payout">{{ payout }}</span>
        </div>
      </aside>
      <button v-if="!fallback" type="button" class="machine-control" data-slot-gesture-target
        :style="{ left: control.x + '%', top: control.y + '%' }"
        :disabled="playing" @click="$emit('spin')">
        <span>{{ actionLabel }}</span>
      </button>

      <div v-else class="machine-fallback">
        <small>CASH-NO · SLOT {{ machineNumber }}</small>
        <h2>{{ theme.name }}</h2>
        <div class="fallback-reels">
          <span v-for="(symbol, index) in displayReels" :key="index"
            :class="{ rolling: index >= stoppedCount }">{{ SLOT_ICONS[symbol] || symbol }}</span>
        </div>
        <button type="button" data-slot-gesture-target :disabled="playing" @click="$emit('spin')">{{ actionLabel }}</button>
      </div>
    </div>
    <div v-if="!theme.freeSpins" class="slot-readout">
      <strong class="slot-name">{{ theme.name }}</strong>
      <span class="slot-payouts">{{ payouts.join('　') }}</span>
      <span class="slot-status" role="status">
        <span v-if="!playing" class="sr-only">{{ displayReels.join(' / ') }} · </span>
        {{ statusText }}
      </span>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watchEffect } from 'vue';
import { createSlotCabinet } from '../../../three/games/slot/cabinet.js';
import { slotMachineThemes } from '../../../games/slot/machineThemes.js';

const props = defineProps({
  machineId: { type: String, default: 'slot-left-1' },
  playing: Boolean,
  lastResult: Object,
  stageState: { type: Object, required: true },
});
defineEmits(['spin']);

const { SLOT_ICONS, displayReels, stoppedCount, bonusProgress } = props.stageState;
const viewport = ref(null);
const control = ref({ x: 75, y: 50 });
const fallback = ref(false);
const digital = computed(() => props.machineId.startsWith('slot-right-'));
const theme = computed(() => slotMachineThemes[props.machineId] ?? slotMachineThemes['slot-left-1']);
const machineNumber = computed(() => (digital.value ? 3 : 1) + Number(props.machineId.endsWith('-2')));
const actionLabel = computed(() => digital.value ? '스핀 버튼' : '레버 당기기');
const payouts = ['7️⃣ × 3 · 50배', '💎 × 3 · 20배', '🔔 × 3 · 12배', '🍒 × 3 · 3배'];
const outcome = computed(() => props.lastResult?.parsed?.outcomeLabel);
const statusText = computed(() => {
  if (props.playing && !props.lastResult) return '스핀 중…';
  return outcome.value || '스핀 준비';
});
const bonusStatus = computed(() => {
  const progress = bonusProgress.value;
  if (progress) return `${progress.current} / ${progress.total}회 진행 중`;
  if (props.lastResult?.parsed?.freeSpins?.length) return '프리스핀 완료';
  return statusText.value === 'MISS' ? '당첨 없음' : statusText.value;
});
let machine;
let stopWatching;
let canvas;

function showFallback(event) {
  event?.preventDefault();
  canvas?.removeEventListener('webglcontextlost', showFallback);
  stopWatching?.();
  machine?.dispose();
  machine = null;
  fallback.value = true;
}

onMounted(() => {
  try {
    machine = createSlotCabinet(
      viewport.value, digital.value, theme.value, (point) => { control.value = point; },
    );
    canvas = viewport.value.querySelector('canvas');
    canvas.addEventListener('webglcontextlost', showFallback);
    stopWatching = watchEffect(() => machine.update({
      reels: displayReels.value,
      icons: SLOT_ICONS,
      stoppedCount: stoppedCount.value,
      playing: props.playing,
    }));
  } catch {
    showFallback();
  }
});

onUnmounted(() => {
  canvas?.removeEventListener('webglcontextlost', showFallback);
  stopWatching?.();
  machine?.dispose();
});
</script>

<style scoped>
.slot-stage {
  --slot-accent: #e8c389;
  position: fixed;
  inset: 0;
  z-index: 28;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  padding: 96px max(232px, 13vw) clamp(139px, 16vh, 156px) 14px;
  background: radial-gradient(ellipse at 45% 52%, #181810 5%, #090a06 58%, #050504 92%);
}
.machine-view { position: relative; min-width: 0; min-height: 0; }
.machine-viewport { position: fixed; inset: 0; pointer-events: none; }
.machine-viewport :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}
.machine-control {
  position: absolute;
  transform: translate(-50%, -50%);
  border: 1px solid transparent;
  border-radius: 50%;
  width: clamp(44px, 9vh, 87px);
  aspect-ratio: 1;
  background: transparent;
  color: var(--slot-accent);
  cursor: pointer;
}
.machine-control:not(:disabled):is(:hover, :focus-visible) {
  border-color: var(--slot-accent);
  background: #ffffff10;
}
.machine-control:disabled { cursor: wait; }
.machine-control span {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 1px solid currentColor;
  border-radius: 8px;
  padding: 4px 8px;
  background: #110f18eb;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 650;
}
.slot-status {
  color: var(--slot-accent);
  font-weight: 650;
  text-shadow: 0 2px 12px #000;
}
.slot-readout {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 18px;
  text-align: center;
}
.slot-payouts { color: #cbb188; font-size: 0.75rem; }
.slot-name { color: var(--slot-accent); font-size: 0.8rem; }
.bonus-panel {
  position: absolute;
  top: clamp(5px, 2vh, 20px);
  left: clamp(4px, 2vw, 23px);
  z-index: 1;
  max-width: calc(100% - 10px);
  padding: 11px 15px;
  border: 1px solid #c584f1a8;
  border-radius: 11px;
  color: var(--slot-accent);
  background: linear-gradient(142deg, #2f1744fa, #130c1cf5 74%);
  box-shadow: 0 0 18px #9a4bd04d, inset 0 1px #e6b6ff45;
  pointer-events: none;
}
.bonus-panel strong { font-size: 0.67rem; letter-spacing: 0.11em; }
.bonus-panel p { margin: 2px 0 0; }
.bonus-title { color: #f8e9ff; font-size: clamp(0.82rem, 1.4vw, 1.12rem); font-weight: 800; }
.bonus-condition,
.bonus-counter { color: #ede0fb; font-size: 0.75rem; }
.bonus-payouts {
  display: grid;
  grid-template-columns: repeat(2, max-content);
  gap: 3px 10px;
  margin-top: 7px;
  padding-top: 6px;
  border-top: 1px solid #c584f143;
  color: #ded0e7;
  font-size: 0.67rem;
}
.bonus-active { border-color: #f0bdff; box-shadow: 0 0 30px #b051ff91, inset 0 1px #e6b6ff45; }
@media (max-width: 540px) {
  .bonus-panel { padding: 5px 9px; }
  .bonus-panel strong { display: none; }
  .bonus-payouts { display: none; }
}
.machine-fallback {
  position: absolute;
  inset: 0;
  margin: auto;
  width: min(100%, 410px);
  height: fit-content;
  padding: 16px;
  text-align: center;
  color: var(--slot-accent);
  background: #14101e;
  border: 2px solid currentColor;
  border-radius: 16px;
}
.machine-fallback h2 { margin: 5px 0 12px; font: bold 1.6rem Georgia, serif; }
.fallback-reels { display: flex; justify-content: center; gap: 7px; }
.fallback-reels span {
  border-radius: 8px;
  padding: 7px;
  background: linear-gradient(#b49f88, #fff2d5 50%, #aa9884);
  font-size: clamp(20px, 5vw, 34px);
}
.fallback-reels .rolling { animation: reel-motion 150ms linear infinite alternate; }
@keyframes reel-motion {
  from { transform: translateY(-3px); filter: blur(1px); }
  to { transform: translateY(3px); filter: blur(3px); }
}
@media (prefers-reduced-motion: reduce) {
  .fallback-reels .rolling { animation: none; opacity: 0.65; }
}
.machine-fallback button {
  margin-top: 8px;
  padding: 8px 13px;
  border: 0;
  border-radius: 7px;
  background: var(--slot-accent);
  color: #18101d;
  font-weight: 700;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 760px) {
  .slot-stage { padding: 112px min(33vw, 236px) 136px 4px; }
}
@media (max-width: 540px) {
  .slot-stage { padding: 110px 4px 36vh; }
}
</style>

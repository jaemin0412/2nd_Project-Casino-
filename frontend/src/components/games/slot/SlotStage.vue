<template>
  <section class="slot-stage" :class="{ digital }" aria-label="슬롯머신">
    <div class="machine-view">
      <div ref="viewport" class="machine-viewport" aria-hidden="true"></div>
      <button v-if="!fallback" type="button" class="machine-control"
        :style="{ left: control.x + '%', top: control.y + '%' }"
        :disabled="playing" @click="$emit('spin')">
        <span>{{ actionLabel }}</span>
      </button>

      <div v-else class="machine-fallback">
        <small>AUREUM · SLOT {{ machineNumber }}</small>
        <h2>GOLDEN SEVEN</h2>
        <div class="fallback-reels">
          <span v-for="(symbol, index) in displayReels" :key="index"
            :class="{ rolling: index >= stoppedCount }">{{ SLOT_ICONS[symbol] || symbol }}</span>
        </div>
        <button type="button" :disabled="playing" @click="$emit('spin')">{{ actionLabel }}</button>
      </div>
    </div>
    <div class="slot-readout">
      <span class="slot-payouts">7️⃣ × 3 · 50배　💎 × 3 · 20배　🔔 × 3 · 10배　🍒 × 3 · 5배</span>
      <span class="slot-status" role="status">
        <span v-if="!playing" class="sr-only">{{ displayReels.join(' / ') }} · </span>
        {{ playing ? '스핀 중…' : outcome || '스핀 준비' }}
      </span>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watchEffect } from 'vue';
import { createSlotCabinet } from '../../../three/games/slot/cabinet.js';

const props = defineProps({
  machineId: { type: String, default: 'slot-left-1' },
  playing: Boolean,
  lastResult: Object,
  stageState: { type: Object, required: true },
});
defineEmits(['spin']);

const { SLOT_ICONS, displayReels, stoppedCount } = props.stageState;
const viewport = ref(null);
const control = ref({ x: 75, y: 50 });
const fallback = ref(false);
const digital = computed(() => props.machineId.startsWith('slot-right-'));
const machineNumber = computed(() => (digital.value ? 3 : 1) + Number(props.machineId.endsWith('-2')));
const actionLabel = computed(() => digital.value ? '스핀 버튼' : '레버 당기기');
const outcome = computed(() => props.lastResult?.parsed?.outcomeLabel);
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
      viewport.value, digital.value, (point) => { control.value = point; }, showFallback,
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
  padding: 96px max(232px, 13vw) clamp(115px, 13vh, 130px) 14px;
  background: radial-gradient(ellipse at 45% 52%, #181810 5%, #090a06 58%, #050504 92%);
}
.slot-stage.digital { --slot-accent: #f0d6aa; }
.machine-view { position: relative; min-width: 0; min-height: 0; }
.machine-viewport { position: absolute; inset: 0; }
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
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 18px;
  text-align: center;
}
.slot-payouts { color: #cbb188; font-size: 0.75rem; }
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

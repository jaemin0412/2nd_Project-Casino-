<template>
  <MultilineSlotStage v-if="!coins" title="SOLAR TREASURE" hold-spin
    :playing="playing" :last-result="lastResult" :stage-state="stageState" @spin="$emit('spin')" />
  <section v-else class="hold-stage" aria-label="SOLAR TREASURE 홀드 앤 스핀">
    <SlotDigitalCabinet gold :active="rolling" />
    <div class="hold-cabinet">
      <header class="hold-header">
        <h2>SOLAR TREASURE</h2>
        <p>홀드 앤 스핀</p>
      </header>
      <div class="hold-readout" role="status">
        <span>{{ finished ? '보너스 완료' : `남은 재스핀 ${remaining}회` }}</span>
        <strong>누적 코인 보상 {{ coinMultiplier }}배</strong>
      </div>
      <div class="hold-grid" aria-label="코인 보너스 15칸">
        <div v-for="(value, cell) in coins" :key="cell" class="hold-cell"
          :class="{ locked: value > 0, rolling: rolling && value === 0 }"
          :aria-label="value > 0 ? `잠긴 코인 ${value}배` : '빈칸'">
          <span v-if="value > 0" class="hold-coin">{{ value }}×</span>
          <span v-else-if="rolling" class="hold-strip" aria-hidden="true"><span>◆</span><span>◉</span><span>◆</span></span>
          <span v-else aria-hidden="true" class="hold-empty">·</span>
        </div>
      </div>
      <div class="hold-footer">
        <p>코인은 잠기고, 새 코인이 나오면 재스핀 3회로 돌아가요.</p>
        <button v-if="finished" type="button" data-slot-gesture-target :disabled="playing" @click="$emit('spin')">다시 스핀</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue';
import MultilineSlotStage from './MultilineSlotStage.vue';
import SlotDigitalCabinet from './SlotDigitalCabinet.vue';
import { sound } from '../../../utils/sound.js';

const props = defineProps({
  playing: Boolean,
  lastResult: Object,
  stageState: { type: Object, required: true },
});
defineEmits(['spin']);

const coins = ref(null);
const remaining = ref(0);
const rolling = ref(false);
const finished = ref(false);
const coinMultiplier = computed(() => coins.value?.reduce((total, value) => total + value, 0) ?? 0);
let timer;
let resume;

function delay(milliseconds) {
  return new Promise((resolve) => {
    resume = resolve;
    timer = setTimeout(() => {
      resume = undefined;
      resolve(true);
    }, milliseconds);
  });
}

function cancelBonus() {
  clearTimeout(timer);
  resume?.(false);
  resume = undefined;
  rolling.value = false;
}

watch(() => props.playing, (playing) => {
  if (!playing) return;
  cancelBonus();
  coins.value = null;
  finished.value = false;
});
onUnmounted(cancelBonus);

async function presentBonus(bonus) {
  coins.value = bonus.initialCoins;
  remaining.value = bonus.initialRemaining;
  if (!await delay(670)) return;
  for (const frame of bonus.frames) {
    sound.dealOrSpin();
    rolling.value = true;
    if (!await delay(540)) return;

    if (frame.coins.some((value, index) => value > 0 && coins.value[index] === 0)) sound.chipClick();
    coins.value = frame.coins;
    remaining.value = frame.remaining;
    rolling.value = false;
    if (!await delay(390)) return;
  }
  finished.value = true;
}

defineExpose({ presentBonus });
</script>

<style scoped>
.hold-stage {
  position: fixed;
  inset: 0;
  z-index: 28;
  display: grid;
  place-items: center;
  padding: 104px max(250px, 15vw) 120px 16px;
  background: radial-gradient(ellipse at 44% 43%, #513922, #150f17 55%, #07060b 90%);
  color: #f9ebd4;
}
.hold-cabinet {
  position: relative;
  width: min(89%, 900px);
  padding: clamp(9px, 2vw, 24px);
  border: 2px solid #cea969;
  border-radius: 24px;
  background: linear-gradient(150deg, #392824, #130f1c 45%, #241828 69%, #0e0b16);
  box-shadow: 0 8px 30px #080408b0, inset 0 0 0 4px #35221b, inset 0 1px 16px #ffd29b36;
}
.hold-header { text-align: center; }
.hold-header h2 { margin: 0; color: #ffefd1; font: 700 clamp(16px, 3.4vw, 46px) Georgia, serif; letter-spacing: 0.07em; }
.hold-header p { margin: 3px 0; color: #ffd080; font-weight: 700; }
.hold-readout {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 3px 12px;
  margin: 8px 0;
  padding: 6px 10px;
  border: 1px solid #bd8e5688;
  border-radius: 8px;
  background: #211628;
  color: #ffe0a7;
  font-size: clamp(10px, 1.4vw, 14px);
}
.hold-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: clamp(3px, 1vw, 9px); }
.hold-cell {
  display: grid;
  place-items: center;
  height: clamp(35px, 8vh, 82px);
  border: 1px solid #8d668451;
  border-radius: 7px;
  overflow: hidden;
  background: linear-gradient(#201730, #352142 54%, #1b152b);
}
.hold-cell.locked { border-color: #e7aa60; background: radial-gradient(ellipse, #875c33, #342039 72%); }
.hold-coin {
  display: grid;
  place-items: center;
  width: clamp(23px, 6.6vh, 64px);
  aspect-ratio: 1;
  border-radius: 50%;
  border: 2px solid #ffe3a6;
  background: radial-gradient(circle at 36% 24%, #fff0b6, #eca343 62%, #935423 87%);
  color: #3e230f;
  font: 900 clamp(11px, 2.5vh, 24px) system-ui, sans-serif;
  box-shadow: 0 3px 12px #0007, inset 0 0 0 3px #9b541f60;
}
.hold-empty { opacity: 0.28; color: #ca9efc; font-size: 1.45rem; }
.hold-cell.rolling { animation: empty-cell-roll 170ms linear infinite alternate; }
.hold-strip { display: grid; grid-auto-rows: clamp(35px, 8vh, 82px); animation: roll-strip 240ms linear infinite; }
.hold-strip span { align-self: center; color: #edc5ff; opacity: 0.8; }
@keyframes empty-cell-roll { to { background-color: #714982; filter: brightness(1.8); } }
@keyframes roll-strip { to { transform: translateY(-66.66%); } }
.hold-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 9px; }
.hold-footer p { margin: 0; font-size: clamp(9px, 1vw, 13px); }
.hold-footer button {
  border: 1px solid #ffe0a7;
  border-radius: 8px;
  padding: 6px 10px;
  background: #ebbf75;
  color: #251707;
  font-weight: 800;
  white-space: nowrap;
}
.hold-footer button:disabled { opacity: 0.55; }
@media (max-width: 760px) { .hold-stage { padding: 105px min(33vw, 240px) 128px 6px; } }
@media (max-width: 540px) { .hold-stage { padding: 101px 6px 32vh; } }
@media (prefers-reduced-motion: reduce) {
  .hold-cell.rolling { animation: none; background: #5b3c6c; }
  .hold-strip { animation: none; }
}
</style>

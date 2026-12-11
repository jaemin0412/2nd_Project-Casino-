<template>
  <section class="multiline-stage" :class="{ 'is-hold-spin': holdSpin }" :aria-label="title + ' 슬롯'">
    <SlotDigitalCabinet :gold="holdSpin" :active="playing" />
    <div class="nova-cabinet">
      <header class="nova-header">
        <h2>{{ title }}</h2>
        <span>{{ holdSpin ? '5릴 · 코인 잠금 보너스' : '5릴 · 5개 당첨선' }}</span>
      </header>

      <div class="nova-reels" aria-label="릴 5개, 각 3칸">
        <div v-for="(reel, column) in displayReels" :key="column"
          class="nova-reel" :class="{ moving: column >= stoppedCount }">
          <div v-if="column >= stoppedCount" class="nova-strip"
            :style="{ '--reel-index': column, '--reel-symbol-count': symbols.length }" aria-hidden="true">
            <span v-for="(symbol, index) in rollingSymbols" :key="index" class="nova-cell">
              {{ icon(symbol) }}
            </span>
          </div>
          <span v-else v-for="(symbol, row) in reel" :key="row" class="nova-cell"
            :class="{ 'nova-hit': winningCells.has(row * 5 + column) }"
            :aria-label="symbol">{{ icon(symbol) }}</span>
        </div>
      </div>

      <div class="nova-console">
        <div>
          <strong role="status">{{ status }}</strong>
          <span>{{ holdSpin ? '코인 6개 이상이면 보너스 발동' : '가로 3개 · V자 2개' }}</span>
        </div>
        <button type="button" data-slot-gesture-target :disabled="playing" @click="$emit('spin')">스핀</button>
      </div>
    </div>
    <p class="nova-paytable">왼쪽부터 일치 · 3개 5배 / 4개 15배 / 5개 50배 · 베팅 금액을 5개 선으로 나눠 계산</p>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import SlotDigitalCabinet from './SlotDigitalCabinet.vue';

const props = defineProps({
  title: { type: String, default: 'NOVA ORBIT' },
  holdSpin: Boolean,
  playing: Boolean,
  lastResult: Object,
  stageState: { type: Object, required: true },
});
defineEmits(['spin']);

const { SLOT_ICONS, displayReels, stoppedCount } = props.stageState;
const symbols = props.holdSpin ? [...Object.keys(SLOT_ICONS), 'COIN'] : Object.keys(SLOT_ICONS);
const rollingSymbols = [...symbols, ...symbols, ...symbols];
const icon = (symbol) => symbol === 'COIN' ? '🪙' : SLOT_ICONS[symbol] || symbol;
const wins = computed(() => props.lastResult?.parsed?.winningLines ?? []);
const winningCells = computed(() => {
  const cells = new Set();
  for (const line of wins.value) {
    line.rows.slice(0, line.matched).forEach((row, column) => cells.add(row * 5 + column));
  }
  return cells;
});
const status = computed(() => {
  if (props.playing && !props.lastResult) return '스핀 중…';
  if (!props.lastResult) return '스핀 준비';
  return wins.value.length ? `당첨선 ${wins.value.length}개` : '당첨선 없음';
});
</script>

<style scoped>
.multiline-stage {
  position: fixed;
  inset: 0;
  z-index: 28;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 104px max(250px, 15vw) 118px 20px;
  background: radial-gradient(ellipse at 42% 43%, #192950, #0c1225 50%, #05070e 88%);
}
.nova-cabinet {
  position: relative;
  width: min(89%, 900px);
  padding: clamp(8px, 1.5vw, 19px);
  border: 2px solid #8094b7;
  border-top-color: #d4eaff;
  border-radius: 32px 32px 22px 22px;
  color: #ebf7ff;
  background: linear-gradient(154deg, #263856, #0b1020 32%, #131b34 52%, #070912 82%);
  box-shadow: 0 8px 30px #020309b0, inset 0 0 0 4px #080e1d, inset 0 1px 16px #8ab6dd30;
}
.nova-header {
  text-align: center;
  color: #a6e9ff;
  border-radius: 15px;
  padding: 10px;
  background: radial-gradient(ellipse at 50% 0%, #214269, #080b16 88%);
  border: 1px solid #74cfff66;
}
.nova-header h2 {
  margin: 0;
  color: #f0faff;
  font: 800 clamp(1rem, 3vw, 2.7rem) system-ui, sans-serif;
  letter-spacing: 0.14em;
  text-shadow: 0 0 18px #4fb9f7;
}
.nova-header span { font-size: 0.78rem; }
.nova-reels {
  --reel-row: clamp(31px, 7.5vh, 86px);
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 5px;
  padding: 5px;
  border: 1px solid #6fb3e8;
  background: #060911;
  border-radius: 10px;
}
.nova-reel {
  position: relative;
  height: calc(var(--reel-row) * 3);
  overflow: hidden;
  border-radius: 5px;
  background: linear-gradient(90deg, #050813, #2b3f6e 48%, #080c1b 97%);
}
.nova-reel::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(#02030abe, transparent 25%, #c6e7ff1a 49%, transparent 65%, #02030acc);
}
.nova-cell {
  display: grid;
  place-items: center;
  height: var(--reel-row);
  border-bottom: 1px solid #7fadf53b;
  font-size: clamp(15px, 4.6vh, 40px);
  text-shadow: 0 2px 10px #040b22;
}
.nova-hit { background: #397fa273; box-shadow: inset 0 0 0 2px #9cefff; }
.nova-strip {
  animation: nova-rolling 480ms linear infinite;
  animation-delay: calc(-43ms * var(--reel-index));
}
.moving .nova-strip { filter: blur(1.2px); }
@keyframes nova-rolling { to { transform: translateY(calc(var(--reel-row) * var(--reel-symbol-count) * -1)); } }
@media (prefers-reduced-motion: reduce) {
  .nova-strip { animation: none; }
}
.nova-console {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 14px 4px 1px;
}
.nova-console span { display: block; color: #aabedb; font-size: 0.75rem; }
.nova-console button {
  min-width: 78px;
  padding: 10px 22px;
  color: #061222;
  font-weight: 850;
  background: radial-gradient(ellipse at 40% 20%, #f6fdff, #7cc5ff 47%, #4279c0 83%);
  border: 2px solid #b6e6ff;
  border-radius: 999px;
  box-shadow: 0 4px 0 #162d57, 0 5px 17px #2b9cff65, inset 0 -2px 5px #24417b;
  cursor: pointer;
}
.nova-console button:disabled { opacity: 0.55; cursor: wait; }
.nova-console button:not(:disabled):active { transform: translateY(3px); box-shadow: 0 2px 0 #162d57; }
.nova-paytable { position: relative; color: #e3edff; font-size: 0.76rem; margin: 14px 0 0; text-align: center; text-shadow: 0 1px 5px #000; }
.is-hold-spin { background: radial-gradient(ellipse at 44% 43%, #513922, #150f17 55%, #07060b 90%); }
.is-hold-spin .nova-cabinet {
  border-color: #c9a168;
  background: linear-gradient(135deg, #8a693b, #1b1416 17%, #39303b 47%, #110e16 76%, #513a2d);
  box-shadow: 0 0 35px #b97c354d, 0 30px 70px #000b, inset 0 0 0 4px #241a19;
}
.is-hold-spin .nova-header { background: radial-gradient(ellipse at 50% 10%, #59401e, #261b27 76%); border-color: #e0b77778; }
.is-hold-spin .nova-header h2 { color: #ffe6ad; text-shadow: 0 0 20px #eda64d88; }
.is-hold-spin .nova-header span { color: #eed1ab; }
.is-hold-spin .nova-reels { border-color: #c6a275; }
.is-hold-spin .nova-reel { background: linear-gradient(90deg, #171027, #3a2851 48%, #1b132b); }
.is-hold-spin .nova-console button {
  color: #2e1908;
  border-color: #ffe0a0;
  background: radial-gradient(ellipse at 42% 18%, #fff9d1, #e4ae54 55%, #914a1c 93%);
  box-shadow: 0 4px 0 #4a2512, 0 5px 20px #d5964565;
}
@media (max-width: 760px) { .multiline-stage { padding: 105px min(33vw, 240px) 128px 6px; } }
@media (max-width: 540px) { .multiline-stage { padding: 101px 6px 32vh; } }
</style>

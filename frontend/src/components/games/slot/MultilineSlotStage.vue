<template>
  <section class="multiline-stage" :class="{ 'is-hold-spin': holdSpin }" :aria-label="title + ' 슬롯'">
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
        <button type="button" :disabled="playing" @click="$emit('spin')">스핀</button>
      </div>
    </div>
    <p class="nova-paytable">왼쪽부터 일치 · 3개 5배 / 4개 15배 / 5개 50배 · 베팅 금액을 5개 선으로 나눠 계산</p>
  </section>
</template>

<script setup>
import { computed } from 'vue';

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
  width: min(100%, 850px);
  padding: clamp(12px, 2vw, 28px);
  border: 2px solid #8094b7;
  border-top-color: #d4eaff;
  border-radius: 32px 32px 22px 22px;
  color: #ebf7ff;
  background: linear-gradient(127deg, #333e5c, #101324 17%, #1c2440 45%, #0a0b17 75%, #303b58);
  box-shadow: 0 0 34px #3b8cf34d, 0 30px 70px #000b, inset 0 0 0 4px #101523;
}
.nova-header {
  text-align: center;
  color: #a6e9ff;
  border-radius: 15px;
  padding: 10px;
  background: radial-gradient(ellipse at 50% 10%, #254977, #101425 76%);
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
  --reel-row: clamp(31px, 7vh, 72px);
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
  height: calc(var(--reel-row) * 3);
  overflow: hidden;
  border-radius: 5px;
  background: linear-gradient(90deg, #10172c, #25365d 48%, #131a34);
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
  background: linear-gradient(#c9f5ff, #64b4fa);
  border: 1px solid #d7f5ff;
  border-radius: 999px;
  box-shadow: 0 0 18px #54c8ff7a;
  cursor: pointer;
}
.nova-console button:disabled { opacity: 0.55; cursor: wait; }
.nova-paytable { color: #c7d9fa; font-size: 0.76rem; margin: 8px 0 0; text-align: center; }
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
@media (max-width: 760px) { .multiline-stage { padding: 105px min(33vw, 240px) 128px 6px; } }
@media (max-width: 540px) { .multiline-stage { padding: 101px 6px 32vh; } }
</style>

<template>
  <div class="baccarat-roadmap" aria-label="바카라 결과 기록표">
    <div class="legend"><b>{{ live ? '현재 2덱 결과' : '최근 결과' }}</b><span class="banker">● BANKER</span><span class="player">● PLAYER</span><span class="tie">● TIE</span></div>
    <div v-if="tableState?.roundNo" class="round-details">
      <span>라운드 {{ tableState.roundNo }}</span>
      <span v-if="Number.isInteger(tableState.remainingCards)">남은 카드 {{ tableState.remainingCards }} / 104장</span>
    </div>
    <small v-else-if="live" class="round-details">라운드와 남은 카드 확인 중</small>
    <div class="bead-scroll">
    <div class="bead-grid" :class="{ 'shoe-grid': live }">
      <span v-for="i in (live ? 26 : 48)" :key="i" class="cell">
        <span v-if="results[i - 1]" class="result"
          :class="results[i - 1].winner.toLowerCase()"
          :title="'P:' + results[i - 1].playerScore + ' B:' + results[i - 1].bankerScore">
          {{ results[i - 1].winner[0] }}
        </span>
      </span>
    </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { currentShoeResults } from '../../../games/baccarat/shoeHistory.js';
const props = defineProps({ state: Object, tableState: Object, live: Boolean });
const results = computed(() => {
  const history = props.state.baccaratRoadmap.value;
  return props.live ? currentShoeResults(props.tableState, history) : history;
});
</script>

<style scoped>
.baccarat-roadmap { display: grid; gap: 5px; padding: 5px; }
.legend { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; font-size: 10px; color: #cbd5e1; }
.bead-grid { display: grid; grid-template-rows: repeat(6, 18px); grid-template-columns: repeat(8, 22px); grid-auto-flow: column; width: max-content; background: #e7e4d6; border: 1px solid #b6b5a6; }
.round-details { display: flex; flex-wrap: wrap; gap: 4px 10px; color: #efdeb3; font-size: 11px; }
.bead-scroll { max-width: 100%; overflow-x: auto; }
.shoe-grid { grid-template-rows: repeat(2, 18px); grid-template-columns: repeat(13, clamp(16px, 2vw, 22px)); }
.cell { display: grid; place-items: center; border-right: 1px solid #c5c7bb; border-bottom: 1px solid #c5c7bb; }
.result { display: grid; place-items: center; width: 15px; height: 15px; border-radius: 50%; color: white; font: bold 10px sans-serif; }
.legend .banker { color: #60a5fa; } .legend .player { color: #f87171; } .legend .tie { color: #4ade80; }
.result.banker { background: #2563eb; } .result.player { background: #dc2626; } .result.tie { background: #16a34a; }
</style>

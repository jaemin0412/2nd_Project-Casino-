<template>
  <div class="baccarat-roadmap" aria-label="바카라 최근 결과 기록표">
    <div class="legend"><b>최근 결과</b><span class="banker">● BANKER</span><span class="player">● PLAYER</span><span class="tie">● TIE</span></div>
    <div class="bead-grid">
      <span v-for="i in 48" :key="i" class="cell">
        <span v-if="baccaratRoadmap[i - 1]" class="result"
          :class="baccaratRoadmap[i - 1].winner.toLowerCase()"
          :title="'P:' + baccaratRoadmap[i - 1].playerScore + ' B:' + baccaratRoadmap[i - 1].bankerScore">
          {{ baccaratRoadmap[i - 1].winner[0] }}
        </span>
      </span>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({ state: Object });
const { baccaratRoadmap } = props.state;
</script>

<style scoped>
.baccarat-roadmap { display: grid; gap: 5px; padding: 5px; }
.legend { display: flex; gap: 12px; align-items: center; font-size: 10px; color: #cbd5e1; }
.bead-grid { display: grid; grid-template-rows: repeat(6, 18px); grid-template-columns: repeat(8, 22px); grid-auto-flow: column; width: max-content; background: #e7e4d6; border: 1px solid #b6b5a6; }
.cell { display: grid; place-items: center; border-right: 1px solid #c5c7bb; border-bottom: 1px solid #c5c7bb; }
.result { display: grid; place-items: center; width: 15px; height: 15px; border-radius: 50%; color: white; font: bold 10px sans-serif; }
.legend .banker { color: #60a5fa; } .legend .player { color: #f87171; } .legend .tie { color: #4ade80; }
.result.banker { background: #2563eb; } .result.player { background: #dc2626; } .result.tie { background: #16a34a; }
</style>

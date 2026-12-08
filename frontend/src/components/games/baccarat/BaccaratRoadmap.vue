<template>
<div  class="history-bar">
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
</template>
<script setup>
// The session owns these refs; destructuring keeps the same live refs.
const props = defineProps({ state: Object });
const {
  baccaratRoadmap,
} = props.state;
</script>
<style scoped src="../common/tableHud.css"></style>

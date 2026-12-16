<template>
  <div class="roulette-stage-view">
    <RouletteTablePreview
      :playing="playing"
      :result="lastResult"
      :winning-number="lastResult?.parsed?.winningNumber ?? null"
      :sectors="stageState.rouletteSectors.value"
    />
  </div>
</template>

<script setup>
import RouletteTablePreview from './RouletteTablePreview.vue';
defineProps({
  playing: Boolean,
  lastResult: Object,
  stageState: { type: Object, required: true },
});
</script>

<style scoped>
.roulette-stage-view {
  position: fixed;
  inset: 0;
  z-index: 28;
  background: radial-gradient(ellipse at 52% 34%, #254c3e, #112b22 66%, #0a1815);
}
</style>

<template>
<RouletteStage v-if="gameCode === 'ROULETTE'" v-bind="$props" :stage-state="roulette" />
<SlotStage v-else-if="gameCode === 'SLOT'" v-bind="$props" :stage-state="slot" />
<BaccaratStage v-else-if="gameCode === 'BACCARAT'" v-bind="$props" :stage-state="baccarat" />
<div v-else class="game-stage-overlay" :class="'theme-'+gameCode.toLowerCase()"><div class="stage-content"></div></div>
</template>
<script setup>
import RouletteStage from './games/roulette/RouletteStage.vue';
import { useRouletteStage } from '../composables/games/roulette/useRouletteStage.js';
import SlotStage from './games/slot/SlotStage.vue';
import { useSlotStage } from '../composables/games/slot/useSlotStage.js';
import BaccaratStage from './games/baccarat/BaccaratStage.vue';
import { useBaccaratStage } from '../composables/games/baccarat/useBaccaratStage.js';
const props = defineProps({
  gameCode: { type: String, required: true },
  playing: { type: Boolean, default: false },
  lastResult: { type: Object, default: null },
  recentRounds: { type: Array, default: () => [] },
});
const roulette=useRouletteStage(props);
const slot=useSlotStage(props);
const baccarat=useBaccaratStage(props);
</script>
<style scoped src="./games/common/stage.css"></style>

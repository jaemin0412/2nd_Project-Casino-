<template>
<RouletteStage v-if="gameCode === 'ROULETTE'" v-bind="stageProps" :stage-state="roulette" />
<SlotStage v-else-if="gameCode === 'SLOT'" :playing="playing" :last-result="lastResult"
  :machine-id="slotMachineId" :stage-state="slot" @spin="$emit('slot-spin')" />
<BaccaratStage v-else-if="gameCode === 'BACCARAT'" v-bind="stageProps" :stage-state="baccarat" />
<div v-else class="game-stage-overlay" :class="'theme-'+gameCode.toLowerCase()"><div class="stage-content"></div></div>
</template>
<script setup>
import { computed } from 'vue';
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
  slotMachineId: { type: String, default: 'slot-left-1' },
});
defineEmits(['slot-spin']);
const stageProps = computed(() => ({
  gameCode: props.gameCode,
  playing: props.playing,
  lastResult: props.lastResult,
  recentRounds: props.recentRounds,
}));
const roulette=useRouletteStage(props);
const slot=useSlotStage(props);
const baccarat=useBaccaratStage(props);
defineExpose({ presentSlotResult: slot.presentResult });
</script>
<style scoped src="./games/common/stage.css"></style>

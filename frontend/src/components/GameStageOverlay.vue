<template>
<RouletteStage v-if="gameCode === 'ROULETTE'" v-bind="stageProps" :stage-state="roulette" />
<template v-else-if="gameCode === 'SLOT'">
  <div ref="slotSurface">
    <HoldSpinStage v-if="holdSpin" ref="holdSpinStage" :playing="playing"
      :last-result="lastResult" :stage-state="slot" @spin="$emit('slot-spin')" />
    <MultilineSlotStage v-else-if="multiline" :playing="playing"
      :last-result="lastResult" :stage-state="slot" @spin="$emit('slot-spin')" />
    <SlotStage v-else :playing="playing" :last-result="lastResult"
      :machine-id="slotMachineId" :stage-state="slot" @spin="$emit('slot-spin')" />
  </div>
  <SlotGestureControls :key="slotMachineId" :surface="slotSurface"
    :lever="!slotMachineId.startsWith('slot-right-')" :playing="playing" />
</template>
<BaccaratStage v-else-if="gameCode === 'BACCARAT'" v-bind="stageProps" :stage-state="baccarat" />
<div v-else class="game-stage-overlay" :class="'theme-'+gameCode.toLowerCase()"><div class="stage-content"></div></div>
</template>
<script setup>
import { computed, ref } from 'vue';
import RouletteStage from './games/roulette/RouletteStage.vue';
import { useRouletteStage } from '../composables/games/roulette/useRouletteStage.js';
import SlotStage from './games/slot/SlotStage.vue';
import MultilineSlotStage from './games/slot/MultilineSlotStage.vue';
import HoldSpinStage from './games/slot/HoldSpinStage.vue';
import SlotGestureControls from './games/slot/SlotGestureControls.vue';
import { useSlotStage } from '../composables/games/slot/useSlotStage.js';
import { slotMachineThemes } from '../games/slot/machineThemes.js';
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
const holdSpin = computed(() => !!slotMachineThemes[props.slotMachineId]?.holdSpin);
const multiline = computed(() => holdSpin.value || !!slotMachineThemes[props.slotMachineId]?.multiline);
const slot=useSlotStage(props, multiline);
const baccarat=useBaccaratStage(props);
const slotSurface = ref(null);
const holdSpinStage = ref(null);
async function presentSlotResult(result) {
  const stage = holdSpinStage.value;
  await slot.presentResult(result);
  if (stage && stage === holdSpinStage.value && props.playing && result?.holdSpin) {
    await stage.presentBonus(result.holdSpin);
  }
}
defineExpose({ presentSlotResult });
</script>
<style scoped src="./games/common/stage.css"></style>

<!-- 프로젝트 화이팅  -->
<script setup>
import { computed } from 'vue';
import { backImage, cardImage, bestFive } from './sevenCardVisuals.js';
const props = defineProps({cards:{type:Array,default:()=>[]}, seatIndex:Number, own:Boolean, showdown:Boolean, pending:Object, highlight:Boolean, compact:Boolean});
const selected = computed(()=>props.highlight ? bestFive(props.cards) : []);
function visible(card,index) {
  return card && !card.hidden && (props.own || props.showdown || card.open === true || (card.open == null && index >= 2 && index <= 5));
}
</script>
<template>
  <div class="seven-hand" :class="{compact}">
    <img v-for="(card,i) in cards" :key="i" :data-card-index="i" class="seven-playing-card"
      :class="{pending:pending?.has(seatIndex+':'+i), best:selected.includes(i), dim:selected.length && !selected.includes(i)}"
      :src="visible(card,i) ? cardImage(card) : backImage" :alt="visible(card,i) ? card.label || '공개 카드' : '뒷면 카드'" draggable="false" />
  </div>
</template>
<style scoped>
.seven-hand{display:flex;justify-content:center;align-items:center;min-height:calc(var(--card-width,78px)*1.4 + 10px);padding:5px 3px;isolation:isolate}
.seven-playing-card{display:block;width:var(--card-width,78px);aspect-ratio:254/354;object-fit:contain;border-radius:5px;box-shadow:-2px 2px 5px #0009;flex:none}
.seven-playing-card+.seven-playing-card{margin-left:calc(var(--card-width,78px)*-.66)}
.pending{visibility:hidden}.best{outline:2px solid #e8c77b;transform:translateY(-4px);filter:drop-shadow(0 0 5px #dbb665)}.dim{filter:brightness(.62) saturate(.65)}
</style>


<script setup>
import { computed } from 'vue';
import HoldemLiveRank from '../holdem/HoldemLiveRank.vue';
import { backImage, cardImage } from './sevenCardVisuals.js';
import { arrangeSevenCardHand } from './sevenCardLiveRank.js';

const props = defineProps({
  cards: { type: Array, default: () => [] },
  seatIndex: Number,
  pending: Object,
  folded: Boolean,
});

const arrangement = computed(() => arrangeSevenCardHand(props.cards, props.seatIndex, props.pending));
</script>

<template>
  <div class="seven-live-hand" :class="{ folded }" :data-arrived-count="arrangement.arrivedCount">
    <div class="seven-live-summary">
      <HoldemLiveRank v-if="!folded && arrangement.evaluation" :key="arrangement.evaluation.rank" :evaluation="arrangement.evaluation" />
      <span v-if="!arrangement.evaluation && !folded" class="seven-rank-wait">카드 대기 중</span>
      <span v-if="folded" class="seven-rank-wait">FOLD</span>
      <span class="seven-card-count"><strong>{{ arrangement.arrivedCount }}</strong> / 7장</span>
    </div>

    <TransitionGroup tag="div" name="seven-live-card" class="seven-hand">
      <div
        v-for="entry in arrangement.entries"
        :key="entry.index"
        :data-card-index="entry.index"
        class="seven-live-slot"
        :class="{ 'awaiting-card': entry.pending, 'arrived-card': !entry.pending }"
      >
        <img
          class="seven-playing-card"
          :class="{
            pending: entry.pending,
            best: entry.best && !folded,
            dim: !entry.pending && !entry.best && !folded && arrangement.evaluation,
          }"
          :src="entry.pending ? backImage : cardImage(entry.card)"
          :alt="entry.pending || entry.card?.hidden ? '뒷면 카드' : entry.card?.label || '공개 카드'"
          draggable="false"
        />
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.seven-live-hand {
  width:100%;
  min-width:0;
}
.seven-live-summary {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  min-height:53px;
  padding:2px 5px;
}
.seven-live-summary :deep(.holdem-live-rank) {
  padding:5px 10px;
  max-width:calc(100% - 65px);
}
.seven-rank-wait { color:#a7b4c3; font-size:12px; }
.seven-card-count {
  flex:none;
  color:#c5bda9;
  font-size:11px;
  font-variant-numeric:tabular-nums;
}
.seven-card-count strong { color:#f3d597; font-size:16px; }
.seven-hand {
  display:flex;
  justify-content:center;
  align-items:center;
  min-height:calc(var(--card-width,78px)*1.394 + 12px);
  padding:5px 3px;
  isolation:isolate;
}
.seven-live-slot {
  flex:0 0 var(--card-width,78px);
  width:var(--card-width,78px);
  aspect-ratio:254/354;
  position:relative;
}
.seven-live-slot + .seven-live-slot {
  margin-left:calc(var(--card-width,78px)*-.66);
}
.seven-playing-card {
  display:block;
  width:100%;
  height:100%;
  object-fit:contain;
  border-radius:5px;
  box-shadow:-2px 2px 5px #0009;
  transition:filter .2s, box-shadow .2s;
}
.awaiting-card { visibility:hidden; }
.arrived-card .seven-playing-card { animation:card-arrive .2s ease-out both; }
.seven-playing-card.best {
  outline:2px solid #e8c77b;
  transform:translateY(-4px);
  filter:drop-shadow(0 0 5px #dbb665);
}
.seven-playing-card.dim { filter:brightness(.62) saturate(.65); }
.seven-live-card-move { transition:transform .25s cubic-bezier(.22,.65,.3,1); }
.seven-live-card-enter-active { transition:opacity .2s; }
.seven-live-card-enter-from { opacity:0; }
.folded .seven-playing-card { filter:brightness(.65) saturate(.65); }
@keyframes card-arrive {
  from { opacity:0; }
  to { opacity:1; }
}
@media (prefers-reduced-motion: reduce) {
  .seven-live-card-move,.seven-live-card-enter-active,.seven-playing-card { transition:none!important; }
  .arrived-card .seven-playing-card { animation:none; }
}
</style>


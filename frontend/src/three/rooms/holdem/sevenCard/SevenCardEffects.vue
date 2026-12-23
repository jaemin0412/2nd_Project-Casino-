<script setup>
import {backImage} from './sevenCardVisuals.js';
defineProps({flights:Array});
</script>
<template>
  <div class="seven-effects" aria-hidden="true">
    <div v-for="f in flights" :key="f.id" class="flight" :style="{'--x':f.x+'px','--y':f.y+'px','--dx':f.dx+'px','--dy':f.dy+'px','--duration':f.duration+'ms'}">
      <img v-if="f.kind==='card'" :src="backImage" alt="" class="flying-card" />
      <div v-else class="flying-chips"><i v-for="n in f.count" :key="n" class="seven-chip" :class="f.tier" :style="{left:((n-1)%4)*13+'px',top:Math.floor((n-1)/4)*-6+'px'}"/></div>
    </div>
  </div>
</template>
<style scoped>
.seven-effects{position:absolute;inset:0;pointer-events:none;z-index:12;overflow:hidden}.flight{position:absolute;left:var(--x);top:var(--y);animation:fly var(--duration) cubic-bezier(.22,.75,.3,1) forwards}.flying-card{width:46px;border-radius:4px;transform:translate(-50%,-50%);box-shadow:0 4px 9px #0008}.flying-chips{position:relative;width:60px;height:30px;transform:translate(-50%,-50%)}.flying-chips i{position:absolute}
@keyframes fly{0%{transform:translate(0,0);opacity:1}90%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}
</style>

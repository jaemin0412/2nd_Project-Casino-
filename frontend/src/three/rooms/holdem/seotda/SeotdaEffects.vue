<script setup>
import { ACTION_LABELS } from './seotdaVisuals.js';
defineProps({ flights:Array, popups:Array });
function flightStyle(f) {
  return { left:f.from.x+'px',top:f.from.y+'px','--dx':(f.to.x-f.from.x)+'px','--dy':(f.to.y-f.from.y)+'px','--duration':f.duration+'ms' };
}
</script>
<template>
  <div class="seotda-visual-effects" aria-hidden="true">
    <i v-for="f in flights" :key="f.id" :class="[f.kind==='card'?'flying-card':'seotda-money',f.tier,'flying']" :style="flightStyle(f)"><span v-if="f.kind==='money' && f.tier.endsWith('bar')">{{ f.tier === 'goldbar' ? '金' : '銀' }}</span></i>
    <strong v-for="p in popups" :key="p.id" class="action-pop" :class="'action-'+p.type.toLowerCase()" :style="{left:p.anchor.x+'px',top:p.anchor.y+'px'}">{{ ACTION_LABELS[p.type] || p.type }}</strong>
  </div>
</template>
<style scoped>
.seotda-visual-effects{position:absolute;inset:0;pointer-events:none;z-index:30;overflow:hidden;font-family:'Noto Sans KR',sans-serif}
.flying{position:absolute;animation:seotda-flight var(--duration) cubic-bezier(.19,.8,.35,1) both;will-change:transform}
.flying-card{width:46px;height:68px;border-radius:5px;border:3px solid #7e2118;background:repeating-linear-gradient(45deg,#ab211b 0 3px,#b62b22 3px 6px,#cc4c3a 6px 7px);box-shadow:inset 0 0 0 2px #ffba9860,0 6px 8px #16080590}
.action-pop{position:absolute;transform:translate(-50%,-50%);font:900 clamp(28px,3.4vw,52px)/1 'Noto Sans KR','Malgun Gothic',sans-serif;letter-spacing:-.03em;color:#fff6da;-webkit-text-stroke:1px #4b2410;text-shadow:0 3px 0 #291609,0 5px 12px #000;white-space:nowrap;animation:pop-up 1.2s ease-out both}
.action-ping{color:#c6f4a4}.action-half{color:#ffb568}.action-ddadang,.action-raise{color:#ff8760}.action-fold{color:#b9b5ac}.action-check{color:#d7d0c3}
.action-allin{font-size:clamp(42px,5.6vw,88px);color:#fff1a3;text-shadow:0 0 5px #ffd428,0 0 16px #ff9f00,0 0 35px #ffc83e,0 4px #844800;animation:allin-pop 1.4s ease-out both}
@keyframes seotda-flight{0%{transform:translate(-50%,-50%) scale(.8) rotate(-9deg);opacity:1}85%{opacity:1}100%{transform:translate(calc(var(--dx) - 50%),calc(var(--dy) - 50%)) scale(.9) rotate(13deg);opacity:0}}
@keyframes pop-up{0%{opacity:0;transform:translate(-50%,-4%) scale(.7)}13%{opacity:1;transform:translate(-50%,-40%) scale(1.13)}35%{transform:translate(-50%,-65%) scale(1)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-140%) scale(.98)}}
@keyframes allin-pop{0%{opacity:0;transform:translate(-50%,-10%) scale(.55);filter:brightness(2)}18%{opacity:1;transform:translate(-50%,-55%) scale(1.25);filter:brightness(1.8)}55%{opacity:1;transform:translate(-50%,-80%) scale(1)}100%{opacity:0;transform:translate(-50%,-145%) scale(.9)}}
</style>
<script setup>
defineProps({
  card: Object,
  src: String,
  visible: Boolean,
  own: Boolean,
  pending: Boolean,
  peek: Boolean,
  closeup: Boolean,
  index: Number,
});
</script>

<template>
  <div class="seotda-card" :class="{ 'await-deal': pending, 'peek-card': peek && own, 'closeup-card': closeup }" :data-card-index="index">
    <div class="card-face" :class="{ 'hwatu-back': !visible }">
      <img v-if="visible && src" :src="src" :alt="card?.label || '화투패'" draggable="false" />
      <span v-else class="back-motif" aria-label="화투 뒷면"></span>
      <b v-if="visible && own && card?.month" class="month-pop">{{ card.month }}</b>
    </div>
    <template v-if="peek && own">
      <div class="peek-cover hwatu-back" aria-hidden="true"></div>
      <img class="peek-hand" src="/images/seotda/peek-hand.png" alt="" draggable="false" />
    </template>
  </div>
</template>

<style scoped>
.seotda-card{position:relative;flex:0 0 auto;width:clamp(40px,4.4vw,78px);aspect-ratio: .66;filter:drop-shadow(0 4px 4px #130b08b0);transition:opacity .18s;isolation:isolate;font-family:'Noto Sans KR',sans-serif}
.card-face,.peek-cover{position:absolute;inset:0;border-radius:5px;overflow:hidden;border:1px solid #be9b69;box-shadow:inset 0 0 2px #fff8,0 2px 0 #521b18;background:#fff7df}
.card-face img{width:100%;height:100%;object-fit:fill;display:block}
.await-deal{visibility:hidden}
.hwatu-back{background:repeating-linear-gradient(45deg,#a7231a 0 3px,#a3261c 3px 6px,#bb3528 6px 7px);border:3px solid #821d14;box-shadow:inset 0 0 0 2px #f2a48966,inset 0 0 12px #5605007a,0 2px 0 #47130e}
.back-motif{position:absolute;inset:5px;border:1px solid #eab18b3d;border-radius:2px;background:repeating-linear-gradient(-45deg,transparent 0 3px,#f9b69918 3px 4px)}
.month-pop{position:absolute;bottom:4px;right:4px;color:#ffdd73;font:900 clamp(19px,2vw,34px)/1 'Noto Sans KR',Georgia,serif;text-shadow:1px 2px 0 #573016,-1px 1px 0 #64381c,0 0 4px #7a462e;opacity:.94}
.peek-card .peek-cover{z-index:2;animation:seotda-reveal .65s .1s both;transform-origin:bottom}
.peek-hand{position:absolute;width:190%;max-width:none;bottom:-72%;left:-36%;z-index:3;pointer-events:none;animation:seotda-thumb .88s .1s both;filter:drop-shadow(0 3px 4px #2d130d77)}
@keyframes seotda-reveal{0%{opacity:1;clip-path:inset(0 0 0 0)}85%{opacity:1;clip-path:inset(100% 0 0 0)}100%{opacity:0;clip-path:inset(100% 0 0 0)}}
@keyframes seotda-thumb{0%{opacity:1;transform:translateY(-10%)}65%{opacity:1;transform:translateY(46%)}100%{opacity:0;transform:translateY(82%)}}
.closeup-card.peek-card .peek-cover{animation:seotda-reveal 1.3s .3s both}
.closeup-card .peek-hand{animation:seotda-thumb 1.85s .3s both}
@media(prefers-reduced-motion:reduce){.peek-cover,.peek-hand{animation-duration:.01s!important}}
</style>
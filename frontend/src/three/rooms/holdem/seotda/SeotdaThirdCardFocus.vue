<script setup>
import SeotdaCard from './SeotdaCard.vue';
defineProps({card:Object,src:String});
</script>
<template>
  <Transition name="peek-focus">
    <div v-if="card" class="seotda-peek-focus" role="status" aria-label="세 번째 패 확인">
      <div class="peek-focus-content">
        <div class="peek-title">세 번째 패</div>
        <SeotdaCard :card="card" :src="src" :index="2" :visible="!card.hidden" own peek closeup />
      </div>
    </div>
  </Transition>
</template>
<style scoped>
.seotda-peek-focus{position:absolute;inset:0;z-index:90;display:grid;place-items:center;background:radial-gradient(ellipse at center,#0d090532,#0b0705cb 70%);overflow:hidden;pointer-events:auto}
.peek-focus-content{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding-bottom:12vh}
.peek-title{color:#ffdeb1;letter-spacing:5px;padding:7px 20px;border-bottom:1px solid #bd945c;font:700 21px Georgia,'Batang',serif;text-shadow:0 2px 4px #000;z-index:5}
.peek-focus-content :deep(.seotda-card){width:clamp(105px,17vh,180px);filter:drop-shadow(0 10px 16px #000c)}
.peek-focus-content :deep(.month-pop){font-size:37px}
.peek-focus-enter-active,.peek-focus-leave-active{transition:opacity .3s ease}
.peek-focus-enter-from,.peek-focus-leave-to{opacity:0}
.peek-focus-enter-active .peek-focus-content{animation:focus-in .45s ease both}
@keyframes focus-in{from{transform:translateY(55px) scale(.65)}to{transform:translateY(0) scale(1)}}
</style>

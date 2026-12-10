<template>
 <aside class="round-result result-overlay" :class="winner.toLowerCase()" :style="timing" aria-live="polite">
   <small>함께 보는 테이블 결과 · ROUND {{state.roundNo}}</small>
   <h2>{{winner==='TIE'?'무승부':winner+' 승리'}}</h2>
   <div class="result-hands"><section v-for="side in ['player','banker']" :key="side" :class="{winning:winner===side.toUpperCase()}">
     <header>{{side.toUpperCase()}} <b>{{result[side+'Score']}}점</b></header>
     <div class="result-cards"><span v-for="(code,i) in result[side+'Cards']" :key="i" class="result-card" :class="{red:card(code).red}" :style="{'--i':i}"><b>{{card(code).rank}}</b><em>{{card(code).suit}}</em></span></div>
   </section></div>
   <p>{{personal?.headline || '같은 카드, 같은 결과를 모든 참여자에게 공개합니다.'}}</p><footer>결과 확인 후 다음 판을 준비합니다</footer>
 </aside>
</template>
<script setup>
import {computed} from 'vue';import {parseCard} from '../../../games/common/cards.js';
const props=defineProps({state:{type:Object,required:true},personal:Object});
const result=computed(()=>props.state.result||{}),winner=computed(()=>result.value.winner||'TIE'),card=parseCard;
// Mount once per round. Late arrivals join the server's existing ten-second reveal.
const duration=Math.max(1000,(props.state.deadline||0)-(props.state.phaseStartedAt||0))||10000;
const offset=Math.min(duration,Math.max(0,props.state.serverTime-props.state.phaseStartedAt));
const timing={animationDuration:duration+'ms',animationDelay:-offset+'ms'};
</script>
<style scoped>
.round-result{position:fixed;z-index:48;left:50%;top:46%;width:min(620px,82vw);box-sizing:border-box;padding:25px 32px;text-align:center;color:#f1e9d1;border:1px solid #e2cf91;border-radius:22px;background:radial-gradient(ellipse at top,#255c4df5,#0b231ef5);box-shadow:0 0 0 100vmax #03130e77,0 24px 90px #0009;pointer-events:none;animation:round-reveal linear both;transform:translate(-50%,-50%)}small{font-size:11px;letter-spacing:2px;color:#c1daca}h2{font:700 29px Georgia,serif;margin:10px 0 20px;color:#f0d496}.result-hands{display:grid;grid-template-columns:1fr 1fr;gap:20px}section{padding:14px 8px;border:1px solid #bbcdbd33;border-radius:13px}.winning{border-color:#e6d08f;background:#c8cba00e}header{display:flex;justify-content:center;gap:12px;font-size:12px;color:#c7dacc}header b{color:#fff}.result-cards{display:flex;justify-content:center;padding:16px 0 5px;gap:8px}.result-card{display:flex;flex-direction:column;align-items:flex-start;width:56px;height:85px;box-sizing:border-box;padding:8px;background:#fffaec;color:#18362d;border:1px solid #ddd0b4;border-radius:5px;box-shadow:0 3px 8px #0004;transform:rotate(calc((var(--i) - .5)*3deg));font:700 20px Georgia}.result-card em{font-size:33px;align-self:center;font-style:normal}.result-card.red{color:#bf3345}p{font-size:13px;margin:18px 0 6px}footer{font-size:11px;color:#acc4b5}.banker h2{color:#a9d5ff}.player h2{color:#ffb6bc}@keyframes round-reveal{0%{opacity:0;transform:translate(-50%,-45%) scale(.95)}8%,86%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-53%) scale(1.015)}}@media(max-width:650px){.round-result{padding:18px}.result-hands{gap:8px}.result-card{width:40px;height:67px;font-size:16px;padding:6px}.result-card em{font-size:25px}.result-cards{gap:4px}}
</style>

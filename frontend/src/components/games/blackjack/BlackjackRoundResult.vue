<template>
<aside class="game-result-panel" role="status">

  <div class="game-result-title" :class="{ 'has-verdict': verdict }"
    :style="{ '--verdict-delay': delay }" aria-hidden="true">
    <span v-for="(letter, index) in 'RESULT'" :key="index"
      :style="{ '--angle': (index - 2.5) * 8 + 'deg', '--rise': Math.abs(index - 2.5) ** 2 * 3.4 + 'px' }">{{ letter }}</span>
  </div>
  <div v-if="verdict" class="game-verdict" :class="verdict"
    :style="{ '--verdict-delay': delay }" aria-hidden="true">
    <span>{{ verdict === 'success' ? 'Success' : verdict === 'fail' ? 'FAIL' : verdict === 'push' ? 'PUSH' : 'EVEN' }}</span>
    <template v-if="verdict === 'fail'">
      <i v-for="drop in 5" :key="drop" class="tear-drop"
        :style="{ '--drop': drop, '--drift': (drop - 3) * 8 + 'px' }"></i>
    </template>
  </div>

<div class="game-result-content">
<div class="result-hands"><section><header>딜러 <b>{{state.dealerScore ?? '—'}}점</b></header><div class="result-cards"><span v-for="(code,i) in state.dealerCards || []" :key="i" class="result-card" :class="{red:code && card(code).red}" :style="{'--i':i}">{{code ? card(code).rank + card(code).suit : '◆'}}</span></div></section>
<section><header>내 카드</header><div v-for="(hand,j) in state.myHands || []" :key="hand.id"><small>{{hand.split ? (j+1)+'번 패 · ' : ''}}{{hand.score ?? '—'}}점</small><div class="result-cards"><span v-for="(code,i) in hand.cards" :key="i" class="result-card" :class="{red:code && card(code).red}" :style="{'--i':i}">{{code ? card(code).rank + card(code).suit : '◆'}}</span></div></div></section></div></div>

  <section v-if="settlement" class="game-settlement" :class="verdict"
    :style="{ '--receipt-delay': delay }" aria-label="내 베팅 정산">
    <div class="receipt-heading">
      <div><small>내 베팅 결과</small><h2>{{ resultLabel }}</h2></div>
      <div class="receipt-net"><small>순손익</small><strong>{{ signed(settlement.net) }}칩</strong></div>
    </div>

    <dl class="wallet-receipt">
      <div><dt>베팅 차감</dt><dd class="debit">−{{ format(settlement.stake) }}</dd></div>
      <div><dt>돌려받은 칩</dt><dd :class="{credit: settlement.payout > 0}">{{ settlement.payout > 0 ? '+' : '' }}{{ format(settlement.payout) }}</dd></div>
      <div><dt>정산 후 잔액</dt><dd>{{ settlement.balance === null ? '확인 중' : format(settlement.balance) }}</dd></div>
    </dl>
  </section>

<p v-if="!settlement" class="result-message">{{ state.result?.cancelled ? "베팅 없이 종료" : state.myHands?.length ? "정산 확인 중" : "관전 결과" }}</p>
</aside>
</template>
<script setup>
import { computed } from "vue";

import {parseCard as card} from '../../../games/common/cards.js';
const props=defineProps({state:{type:Object,required:true}});
const settlement=computed(()=>{
 const hands=props.state.myHands || [];
 if(!hands.length || hands.some(h=>h.wager == null || h.payout == null)) return null;
 const stake=hands.reduce((sum,h)=>sum+Number(h.wager),0), payout=hands.reduce((sum,h)=>sum+Number(h.payout),0);
 if(!Number.isSafeInteger(stake) || stake<=0 || !Number.isSafeInteger(payout) || payout<0) return null;
 return {stake,payout,net:payout-stake,refunded:hands.every(h=>Number(h.wager)===Number(h.payout)),balance:props.state.chipBalance ?? null};
});

const format = v => Number(v).toLocaleString('ko-KR');
const signed = v => (v > 0 ? '+' : '') + format(v);
const verdict = computed(() => !settlement.value ? '' : settlement.value.net > 0 ? 'success' : settlement.value.net < 0 ? 'fail' : settlement.value.refunded ? 'push' : 'even');
const resultLabel = computed(() => ({success:'적중',fail:'미적중',push:'베팅 반환',even:'순손익 없음'})[verdict.value] || '');
const delay = '950ms';
</script>
<style scoped>

.game-result-title { position:absolute; display:flex; justify-content:center; left:50%; top:-.96em; translate:-50% 0; color:#f4cb74; font:italic 700 clamp(2.1rem,6vw,4.1rem)/1 "Segoe Script","Brush Script MT",cursive; text-shadow:0 2px #856134,0 5px 12px #000,0 0 15px #e7aa4a75; }
.game-result-title span { display:block; transform:translateY(var(--rise)) rotate(var(--angle)); }
.game-result-title.has-verdict { animation:title-out .18s both; animation-delay:var(--verdict-delay); }
.game-verdict { position:absolute; left:50%; top:-1.5rem; translate:-50% 0; z-index:2; isolation:isolate; pointer-events:none; white-space:nowrap; opacity:0; }
.game-verdict.success { color:#ffdf69; font:700 clamp(2.2rem,6vw,4rem)/1 "Segoe Script","Brush Script MT",cursive; text-shadow:0 0 6px #f9c533,0 0 22px #e3a82b,0 4px #63451b; animation:success-light 1.25s ease-out both; animation-delay:var(--verdict-delay); }
.game-verdict.fail,.game-verdict.push,.game-verdict.even { font:900 clamp(2.2rem,6vw,3.8rem)/1 Arial,sans-serif; letter-spacing:.06em; animation:fail-fall .66s cubic-bezier(.18,.72,.26,1.05) both; animation-delay:var(--verdict-delay); }
.game-verdict.fail { color:#89caff; text-shadow:0 3px #234f85,0 0 20px #4c9cffad; }
.game-verdict.push,.game-verdict.even { color:#f7e1b6; text-shadow:0 3px #73582d,0 0 15px #e6c38470; }
.tear-drop { position:absolute; left:calc(var(--drop)*16%); top:72%; width:.32rem; height:.65rem; border-radius:55% 55% 65% 65%; background:linear-gradient(#aacfff,#397dc9); box-shadow:0 0 8px #77b9ff99; opacity:0; animation:tear-fall 1s ease-in 2 both; animation-delay:calc(var(--verdict-delay) + var(--drop)*100ms); }
@keyframes title-out { to { opacity:0; } }
@keyframes success-light { 0% { opacity:0;transform:scale(.8); } 35% { opacity:1;transform:scale(1.1);filter:brightness(1.45); } 100% { opacity:1;transform:scale(1);filter:brightness(1); } }
@keyframes fail-fall { 0% { opacity:0;transform:translateY(-36px) scale(.91); } 60% { opacity:1; } 100% { opacity:1;transform:none; } }
@keyframes tear-fall { 0% { opacity:0;transform:translate(0,-4px) scale(.7); } 26% { opacity:.95; } 100% { opacity:0;transform:translate(var(--drift),42px) scale(.72); } }
@media (prefers-reduced-motion:reduce) { .game-result-title.has-verdict { animation:none;opacity:0; } .game-verdict { animation:none!important;opacity:1; } .tear-drop { display:none; } }

.game-settlement { width:100%;box-sizing:border-box;animation:receipt-reveal .5s both;animation-delay:var(--receipt-delay);text-align:left; }
.receipt-heading { display:flex;justify-content:space-between;align-items:center;gap:12px; }
.receipt-heading h2 { margin:3px 0;font:750 clamp(1.2rem,3vw,1.8rem)/1.3 system-ui,sans-serif;color:#f5dfad; }
.receipt-heading small,.receipt-detail { color:#dbd6c4;font-size:.8rem; }
.receipt-net { text-align:right;display:grid;gap:3px; }
.receipt-net strong { font-size:clamp(1rem,2.8vw,1.55rem);font-variant-numeric:tabular-nums;color:#f1e5c9;white-space:nowrap; }
.success .receipt-net strong,.credit { color:#ff737d!important; }
.fail .receipt-net strong,.debit { color:#a8d5fe!important; }
.receipt-detail { display:flex;gap:6px 18px;flex-wrap:wrap;padding-block:6px; }
.receipt-detail :deep(strong) { margin-inline-start:4px;color:#fff2ce; }
.wallet-receipt { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0 0; }
.wallet-receipt div { display:grid;justify-items:center;min-width:0;padding:8px 4px;border:1px solid #bda57245;border-radius:7px;background:#10271e; }
.wallet-receipt div:last-child { border-color:#caac70; }
.wallet-receipt dt { color:#d9cba8;font-size:clamp(.65rem,2vw,.75rem); }
.wallet-receipt dd { margin:4px 0 0;color:#fff3d3;font-weight:750;font-size:clamp(.74rem,2.5vw,1.14rem);font-variant-numeric:tabular-nums;overflow-wrap:anywhere; }
@keyframes receipt-reveal { from { opacity:0;transform:translateY(8px); } to { opacity:1;transform:none; } }
@media (prefers-reduced-motion:reduce) { .game-settlement { animation:none; } }

.game-result-panel { position:fixed;left:50%;top:50%;z-index:48;translate:-50% -50%;width:min(590px,calc(100vw - 28px));max-height:calc(100dvh - 120px);box-sizing:border-box;display:grid;gap:14px;padding:clamp(16px,3vw,28px);border:1px solid #cfa968a3;border-radius:18px;background:radial-gradient(ellipse at 50% 0%,#253c35,#101918f5 76%);box-shadow:0 18px 65px #000b,inset 0 0 0 4px #071e1766;pointer-events:none;color:#fff2d2;animation:panel-in .45s ease-out both; }
.game-result-content { display:grid;gap:8px;justify-items:center;text-align:center;overflow:auto; }
.result-message { text-align:center;margin:0;font-size:.86rem;color:#d1dbd3; }
@keyframes panel-in { from { opacity:0;transform:translateY(12px) scale(.96); } to { opacity:1;transform:none; } }
@media (max-height:620px) { .game-result-panel { top:54%;gap:8px;padding:12px 16px; } }
@media (prefers-reduced-motion:reduce) { .game-result-panel { animation:none; } }


.result-hands { width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px; }
.result-hands section { padding:10px 6px;border:1px solid #bba57255;border-radius:10px;background:#10271e;min-width:0; }
.result-hands section.winning {border-color:#e7c67c;background:#294a36;}
.result-hands header { display:flex;justify-content:center;gap:9px;color:#f5e6c8;font-size:.86rem; }
.result-cards { display:flex;justify-content:center;flex-wrap:wrap;gap:5px;padding:8px 0 0; }
.result-card { width:clamp(28px,5.5vw,48px);height:clamp(40px,8vw,68px);display:grid;place-content:center;background:#fff8e8;color:#14252b;border:1px solid #e4c99b;border-radius:5px;font:bold clamp(15px,3vw,23px) Georgia;box-shadow:0 3px 10px #0006;animation:card-land .5s both;animation-delay:calc(var(--i,0)*125ms); }
.result-card.red {color:#ad2944;} .result-card em {font-style:normal;}
@keyframes card-land {from {opacity:0;transform:translateY(10px) scale(1.16);} to {opacity:1;transform:none;}}
@media(prefers-reduced-motion:reduce){.result-card{animation:none;}}

</style>

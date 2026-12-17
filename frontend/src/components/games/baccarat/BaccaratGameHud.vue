<template>
  <section class="baccarat-hud">
    <div class="history"><BaccaratRoadmap live :state="state" :table-state="tableState"/></div>
    <div class="bet-panel">
      <div class="bet-title"><span>{{ tableState?.myBet ? '확정 베팅' : '담은 칩 · 미확정' }} <b>{{ betAmount.toLocaleString() }}</b></span><span>{{ tableState?.phase==='BETTING' ? (tableState.myBet ? '베팅 완료 · 대기' : Math.max(0,Math.ceil((tableState.deadline-tableState.serverTime)/1000))+'초 · '+tableState.confirmedCount+'/'+tableState.eligibleCount+'명 완료') : '딜러 진행 중' }}</span></div>
      <small class="balance-line">
        보유 칩
        <span class="balance-number">
          {{ Number(balance).toLocaleString() }}
          <span
            v-for="change in balanceChanges"
            :key="change.id"
            class="balance-delta"
            :class="change.amount > 0 ? 'gain' : 'loss'"
            aria-hidden="true"
            @animationend="removeBalanceChange(change.id)"
          >{{ change.amount > 0 ? '+' : '-' }}{{ Math.abs(change.amount).toLocaleString() }}</span>
        </span>
      </small>
      <p v-if="betNotice" role="status" style="margin:0;color:#ffafa5">{{ betNotice }}</p>
      <div class="choices"><button v-for="opt in ['PLAYER','TIE','BANKER']" :key="opt" :disabled="playing" :class="[opt.toLowerCase(),{active:selectedOption===opt}]" @click="placeChip({option:opt})">{{opt}}<small>{{opt==='TIE'?'9.0×':opt==='BANKER'?'1.95×':'2.0×'}}</small></button></div>
      <div class="chips"><button v-for="chip in CHIP_DENOMS" :key="chip.value" :disabled="playing" :class="['shared-chip', 'chip-' + chip.value, {selected:activeChip===chip.value}]" @click="setChip(chip.value)">${{chip.value.toLocaleString()}}</button><button class="play" :disabled="!canPlay" @click="submitPlay">{{playing?'진행 중…':'베팅 확정 · 칩 차감'}}</button></div>
    </div>
    <div class="exit-panel"><button @click="toggleMute">{{isMuted?'사운드 켜기':'음소거'}}</button><button @click="$emit('stand-up')">방으로 돌아가기</button></div>
  </section>
  <BaccaratRoundResult v-if="tableState?.phase==='RESULT' && tableState.result" :key="tableState.roundId" :state="tableState" :personal="lastResult"/>
</template>
<script setup>
import '../common/chipVisual.css';
import { ref, watch } from 'vue';
import { useBaccaratBetting } from '../../../composables/games/baccarat/useBaccaratBetting.js';
import BaccaratRoundResult from './BaccaratRoundResult.vue';
import BaccaratRoadmap from './BaccaratRoadmap.vue';
const props=defineProps({gameCode:{type:String,default:'BACCARAT'},playing:Boolean,tableState:Object,lastResult:Object,recentRounds:{type:Array,default:()=>[]},room:Object});
const emit=defineEmits(['play','stand-up','change']);
const state=useBaccaratBetting(props,emit);
const {activeChip,betAmount,selectedOption,betNotice,balance,CHIP_DENOMS,setChip,placeChip,submitPlay,toggleMute,isMuted,canPlay}=state;
const balanceChanges = ref([]);
let nextChangeId = 0;
watch(balance, (current, previous) => {
  const amount = Number(current) - Number(previous);
  if (Number.isFinite(amount) && amount !== 0) {
    balanceChanges.value.push({ id: ++nextChangeId, amount });
  }
});
function removeBalanceChange(id) {
  balanceChanges.value = balanceChanges.value.filter((change) => change.id !== id);
}
defineExpose({placeChip,setChip,confirmWithGesture:()=>{if(!props.tableState?.myBet)submitPlay();}});
</script>
<style scoped>
.balance-line { justify-self: start; }
.balance-number { position: relative; display: inline-block; font-variant-numeric: tabular-nums; }
.balance-delta {
  position: absolute;
  bottom: 100%;
  right: 0;
  z-index: 2;
  white-space: nowrap;
  pointer-events: none;
  font-size: 1rem;
  font-weight: 800;
  text-shadow: 0 1px 4px #000;
  animation: balance-rise 2.2s ease-out forwards;
}
.balance-delta.gain { color: #ff626b; }
.balance-delta.loss { color: #78b5ff; }
@keyframes balance-rise {
  0% { opacity: 1; transform: translateY(0); }
  35% { opacity: 1; }
  100% { opacity: 0; transform: translateY(-36px); }
}
@media (prefers-reduced-motion: reduce) {
  .balance-delta { animation-name: balance-fade; }
}
@keyframes balance-fade {
  0%, 55% { opacity: 1; }
  100% { opacity: 0; }
}
.baccarat-result{position:fixed;top:80px;left:50%;transform:translateX(-50%);z-index:39;display:grid;gap:5px;text-align:center;padding:12px 22px;border:1px solid #bfa36a88;border-radius:10px;background:#14231de8;color:#ead7a8;pointer-events:none;max-width:55vw;box-shadow:0 8px 22px #0005}.baccarat-result strong{font-size:14px}.baccarat-result span{font-size:12px;color:#c3cec2}
.baccarat-hud{position:fixed;bottom:0;left:0;right:0;z-index:40;display:flex;gap:24px;align-items:center;justify-content:center;padding:16px 24px;background:linear-gradient(#101a15ed,#0b110efc);border-top:1px solid #bda57155;color:#e3d5b4;box-shadow:0 -12px 32px #0005;}
.history{min-width:0;max-width:100%}.bet-panel{width:min(520px,45vw);display:grid;gap:9px}.bet-title{display:flex;justify-content:space-between;font-size:11px;color:#b8c3b6}.bet-title b{font-size:16px;color:#edddad;margin-left:8px}.choices{display:grid;grid-template-columns:1fr .7fr 1fr;gap:9px}.choices button{padding:10px;display:flex;justify-content:space-between;align-items:center;letter-spacing:2px;font-weight:700}.choices small{font-size:10px;letter-spacing:0;opacity:.7}.choices .player{color:#df9c99}.choices .banker{color:#a4c3ed}.choices .tie{color:#b4d3ad}button{border:1px solid #b6a37555;background:#1e2a23;color:#e1d4b4;border-radius:8px;padding:9px 12px;cursor:pointer}button:disabled{opacity:.45;cursor:default}.choices .active{border-color:#dbc58c;background:#354032;box-shadow:inset 0 0 0 1px #dbc58c44}.chips{display:flex;gap:7px}.chips button{font-size:11px;padding:7px 12px}.chips .selected{background:#5b5135;border-color:#cbb57d}.chips .play{margin-left:auto;background:#bd9f62;color:#16231a;font-weight:bold}.exit-panel{display:grid;gap:9px;font-size:11px}
@media(max-width:800px){.baccarat-hud{gap:12px;padding:12px;flex-wrap:wrap}.history{flex-basis:100%;display:grid;justify-content:center}.bet-panel{width:min(520px,70vw)}.choices button{font-size:11px}.choices small{display:none}.chips button{padding:7px}}
</style>

<script setup>
import PokerBetBadge from '../social/PokerBetBadge.vue';
import PokerSeatReaction from '../social/PokerSeatReaction.vue';
import PokerVoiceBadge from '../voice/PokerVoiceBadge.vue';
import SevenCardHand from './SevenCardHand.vue';
defineProps({seat:Object, active:Number,first:Number,showdown:Boolean,pending:Object,popups:Array,disabled:Boolean});
defineEmits(['sit']);
</script>
<template>
  <article class="seven-seat" :data-seven-seat="seat.seatIndex" :class="{vacant:seat.isEmpty,turn:seat.seatIndex===active,folded:seat.folded}">
    <div class="seat-head"><span class="seat-emblem" style="position:relative"><span aria-hidden="true">{{seat.avatar}}</span><PokerVoiceBadge :seat="seat" /><PokerSeatReaction :seat="seat" /></span><div><strong>{{seat.name}}</strong><small>{{seat.isEmpty?'AVAILABLE':seat.stack.toLocaleString()+' CHIPS'}}</small></div><span v-if="seat.seatIndex===first" class="seat-badge">선</span></div>
    <button v-if="seat.isEmpty" class="seat-sit" :disabled="disabled" @click="$emit('sit',seat)">+ 빈 좌석 착석</button>
    <SevenCardHand v-else :cards="seat.cards" :seat-index="seat.seatIndex" :showdown="showdown" :pending="pending" />
    <div class="seat-foot"><span>{{seat.disconnected?'재접속 대기':seat.queuedForNextHand?'다음 핸드 대기':seat.folded?'FOLD':seat.lastAction}}</span><PokerBetBadge v-if="seat.potContribution" theme="seven" :amount="Number(seat.potContribution)" /><button v-if="seat.isBot" :disabled="disabled" @click="$emit('sit',seat)">착석</button></div>
    <div v-for="pop in popups" :key="pop.id" class="seven-pop" :class="pop.kind.toLowerCase()">{{pop.kind}}<small v-if="pop.amount">+{{pop.amount.toLocaleString()}}</small></div>
  </article>
</template>
<style scoped>
.seven-seat{position:relative;min-height:0;display:flex;flex-direction:column;justify-content:space-between;padding:12px 15px;background:linear-gradient(145deg,#203c5c,#121f33);border:1px solid #bca16c60;border-radius:12px;box-shadow:0 6px 16px #0005;--card-width:clamp(40px,5.4vw,80px);font-family:'Noto Sans KR',sans-serif;font-variant-numeric:tabular-nums}
.seven-seat.turn{border-color:#f0d08b;box-shadow:0 0 16px #e5c27349}.folded{opacity:.62}.vacant{background:#111c2ba0;border-style:dashed}
.seat-head{display:flex;align-items:center;gap:9px;min-width:0}.seat-head strong{font-size:clamp(16px,1.3vw,20px);font-weight:700;color:#f4e6cc}.seat-head small{display:block;color:#b6c4b9;font-size:clamp(13px,1.05vw,15px);margin-top:3px}.seat-emblem{display:grid;place-items:center;width:38px;height:38px;font-size:18px;background:#b49b5b24;color:#f4d38b;border:1px solid #ad9658;border-radius:50%;flex:none}.seat-badge{margin-left:auto;font-size:13px;font-weight:700;color:#e6c783}
.seat-foot{display:flex;align-items:center;gap:8px;justify-content:space-between;font-size:14px;color:#a7b9ad}.seat-foot b{color:#e8c77f;font-size:14px}.seat-sit{align-self:center;padding:10px 18px;font-family:'Noto Sans KR',sans-serif;font-size:14px;font-weight:700;color:#e6ca8e;border-color:#a98d58;background:#203b56}.seat-foot button{font-family:'Noto Sans KR',sans-serif;font-size:13px;font-weight:700;padding:5px 10px}
</style>
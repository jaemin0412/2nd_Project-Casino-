<script setup>
import PokerBetBadge from '../social/PokerBetBadge.vue';
import PokerSeatReaction from '../social/PokerSeatReaction.vue';
import PokerVoiceBadge from '../voice/PokerVoiceBadge.vue';
import SeotdaCard from './SeotdaCard.vue';
defineProps({
  seat: { type: Object, required: true },
  phase: String,
  active: Boolean,
  first: Boolean,
  pendingCards: Object,
  extraThird: Boolean,
  resolveImage: Function,
  selectable: Boolean,
});
const emit = defineEmits(['sit']);
</script>

<template>
  <article class="seotda-seat" :class="{ 'seat-empty':seat.isEmpty, 'seat-active':active, 'seat-folded':seat.folded && !seat.isEmpty, 'seat-selectable':selectable && (seat.isEmpty || seat.isBot) }" :data-seat-index="seat.seatIndex"
    @click="selectable && (seat.isEmpty || seat.isBot) && emit('sit',seat)">
    <div class="seat-header">
      <span class="seat-avatar" style="position:relative"><span aria-hidden="true">{{ seat.avatar }}</span><PokerVoiceBadge :seat="seat" /><PokerSeatReaction :seat="seat" /></span>
      <div class="seat-person">
        <strong>{{ seat.name }}</strong>
        <small>{{ seat.isEmpty ? '빈 자리' : seat.stack.toLocaleString() + ' 칩' }}</small>
      </div>
      <span v-if="first" class="seat-badge">선</span>
      <span v-if="active" class="turn-badge">차례</span>
    </div>
    <div v-if="seat.disconnected || seat.queuedForNextHand" class="seat-notice">{{ seat.disconnected ? '재접속 대기' : '다음 판 대기' }}</div>
    <div class="seat-cards">
      <SeotdaCard v-for="(card,index) in seat.cards" :key="index"
        :card="card" :index="index" :visible="Boolean(card && !card.hidden && phase === 'SHOWDOWN')"
        :src="resolveImage(card)" :pending="Boolean(pendingCards[seat.seatIndex+':'+index])" />
      <SeotdaCard v-if="extraThird && seat.cards.length < 3" :index="2" :pending="Boolean(pendingCards[seat.seatIndex+':2'])" />
      <button v-if="seat.isEmpty || seat.isBot" class="seat-sit" :disabled="!selectable" @click.stop="emit('sit',seat)">{{ seat.isEmpty ? '착석하기' : '이 자리 선택' }}</button>
      <span v-if="!seat.cards.length && !seat.isEmpty && !seat.isBot" class="seat-wait">패 배분 대기</span>
    </div>
    <div class="seat-foot">
      <span v-if="seat.folded && !seat.isEmpty" class="fold-mark">다이</span>
      <span v-else-if="phase === 'SHOWDOWN' && seat.handLabel">{{ seat.handLabel }}</span>
      <PokerBetBadge v-else-if="!seat.isEmpty" theme="seotda" :amount="Number(seat.potContribution || 0)" />
    </div>
  </article>
</template>

<style scoped>
.seotda-seat{position:relative;min-width:0;min-height:0;padding:clamp(10px,1.2vw,20px);display:flex;flex-direction:column;justify-content:space-between;gap:6px;border:1px solid #a67c485e;border-radius:12px;background:linear-gradient(140deg,#241d15ee,#151410e8);box-shadow:inset 0 1px 0 #b88d4233,0 10px 22px #1208026b;transition:opacity .4s,box-shadow .3s;overflow:visible;font-family:'Noto Sans KR',sans-serif;font-variant-numeric:tabular-nums}
.seat-header{display:flex;align-items:center;gap:9px;min-width:0}
.seat-avatar{flex:0 0 38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:20px;color:#f9d89a;background:radial-gradient(circle at 35% 30%,#83643d,#342519);border:1px solid #ac8350}
.seat-person{min-width:0;flex:1;display:grid;gap:3px}
.seat-person strong{font-size:clamp(16px,1.5vw,24px);font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f5e6cd}
.seat-person small{font-size:clamp(13px,1.15vw,16px);color:#d9c4a8;white-space:nowrap}
.seat-badge,.turn-badge{font-size:13px;font-weight:700;color:#f3cb82;border:1px solid #c6a261;border-radius:4px;padding:3px 7px;white-space:nowrap;background:#38281b}
.turn-badge{color:#29180b;background:#f5cb79}
.seat-active{border-color:#ffd18a;box-shadow:0 0 23px #f4b65375,inset 0 0 12px #ffb84d25}
.seat-folded{filter:grayscale(.72);opacity:.47}
.seat-empty{border-style:dashed;background:#241b13aa}.seat-selectable{cursor:pointer}.seat-selectable:hover{border-color:#e6c17e;box-shadow:0 0 15px #d5a35950}.seat-sit:disabled{opacity:.4;cursor:default}
.seat-cards{display:flex;align-items:center;justify-content:center;gap:clamp(5px,.8vw,12px);min-height:clamp(63px,8vw,108px);flex-wrap:nowrap;position:relative}
.seat-cards :deep(.seotda-card){width:clamp(36px,4.3vw,74px)}
.seat-foot{display:flex;justify-content:flex-end;color:#bfac8d;font-size:14px}
.fold-mark{color:#bca7a0;font-weight:bold}
.seat-notice{position:absolute;top:50px;right:12px;font-size:12px;font-weight:700;color:#dfc2a3;background:#271b12e0;padding:3px 6px;border-radius:4px}
.seat-sit{font:700 14px/1.2 'Noto Sans KR',sans-serif;color:#dec391;background:#4c3427a8;border:1px solid #ac8350;border-radius:6px;padding:7px 10px;cursor:pointer;white-space:nowrap}
.seat-sit:hover{background:#745135}
.seat-wait{color:#a6937e;font-size:14px}
@media(max-width:900px){.seotda-seat{padding:8px}.seat-avatar{flex-basis:28px;height:28px;font-size:16px}.seat-cards{flex-wrap:wrap}.seat-sit{font-size:12px;padding:5px 7px}}
</style>
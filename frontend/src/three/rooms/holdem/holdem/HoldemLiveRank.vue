<script setup>
defineProps({ evaluation: { type: Object, default: null } });
const names = ['ROYAL FLUSH','STRAIGHT FLUSH','FOUR OF A KIND','FULL HOUSE','FLUSH','STRAIGHT','THREE OF A KIND','TWO PAIR','ONE PAIR','HIGH CARD'];
</script>

<template>
  <Transition name="rank-change" mode="out-in">
    <div v-if="evaluation" :key="evaluation.rank" class="holdem-live-rank" :data-rank="evaluation.rank" role="status" aria-live="polite">
      <div class="rank-indicator">
        <span class="rank-symbol" aria-hidden="true">{{ evaluation.rank <= 3 ? '♛' : '♠' }}</span>
        <span class="rank-number">{{ evaluation.rank }}위</span>
      </div>
      <div class="rank-copy">
        <small>현재 내 족보 · {{ names[evaluation.rank - 1] }}</small>
        <strong>{{ evaluation.name }}</strong>
      </div>
      <i v-if="evaluation.rank <= 5" class="rank-shine" aria-hidden="true"></i>
      <div v-if="evaluation.rank <= 3" class="rank-stars" aria-hidden="true"><b>✦</b><b>✧</b><b>✦</b></div>
    </div>
  </Transition>
</template>

<style scoped>
.holdem-live-rank {
  --rank-color: #c4c8d1;
  --rank-bg: #1c2635;
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 10px 14px;
  border: 1px solid var(--rank-color);
  border-radius: 10px;
  background: linear-gradient(120deg, var(--rank-bg), #101825);
  color: var(--rank-color);
  overflow: hidden;
  box-shadow: 0 3px 10px #0004;
}
.rank-indicator { display: grid; place-items: center; flex: none; min-width: 38px; padding-right: 10px; border-right: 1px solid currentColor; }
.rank-symbol { font: 23px/1 Georgia, serif; }
.rank-number { font-size: 10px; font-weight: 800; }
.rank-copy { display: grid; gap: 2px; min-width: 0; }
.rank-copy small { font-size: 9px; line-height: 1.4; letter-spacing: .5px; }
.rank-copy strong { font-size: clamp(15px, 1.35vw, 20px); line-height: 1.2; color: #fff5dc; }
.holdem-live-rank[data-rank="9"] { --rank-color: #9ed4cd; --rank-bg: #1f4150; }
.holdem-live-rank[data-rank="8"] { --rank-color: #9ebcfb; --rank-bg: #223d66; }
.holdem-live-rank[data-rank="7"] { --rank-color: #b9b1ff; --rank-bg: #343260; }
.holdem-live-rank[data-rank="6"] { --rank-color: #b99af3; --rank-bg: #422c62; }
.holdem-live-rank[data-rank="5"] { --rank-color: #b2e1f2; --rank-bg: #19516a; box-shadow: 0 0 14px #62c5fc40; }
.holdem-live-rank[data-rank="4"] { --rank-color: #f1bd73; --rank-bg: #69432d; box-shadow: 0 0 15px #f0aa543d; }
.holdem-live-rank[data-rank="3"] { --rank-color: #efac8e; --rank-bg: #703538; box-shadow: 0 0 20px #f47a5159; }
.holdem-live-rank[data-rank="2"] { --rank-color: #d4c4ff; --rank-bg: #523d85; box-shadow: 0 0 22px #a18eff77; }
.holdem-live-rank[data-rank="1"] { --rank-color: #fbe09a; --rank-bg: #7a5422; border-width: 2px; box-shadow: 0 0 24px #f4ca6488, inset 0 0 16px #e8b94a44; }
.holdem-live-rank[data-rank="3"],.holdem-live-rank[data-rank="2"],.holdem-live-rank[data-rank="1"] {
  animation: rank-achieved .65s cubic-bezier(.2,.8,.25,1.2);
}
@keyframes rank-achieved {
  0% { transform: scale(.88); filter: brightness(.85); }
  45% { transform: scale(1.06); filter: brightness(1.45); }
  100% { transform: scale(1); filter: brightness(1); }
}
.rank-shine { position: absolute; inset: -50% -45%; background: linear-gradient(115deg, transparent 42%, #fff4bd50 49%, transparent 56%); transform: translateX(-80%); animation: rank-shine 1.8s .15s ease-out forwards; pointer-events: none; }
.rank-stars { position: absolute; inset: 0; pointer-events: none; }
.rank-stars b { position: absolute; color: var(--rank-color); font-size: 16px; animation: rank-star 1.5s ease-out forwards; }
.rank-stars b:nth-child(1) { right: 8%; top: 12%; }
.rank-stars b:nth-child(2) { right: 17%; bottom: 12%; animation-delay: .12s; }
.rank-stars b:nth-child(3) { right: 1%; bottom: 20%; animation-delay: .26s; }
.rank-change-enter-active, .rank-change-leave-active { transition: opacity .18s, transform .25s; }
.rank-change-enter-from { opacity: 0; transform: translateY(5px) scale(.96); }
.rank-change-leave-to { opacity: 0; transform: translateY(-3px); }
@keyframes rank-shine { to { transform: translateX(80%); } }
@keyframes rank-star { 0% { opacity: 0; transform: scale(.4); } 40% { opacity: 1; transform: scale(1.3); } 100% { opacity: 0; transform: translateY(-10px); } }
@media (prefers-reduced-motion: reduce) { .rank-stars, .rank-shine { display: none; } .holdem-live-rank { animation: none!important; } .rank-change-enter-active,.rank-change-leave-active { transition: none; } }
</style>

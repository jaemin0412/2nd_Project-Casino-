<script setup>
import { computed } from 'vue';

const props = defineProps({
  amount: { type: Number, default: 0 },
  label: { type: String, default: '베팅' },
  theme: { type: String, default: 'holdem' },
});
const amountText = computed(() => props.amount.toLocaleString('ko-KR'));
</script>

<template>
  <span class="poker-bet-badge" :class="[theme, { funded: amount > 0 }]">
    <span class="chip-mark" aria-hidden="true"></span>
    <span class="caption">{{ label }}</span>
    <span :key="amount" class="value"><strong>{{ amountText }}</strong><small>칩</small></span>
  </span>
</template>

<style scoped>
.poker-bet-badge {
  --edge:#708ba7; --ink:#d5e9f9; --surface:#1a293c; --chip:#8cc0e6;
  display:inline-flex; align-items:center; gap:6px; max-width:100%; box-sizing:border-box;
  padding:4px 8px; border:1px solid var(--edge); border-radius:999px;
  background:var(--surface); color:var(--ink); vertical-align:middle; font:650 11px/1.2 system-ui,sans-serif;
}
.poker-bet-badge.seotda {--edge:#987452;--ink:#f6dcad;--surface:#33271a;--chip:#d8a36c}
.poker-bet-badge.seven {--edge:#9e895e;--ink:#f6e1af;--surface:#262844;--chip:#ecd08e}
.chip-mark {
  box-sizing:border-box; width:13px; height:13px; flex:none; border-radius:50%;
  border:2px dashed var(--chip); outline:1px solid var(--chip); outline-offset:1px;
  background:var(--surface);
}
.caption {white-space:nowrap;opacity:.84}
.value {display:inline-flex;align-items:baseline;gap:3px;min-width:0;font-variant-numeric:tabular-nums}
.value strong {font-size:13px;overflow-wrap:anywhere}
.value small {font-size:10px;opacity:.8}
.poker-bet-badge:not(.funded) {opacity:.72}
.funded .value {animation:poker-bet-amount .38s ease-out}
@keyframes poker-bet-amount {
  0% {transform:translateY(3px);opacity:.65;}
  40% {color:#fff6d9;text-shadow:0 0 8px var(--chip);}
}
@media(prefers-reduced-motion:reduce) { .funded .value {animation:none} }
</style>

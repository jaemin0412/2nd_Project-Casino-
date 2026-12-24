<script setup>
import { computed } from 'vue';
const props = defineProps({ amount: { type: Number, default: 0 } });
const denominations = [
  { value: 5000, label: '5K', color: 'gold' },
  { value: 1000, label: '1K', color: 'ruby' },
  { value: 500, label: '500', color: 'violet' },
  { value: 100, label: '100', color: 'ivory' },
];
const stacks = computed(() => {
  let remaining = Math.max(0, props.amount);
  return denominations.flatMap(denomination => {
    const count = Math.floor(remaining / denomination.value);
    remaining %= denomination.value;
    return count ? [{ ...denomination, count }] : [];
  });
});
</script>
<template>
  <div class="holdem-pot-chips" :aria-label="amount.toLocaleString() + ' 칩'">
    <div v-for="stack in stacks" :key="stack.value" class="chip-stack" :class="stack.color">
      <span v-for="n in Math.min(5, stack.count)" :key="n" class="chip-layer" :style="{ '--level': n-1 }">
        <span>{{ stack.label }}</span>
      </span>
      <b v-if="stack.count > 5" class="stack-count">×{{ stack.count.toLocaleString() }}</b>
    </div>
    <div v-if="!stacks.length && amount > 0" class="chip-stack ivory"><span class="chip-layer" style="--level:0">{{ amount }}</span></div>
    <span v-if="!amount" class="empty-pot">베팅 대기 중</span>
  </div>
</template>
<style scoped>
.holdem-pot-chips { display:flex; align-items:center; justify-content:center; gap:13px; height:65px; min-width:100px; }
.chip-stack { --chip-color:#c7a35f; --chip-dark:#80602a; position:relative; display:grid; place-items:center; width:45px; height:48px; }
.chip-stack.ruby { --chip-color:#c74b46; --chip-dark:#7f2026; }
.chip-stack.violet { --chip-color:#7658b8; --chip-dark:#422a7d; }
.chip-stack.ivory { --chip-color:#ded9c9; --chip-dark:#8b8577; color:#2b303d; }
.chip-layer { position:absolute; display:grid; place-items:center; width:40px; height:40px; border:3px dashed #f2e3c4; border-radius:50%; background:radial-gradient(circle at 35% 30%,var(--chip-color),var(--chip-dark)); box-shadow:0 3px 0 var(--chip-dark),0 5px 4px #0006,inset 0 0 0 2px var(--chip-color); transform:translate(calc(var(--level) * 1.4px),calc(var(--level) * -2.8px)); color:#fff5df; font:700 11px Georgia,serif; }
.chip-layer::after { content:'';position:absolute;inset:5px;border:1px solid currentColor;border-radius:50%;opacity:.7; }
.chip-stack.ivory .chip-layer { color:#30343b; }
.stack-count { position:absolute;left:50%;bottom:-5px;transform:translateX(-50%);font:700 9px 'Malgun Gothic',sans-serif;background:#111a29;color:#f6d797;border:1px solid #b99a5f;border-radius:8px;padding:1px 5px;white-space:nowrap;z-index:2; }
.empty-pot { color:#9eadc0; font-size:11px; letter-spacing:1px; }
</style>

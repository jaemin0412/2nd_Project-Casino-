<script setup>
import SevenCardHand from './SevenCardHand.vue';
import {guide} from './sevenCardVisuals.js';
defineEmits(['close']);
</script>
<template>
  <div class="guide-backdrop" @click.self="$emit('close')"><section class="guide-modal">
    <div class="guide-head"><div><small>CASH-NO · POKER</small><h2>세븐 포커 족보</h2></div><button @click="$emit('close')">닫기 ✕</button></div>
    <div class="guide-grid"><div v-for="(item,i) in guide" :key="item.name" class="guide-item"><div><b>{{i+1}}</b> {{item.name}}</div><SevenCardHand :cards="item.cards" own /></div></div>
  </section></div>
</template>
<style scoped>
.guide-backdrop{position:absolute;inset:0;background:#07101dbf;display:grid;place-items:center;z-index:20;padding:16px}.guide-modal{width:min(880px,96vw);max-height:92vh;overflow:auto;background:#172a45;border:1px solid #c2a46a;border-radius:14px;padding:24px;box-shadow:0 20px 75px #0009}.guide-head{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #c7a76155;padding-bottom:12px;margin-bottom:16px}.guide-head h2{margin:4px 0;color:#f1d69a}.guide-head small{color:#bca16c;letter-spacing:2px}.guide-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.guide-item{background:#10213a;border:1px solid #9e875644;border-radius:8px;padding:9px 12px;color:#e5d4b0;font-size:13px;--card-width:45px}.guide-item b{color:#eace8e;margin-right:10px}
</style>

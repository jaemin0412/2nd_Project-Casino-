<script setup>
defineProps({enabled:Boolean,canRaise:Boolean,call:Number,raise2:Number,raise3:Number,stack:Number});
defineEmits(['action']);
</script>
<template>
  <section class="action-panel"><div class="action-heading">BETTING <small>F · C · R</small></div><div class="action-grid">
    <button class="fold" :disabled="!enabled" @click="$emit('action','FOLD')">FOLD<small>폴드</small></button>
    <button :disabled="!enabled||call>0" @click="$emit('action','CHECK')">CHECK<small>체크</small></button>
    <button :disabled="!enabled||call<=0" @click="$emit('action','CALL')">CALL<small>{{Math.min(call,stack).toLocaleString()}} 칩</small></button>
    <button class="raise" :disabled="!canRaise" @click="$emit('action','RAISE',2)">RAISE 2×<small>{{raise2.toLocaleString()}} 칩</small></button>
    <button class="raise" :disabled="!canRaise" @click="$emit('action','RAISE',3)">RAISE 3×<small>{{raise3.toLocaleString()}} 칩</small></button>
    <button class="allin" :disabled="!enabled||stack<=0" @click="$emit('action','RAISE','ALLIN')">ALL-IN<small>{{stack.toLocaleString()}} 칩</small></button>
  </div></section>
</template>
<style scoped>
.action-panel{min-width:0}.action-heading{font-size:12px;color:#dfc48c;letter-spacing:1px;display:flex;justify-content:space-between;margin-bottom:8px}.action-heading small{color:#a9b2a8}.action-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.action-grid button{min-width:0;padding:9px 3px;font-weight:800;font-size:12px;background:#25466c;border:1px solid #887b53;border-radius:6px;color:#f0e3c7}.action-grid button small{display:block;font-size:10px;font-weight:500;margin-top:3px;overflow:hidden;text-overflow:ellipsis}.action-grid .fold{background:#52312f}.action-grid .raise{background:#62502a}.action-grid .allin{background:linear-gradient(#cf7e38,#93362b);border-color:#e9a75d}.action-grid button:disabled{opacity:.38}
</style>

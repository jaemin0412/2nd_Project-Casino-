<script setup>
defineProps({enabled:Boolean,canRaise:Boolean,call:Number,raise2:Number,raise3:Number,stack:Number});
defineEmits(['action']);
</script>
<template>
  <section class="action-panel"><div class="action-heading">BETTING <small>F · C · R</small></div><div class="action-grid">
    <button class="fold" :disabled="!enabled" @click="$emit('action','FOLD')">FOLD<small>폴드</small></button>
    <button :disabled="!enabled||call>0" @click="$emit('action','CHECK')">CHECK<small>체크</small></button>
    <button class="call" :disabled="!enabled||call<=0" @click="$emit('action','CALL')">CALL<small>{{Math.min(call,stack).toLocaleString()}} 칩</small></button>
    <button class="raise" :disabled="!canRaise" @click="$emit('action','RAISE',2)">RAISE 2×<small>{{raise2.toLocaleString()}} 칩</small></button>
    <button class="raise" :disabled="!canRaise" @click="$emit('action','RAISE',3)">RAISE 3×<small>{{raise3.toLocaleString()}} 칩</small></button>
    <button class="allin" :disabled="!enabled||stack<=0" @click="$emit('action','RAISE','ALLIN')">ALL-IN<small>{{stack.toLocaleString()}} 칩</small></button>
  </div></section>
</template>
<style scoped>
.action-panel { min-width:0; }
.action-heading { display:flex; justify-content:space-between; margin-bottom:8px; color:#e3cb9b; font-size:12px; letter-spacing:1px; }
.action-heading small { color:#a9bbd0; }
.action-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:7px; }
.action-grid button {
  min-width:0; min-height:48px; padding:5px 3px; overflow-wrap:anywhere;
  color:var(--label,#e1ebf9); border:1px solid var(--edge,#6284a9); border-radius:7px;
  background:linear-gradient(152deg,var(--tile,#263e65),#101925);
  font:800 clamp(10px,1vw,13px)/1.1 system-ui,sans-serif;
  box-shadow:inset 0 1px #d6e1ff35,0 2px 5px #040609ad;
  cursor:pointer; transition:filter .15s,transform .15s;
}
.action-grid button small { display:block; margin-top:4px; font-size:10px; font-weight:600; }
.action-grid .fold { --tile:#4b2638; --edge:#916071; --label:#f5cad2; }
.action-grid .call { --tile:#25526b; --edge:#73a2bc; }
.action-grid .raise { --tile:#3b345e; --edge:#9685af; --label:#efe1ff; }
.action-grid .allin { background:linear-gradient(145deg,#e8cc94,#b78649);border-color:#efce8b;color:#25190e; }
.action-grid button:disabled {opacity:.5;cursor:default;box-shadow:none;}
.action-grid button:not(:disabled):hover {filter:brightness(1.17);transform:translateY(-1px);}
.action-grid button:not(:disabled):active {transform:translateY(1px);}
.action-grid button:focus-visible {outline:2px solid #f1d8a7;outline-offset:2px;}
</style>

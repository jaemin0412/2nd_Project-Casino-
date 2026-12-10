<template>
 <aside class="participants" aria-label="함께 플레이 중인 사람들"><header><b>LIVE TABLE</b><span>{{state?.players||0}} / 10명</span></header><p>모두 같은 PLAYER · BANKER 패로 진행합니다</p>
 <div class="seat-lights"><i v-for="n in 10" :key="n" :class="{occupied:people.some(p=>p.seatNo===n),confirmed:people.some(p=>p.seatNo===n&&p.confirmed)}"></i></div>
 <ol><li v-for="p in people" :key="p.seatNo" :class="{self:p.self}"><span class="avatar">{{p.seatNo}}</span><div><b>{{p.nickname}}{{p.self?' · 나':''}}</b><small>{{p.confirmed ? p.betOption+' · '+Number(p.betAmount).toLocaleString() : p.eligible ? '베팅 선택 중' : '함께 관전 중'}}</small></div><em>{{p.confirmed?'완료':p.eligible?'대기':'관전'}}</em></li></ol>
 </aside>
</template>
<script setup>
import {computed} from 'vue';const props=defineProps({state:Object});const people=computed(()=>props.state?.participants||[]);
</script>
<style scoped>
.participants{position:fixed;left:28px;top:157px;z-index:36;width:222px;box-sizing:border-box;padding:13px;background:#092f29de;border:1px solid #abd0aa55;border-radius:11px;color:#e7e3c8}header{display:flex;justify-content:space-between;font-size:11px;letter-spacing:1px}header span{color:#abdcc4}p{font-size:9px;color:#b7cfbe;margin:7px 0 12px}.seat-lights{display:flex;gap:6px}.seat-lights i{width:13px;height:6px;border:1px solid #8ab79955;border-radius:3px;background:#0e211c}.seat-lights .occupied{background:#bca671}.seat-lights .confirmed{background:#7ce0af}ol{margin:9px 0 0;padding:0;max-height:37vh;overflow:auto;list-style:none}li{display:flex;gap:7px;align-items:center;padding:6px 0;border-top:1px solid #bad1b51a}li.self b{color:#f2d598}.avatar{display:grid;place-items:center;width:25px;height:25px;border:1px solid #b8b38666;border-radius:50%;font-size:10px;background:#294d3d}li div{display:grid;gap:3px;min-width:0}b{font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}small{font-size:9px;color:#b5d3c0}em{font-size:9px;font-style:normal;color:#a3e6bb;margin-left:auto;flex-shrink:0}@media(max-width:900px){.participants{left:12px;width:180px;top:145px;padding:9px}.participants p{display:none}}
</style>

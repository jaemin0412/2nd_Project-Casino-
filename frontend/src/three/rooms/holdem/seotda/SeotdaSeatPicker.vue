<script setup>
defineProps({
  seats: { type: Array, default: () => [] },
  busy: Boolean,
  waiting: Boolean,
  moving: Boolean,
});
const emit = defineEmits(['sit']);
</script>
<template>
  <div class="seat-picker" aria-label="좌석 선택">
    <div class="picker-heading">
      <strong>{{ moving ? '자리 이동' : '빈 좌석에 착석' }}</strong>
      <span v-if="waiting">다음 판 대기 중</span>
      <span v-else-if="!seats.length">좌석 확인 중…</span>
      <slot />
    </div>
    <div class="picker-grid">
      <button v-for="seat in seats" :key="seat.seatIndex" type="button"
        :class="{ available: seat.isEmpty || seat.isBot, mine: seat.isHuman }"
        :disabled="busy || waiting || (!seat.isEmpty && !seat.isBot)"
        :aria-label="(seat.seatIndex + 1) + '번 좌석 ' + (seat.isEmpty ? '착석하기' : seat.isBot ? 'AI 자리 선택' : '사용 중')"
        @click="emit('sit', seat)">
        <b>{{ seat.seatIndex + 1 }}</b>
        <span>{{ seat.isHuman ? '내 자리' : seat.isEmpty ? '착석' : seat.isBot ? 'AI 교체' : '사용 중' }}</span>
      </button>
    </div>
    <small v-if="!waiting && seats.length && !seats.some(s => s.isEmpty || s.isBot)">현재 착석 가능한 자리가 없습니다.</small>
  </div>
</template>
<style scoped>
.seat-picker{width:100%;min-width:0;display:grid;gap:10px;padding:10px 6px;align-content:center;font-family:'Noto Sans KR',sans-serif;font-variant-numeric:tabular-nums}
.picker-heading{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.picker-heading strong{font:800 18px/1.2 'Noto Sans KR',sans-serif;color:#ffe0a0}
.picker-heading span,.seat-picker small{font-size:13px;color:#d5b993}
.picker-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.picker-grid button{min-width:0;display:grid;justify-items:center;gap:3px;background:#30231c;color:#9f8b75;border:1px solid #66513b;border-radius:7px;padding:8px 4px;font:inherit}
.picker-grid button.available{background:linear-gradient(#725236,#453020);color:#f9e1b2;border-color:#ba945d;cursor:pointer;box-shadow:0 3px 0 #1b100b}
.picker-grid button.available:enabled:hover,.picker-grid button.available:focus-visible{background:linear-gradient(#d6b37d,#9b7240);color:#24150d;outline:2px solid #edc58b;outline-offset:1px}
.picker-grid button:disabled{cursor:default;opacity:.56}
.picker-grid button.mine{border-color:#a7c881;color:#daebbf;opacity:.9}
.picker-grid b{font:800 24px/1.1 'Noto Sans KR',sans-serif}
.picker-grid span{font-size:12px;font-weight:700;white-space:nowrap}
@media(max-width:800px){.picker-grid{gap:4px}.picker-grid button{padding:6px 3px}.picker-grid b{font-size:19px}.picker-grid span{font-size:11px}}
</style>
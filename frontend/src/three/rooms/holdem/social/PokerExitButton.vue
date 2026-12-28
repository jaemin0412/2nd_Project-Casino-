<script setup>
defineProps({ queued: Boolean, busy: Boolean, inHand: Boolean });
defineEmits(['toggle']);
</script>

<template>
  <button class="exit poker-exit-button" :class="{ queued }" :disabled="busy" @click="$emit('toggle')">
    <span aria-live="polite">{{ busy ? '정산 중…' : queued ? '정산 후 나가기 예약됨' : inHand ? '나가기 예약' : '나가기' }}</span>
    <small v-if="queued && !busy">다시 누르면 예약 취소</small>
  </button>
</template>

<style scoped>
.poker-exit-button { display: inline-grid; place-content: center; min-width: 132px; min-height: 42px; }
.poker-exit-button.queued { border-color: #d7ad59; box-shadow: 0 0 9px #d7ad5940; }
.poker-exit-button small { display: block; font-size: 10px; font-weight: normal; }
</style>

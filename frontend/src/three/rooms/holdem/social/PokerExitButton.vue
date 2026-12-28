<script setup>
defineProps({ queued: Boolean, busy: Boolean, inHand: Boolean });
defineEmits(['toggle']);
</script>

<template>
  <button class="exit poker-exit-button" :class="{ queued }" :disabled="busy" @click="$emit('toggle')">
    <span aria-live="polite">{{ busy ? '정산 중…' : queued ? '정산 후 나가기 예약됨' : inHand ? '나가기 예약' : '나가기' }}</span>
    <small :class="{ hidden: !queued || busy }">다시 누르면 예약 취소</small>
  </button>
</template>

<style scoped>
.exit.poker-exit-button {
  display: inline-grid;
  place-content: center;
  box-sizing: border-box;
  flex: 0 0 auto;
  inline-size: 152px;
  block-size: 46px;
  padding-block: 4px;
  line-height: 1.25;
  white-space: nowrap;
}
.poker-exit-button.queued { border-color: #d7ad59; box-shadow: 0 0 9px #d7ad5940; }
.poker-exit-button small { display: block; font-size: 10px; font-weight: normal; }
.poker-exit-button small.hidden { visibility: hidden; }
</style>

<script setup>
defineProps({ queued: Boolean, busy: Boolean, inHand: Boolean });
defineEmits(['toggle']);
</script>

<template>
  <button type="button" class="poker-exit-button" :class="{ queued }" :disabled="busy"
    :aria-pressed="inHand || queued ? queued : undefined" @click="$emit('toggle')">
    <span aria-live="polite">{{ busy ? '처리 중…' : queued ? '나가기 예약됨' : inHand ? '나가기 예약' : '나가기' }}</span>
    <small v-if="queued && !busy">다시 눌러 취소</small>
  </button>
</template>

<style scoped>
.poker-exit-button {
  display: grid; place-content: center; gap: 2px; box-sizing: border-box; flex: 0 0 auto;
  inline-size: 116px; block-size: 40px; padding: 3px 8px; border-radius: 7px;
  border: 1px solid #8a6456; background: #392524; color: #f5d5c8; white-space: nowrap;
  font: 750 13px/1.15 system-ui, sans-serif; cursor: pointer;
}
.poker-exit-button.queued { background: #392d1b; border-color: #d0a76a; color: #f4d49b; }
.poker-exit-button:hover:not(:disabled) { filter: brightness(1.17); }
.poker-exit-button:focus-visible { outline: 2px solid #f5d293; outline-offset: 2px; }
.poker-exit-button:disabled { opacity: .68; cursor: wait; }
.poker-exit-button small { font: 500 10px/1.1 system-ui, sans-serif; }
</style>

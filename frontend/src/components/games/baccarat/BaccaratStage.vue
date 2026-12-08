<template>
  <!-- The room's existing WebGL renderer draws the table, dealer, and cards. -->
  <section class="baccarat-status" aria-live="polite">
    <strong>{{ playing ? '카드 진행 중' : lastResult ? resultTitle : '바카라 · 베팅을 선택하세요' }}</strong>
    <span v-if="!playing && lastResult?.parsed">
      PLAYER {{ lastResult.parsed.playerScore }} : BANKER {{ lastResult.parsed.bankerScore }}
    </span>
    <small>카드가 모두 공개된 뒤 결과가 표시됩니다.</small>
  </section>
</template>

<script setup>
import { computed } from 'vue';
const props = defineProps({
  gameCode: String, playing: Boolean, lastResult: Object,
  recentRounds: Array, stageState: Object,
});
const resultTitle = computed(() => ({
  PLAYER: 'PLAYER 승리', BANKER: 'BANKER 승리', TIE: '무승부',
})[props.lastResult?.parsed?.winner] || '라운드 종료');
</script>

<style scoped>
.baccarat-status {
  position: fixed; top: 110px; left: 24px; z-index: 29;
  display: flex; flex-direction: column; gap: 5px;
  padding: 12px 18px; border: 1px solid #d8bc7266; border-radius: 12px;
  background: #081b16b8; color: #f7ebc7; pointer-events: none;
}
.baccarat-status small { color: #b9c9c0; font-size: 11px; }
</style>

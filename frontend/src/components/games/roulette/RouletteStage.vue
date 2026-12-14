<template>

  <div class="game-stage-overlay" :class="`theme-${gameCode.toLowerCase()}`">
    <div class="stage-content" :class="{ 'is-roulette': gameCode === 'ROULETTE' }">
      <!-- 1. 룰렛 상단 회전 휠 무대 -->
      <div  class="roulette-stage">
       
      <RouletteTablePreview
  :playing="playing"
  :winning-number="lastResult?.parsed?.winningNumber ?? null"
  :sectors="rouletteSectors"/>
        <div class="roulette-info-panel">
          <div class="roulette-status-card">
            <span class="status-tag">{{ playing ? 'SPINNING...' : 'WINNING NUMBER' }}</span>
            <div class="winning-ball" :class="rouletteBadgeTone">
              {{ playing ? '?' : (lastResult?.parsed?.winningNumber ?? '-') }}
            </div>
            <p class="status-sub">
              {{
                playing
                  ? '휠이 회전 중입니다...'
                  : lastResult?.parsed
                    ? `${lastResult.parsed.color || ''} · ${lastResult.parsed.parity || ''}`
                    : '아래 룰렛 판에 칩을 올리고 SPACE를 누르세요'
              }}
            </p>
          </div>

          <div v-if="recentHistory.length" class="history-strip">
            <span class="history-label">RECENT</span>
            <div class="history-items">
              <span
                v-for="(item, idx) in recentHistory"
                :key="idx"
                class="history-pill"
                :class="item.tone"
              >
                {{ item.label }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. 슬롯머신 풀스크린 무대 -->
      

      <!-- 3. 바카라 풀스크린 무대 -->
      
    </div>
  </div>

</template>
<script setup>
import RouletteTablePreview from './RouletteTablePreview.vue';
const props = defineProps({ gameCode: String,  playing: Boolean,  lastResult: Object,  recentRounds: Array,  stageState: Object,});
const { rouletteSectors, rouletteBadgeTone, recentHistory } = props.stageState;
</script>
<style scoped src="../common/stage.css"></style>

<template>

  <div class="game-stage-overlay" :class="`theme-${gameCode.toLowerCase()}`">
    <div class="stage-content" :class="{ 'is-roulette': gameCode === 'ROULETTE' }">
      <!-- 1. 룰렛 상단 회전 휠 무대 -->
      

      <!-- 2. 슬롯머신 풀스크린 무대 -->
      <div  class="slot-stage">
        <div class="slot-cabinet">
          <div class="slot-marquee">★ AUREUM GOLDEN 7 SLOT ★</div>
          <div class="reels-window">
            <div
              v-for="(sym, idx) in displayReels"
              :key="idx"
              class="reel-cell"
              :class="{ spinning: playing, win: !playing && lastResult?.isWin }"
            >
              <span class="reel-emoji">{{ SLOT_ICONS[sym] || sym }}</span>
              <small class="reel-name">{{ sym }}</small>
            </div>
          </div>
          <div class="paytable">
            <span>7️⃣×3 : 50x</span>
            <span>💎×3 : 20x</span>
            <span>🔔×3 : 10x</span>
            <span>🍒×3 : 5x</span>
          </div>
          <div class="slot-footer-text">
            {{ playing ? 'REELS SPINNING...' : (lastResult?.parsed?.outcomeLabel || 'READY TO SPIN') }}
          </div>
        </div>
      </div>

      <!-- 3. 바카라 풀스크린 무대 -->
      
    </div>
  </div>

</template>
<script setup>
const props = defineProps({ gameCode: String, playing: Boolean, lastResult: Object, recentRounds: Array, stageState: Object });
const { SLOT_ICONS, displayReels } = props.stageState;
</script>
<style scoped src="../common/stage.css"></style>

<template>

  <div class="game-stage-overlay" :class="`theme-${gameCode.toLowerCase()}`">
    <div class="stage-content" :class="{ 'is-roulette': gameCode === 'ROULETTE' }">
      <!-- 1. 룰렛 상단 회전 휠 무대 -->
      <div  class="roulette-stage">
        <div class="wheel-frame">
          <div class="wheel-pointer">▼</div>
          <svg
            class="roulette-svg"
            viewBox="0 0 320 320"
            :style="{ transform: `rotate(${wheelRotation}deg)` }"
          >
            <circle cx="160" cy="160" r="154" fill="#2b1b12" stroke="#d4af37" stroke-width="4" />
            <g v-for="sector in rouletteSectors" :key="sector.num">
              <path :d="sector.path" :fill="sector.fill" stroke="#d4af37" stroke-width="0.8" />
              <text
                :x="sector.tx"
                :y="sector.ty"
                :transform="`rotate(${sector.angle}, ${sector.tx}, ${sector.ty})`"
                fill="#ffffff"
                font-size="8.5"
                font-weight="700"
                text-anchor="middle"
                dominant-baseline="middle"
              >
                {{ sector.num }}
              </text>
            </g>
            <circle cx="160" cy="160" r="88" fill="#171216" stroke="#d4af37" stroke-width="3" />
            <circle cx="160" cy="160" r="24" fill="url(#goldHub)" stroke="#f8e3a1" stroke-width="2" />
            <defs>
              <radialGradient id="goldHub" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#fff3b0" />
                <stop offset="100%" stop-color="#9e761d" />
              </radialGradient>
            </defs>
          </svg>
        </div>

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
const props = defineProps({ gameCode: String, playing: Boolean, lastResult: Object, recentRounds: Array, stageState: Object });
const { rouletteSectors, wheelRotation, rouletteBadgeTone, recentHistory } = props.stageState;
</script>
<style scoped src="../common/stage.css"></style>

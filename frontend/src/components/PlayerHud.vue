<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  profile: {
    type: Object,
    default: () => ({
      nickname: 'Guest',
      vipTier: 'NORMAL',
      chips: 0,
      rank: '-',
      winRate: 0,
      totalGames: 0
    })
  },
  loading: Boolean,
  error: String
})

const chipDelta = ref(0)
let deltaTimer = null

// 칩 잔액이 바뀌면 증감 수치를 2.5초간 표시
watch(
  () => props.profile.chips,
  (newVal, oldVal) => {
    if (oldVal === undefined || newVal === oldVal) return
    chipDelta.value = newVal - oldVal
    clearTimeout(deltaTimer)
    deltaTimer = setTimeout(() => {
      chipDelta.value = 0
    }, 2500)
  }
)

const formatChips = (n) => Number(n || 0).toLocaleString('ko-KR')
</script>

<template>
  <aside class="hud-container">
    <!-- 상단: 유저명 + VIP 배지 -->
    <div class="hud-header">
      <span class="nickname">{{ profile.nickname }}</span>
      <span class="vip-badge" :class="{ vip: profile.vipTier !== 'NORMAL' }">
        {{ profile.vipTier }}
      </span>
    </div>

    <!-- 중단: 보유 칩 + 변동량 -->
    <div class="chip-row">
      <span class="chip-icon">●</span>
      <span class="chip-amount">{{ formatChips(profile.chips) }}</span>
      <span class="chip-unit">CHIPS</span>
      <span
        v-if="chipDelta !== 0"
        class="chip-delta"
        :class="chipDelta > 0 ? 'plus' : 'minus'"
      >
        {{ chipDelta > 0 ? '+' : '' }}{{ formatChips(chipDelta) }}
      </span>
    </div>

    <!-- 하단: 랭크 / 승률 / 판수 -->
    <div class="stat-grid">
      <div class="stat-item">
        <span class="label">RANK</span>
        <span class="value">#{{ profile.rank }}</span>
      </div>
      <div class="stat-item">
        <span class="label">WIN RATE</span>
        <span class="value">{{ profile.winRate }}%</span>
      </div>
      <div class="stat-item">
        <span class="label">GAMES</span>
        <span class="value">{{ profile.totalGames }}</span>
      </div>
    </div>

    <div v-if="loading" class="hud-status">동기화 중...</div>
    <div v-else-if="error" class="hud-status error">{{ error }}</div>
  </aside>
</template>

<style scoped>
.hud-container {
  position: fixed;
  top: 20px;
  right: 24px;
  z-index: 1000;
  min-width: 240px;
  padding: 14px 18px;
  background: rgba(12, 14, 18, 0.78);
  border: 1px solid rgba(212, 175, 55, 0.45);
  border-left: 4px solid #d4af37;
  border-radius: 6px;
  color: #f4f4f6;
  font-family: 'Pretendard', sans-serif;
  backdrop-filter: blur(6px);
  pointer-events: none; /* 3D 화면 클릭/드래그 방해 방지 */
  user-select: none;
}

.hud-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.nickname {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.vip-badge {
  font-size: 11px;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 4px;
  background: #333842;
  color: #cfd5df;
}

.vip-badge.vip {
  background: linear-gradient(135deg, #d4af37, #f7e27d);
  color: #141414;
}

.chip-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 10px;
  position: relative;
}

.chip-icon {
  color: #f5c542;
  font-size: 14px;
}

.chip-amount {
  font-size: 24px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #ffe082;
}

.chip-unit {
  font-size: 11px;
  color: #9aa3b2;
  font-weight: 600;
}

.chip-delta {
  margin-left: auto;
  font-size: 13px;
  font-weight: 700;
}

.chip-delta.plus { color: #4ade80; }
.chip-delta.minus { color: #f87171; }

.stat-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.stat-item {
  display: flex;
  flex-direction: column;
}

.label {
  font-size: 10px;
  color: #8b95a5;
  letter-spacing: 0.6px;
}

.value {
  font-size: 13px;
  font-weight: 700;
}

.hud-status {
  margin-top: 8px;
  font-size: 11px;
  color: #9aa3b2;
}

.hud-status.error {
  color: #f87171;
}
</style>
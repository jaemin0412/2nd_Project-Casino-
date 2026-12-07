<script setup>
import { computed } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  isWin: { type: Boolean, default: false },
  payout: { type: Number, default: 0 },
  betAmount: { type: Number, default: 0 },
  summary: { type: String, default: '' },
});

const isBigWin = computed(() => props.isWin && props.betAmount > 0 && props.payout >= props.betAmount * 5);
</script>

<template>
  <Transition name="pop">
    <div v-if="visible" class="result-overlay">
      <div class="result-card" :class="{ win: isWin, big: isBigWin, lose: !isWin }">
        <div v-if="isWin" class="burst-glow"></div>

        <div class="emblem">
          <span v-if="isBigWin">👑 BIG WIN!</span>
          <span v-else-if="isWin">★ WIN! ★</span>
          <span v-else>패배!</span>
        </div>

        <div v-if="isWin" class="payout-badge">
          + {{ payout.toLocaleString() }} <small>CHIPS</small>
        </div>
        <div v-else class="lose-badge">
          - {{ betAmount.toLocaleString() }} <small>CHIPS</small>
        </div>

        <p v-if="summary" class="result-summary">{{ summary }}</p>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.result-overlay {
  position: fixed;
  top: 19%;
  left: 50%;
  transform: translateX(-50%);
  z-index: 60;
  pointer-events: none;
}

.result-card {
  position: relative;
  min-width: 300px;
  padding: 20px 36px;
  border-radius: 18px;
  text-align: center;
  backdrop-filter: blur(10px);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.75);
  overflow: hidden;
}

.result-card.win {
  background: linear-gradient(180deg, rgba(28, 22, 10, 0.94), rgba(14, 12, 8, 0.96));
  border: 2px solid #facc15;
  box-shadow: 0 0 36px rgba(250, 204, 21, 0.45), 0 18px 48px rgba(0, 0, 0, 0.75);
}

.result-card.big {
  border-color: #fde047;
  box-shadow: 0 0 55px rgba(253, 224, 71, 0.75), 0 18px 48px rgba(0, 0, 0, 0.8);
}

.result-card.lose {
  background: linear-gradient(180deg, rgba(32, 12, 16, 0.92), rgba(15, 10, 12, 0.95));
  border: 2px solid rgba(248, 113, 113, 0.7);
}

.burst-glow {
  position: absolute;
  inset: -40%;
  background: conic-gradient(
    from 0deg,
    transparent 0deg 20deg,
    rgba(250, 204, 21, 0.14) 20deg 40deg,
    transparent 40deg 60deg
  );
  animation: spinGlow 6s linear infinite;
  pointer-events: none;
}

.emblem {
  position: relative;
  font-size: 36px;
  font-weight: 900;
  letter-spacing: 2px;
  text-shadow: 0 4px 14px rgba(0, 0, 0, 0.8);
}

.result-card.win .emblem {
  color: #fde047;
}
.result-card.lose .emblem {
  color: #f87171;
  font-size: 30px;
}

.payout-badge {
  position: relative;
  margin-top: 8px;
  display: inline-block;
  padding: 6px 20px;
  border-radius: 999px;
  background: linear-gradient(90deg, #ca8a04, #facc15, #ca8a04);
  color: #0f172a;
  font-size: 22px;
  font-weight: 900;
}
.payout-badge small {
  font-size: 12px;
  font-weight: 800;
}

.lose-badge {
  position: relative;
  margin-top: 8px;
  font-size: 18px;
  font-weight: 800;
  color: #fca5a5;
}
.lose-badge small {
  font-size: 12px;
}

.result-summary {
  position: relative;
  margin: 10px 0 0;
  font-size: 13px;
  color: #e2e8f0;
  font-weight: 600;
}

.pop-enter-active {
  animation: popIn 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.pop-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.pop-leave-to {
  opacity: 0;
  transform: translate(-50%, -12px) scale(0.95);
}

@keyframes popIn {
  0% { opacity: 0; transform: translate(-50%, 16px) scale(0.75); }
  100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
}
@keyframes spinGlow {
  to { transform: rotate(360deg); }
}
</style>
<script setup>
import { isRedSuit } from './deckAndEval.js';

defineProps({
  seat: { type: Object, required: true },
  isTurn: { type: Boolean, default: false },
  revealCards: { type: Boolean, default: false },
});
</script>

<template>
  <div class="seat-slot" :class="{ active: isTurn, folded: seat.folded }">
    <div class="profile">
      <div class="avatar-box">
        <span class="avatar-glyph">{{ seat.avatar }}</span>
        <span class="role-pill">{{ seat.isHuman ? 'YOU' : (seat.isBot === false ? 'USER' : 'BOT') }}</span>
      </div>
      <div class="meta">
        <div class="name" :title="seat.name">{{ seat.name }}</div>
        <div class="stack">{{ Number(seat.stack || 0).toLocaleString() }} 칩</div>
        <div v-if="seat.deltaText" class="delta" :class="{ pos: seat.deltaText.startsWith('+'), neg: seat.deltaText.startsWith('-') }">
          {{ seat.deltaText }}
        </div>
      </div>
    </div>

    <div class="hand-panel">
      <div class="fanned-cards">
        <div
          v-for="(c, idx) in seat.cards"
          :key="c.id"
          class="mini-card"
          :class="{
            back: !(revealCards && !seat.folded),
            red: revealCards && !seat.folded && isRedSuit(c.suit),
          }"
          :style="{ transform: `translateX(${idx * -8}px)` }"
        >
          {{ revealCards && !seat.folded ? c.label : '✦' }}
        </div>
      </div>

      <div class="hand-info">
        <span class="hand-tag">
          {{ seat.folded ? '폴드' : (seat.handLabel || seat.lastAction || '대기') }}
        </span>
        <div class="bet-line">
          <span class="bet-caption">베팅</span>
          <span class="bet-amt">{{ Number(seat.roundBet || seat.potContribution || 0).toLocaleString() }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.seat-slot {
  display: flex;
  align-items: stretch;
  gap: 14px;
  min-height: 132px;
  padding: 14px 16px;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(28, 36, 52, 0.95), rgba(13, 18, 28, 0.97));
  border: 1.5px solid rgba(148, 163, 184, 0.28);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
  transition: transform 0.2s ease, border-color 0.2s ease, filter 0.25s ease, opacity 0.25s ease;
}

.seat-slot.active {
  border-color: #fde047;
  box-shadow: 0 0 20px rgba(253, 224, 71, 0.35);
  transform: translateY(-2px);
}

.seat-slot.folded {
  filter: grayscale(100%);
  opacity: 0.45;
}

.profile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 104px;
  gap: 6px;
  padding-right: 4px;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
}

.avatar-box {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 14px;
  background: linear-gradient(145deg, #334155, #1e293b);
  border: 1.5px solid rgba(251, 191, 36, 0.55);
  display: grid;
  place-items: center;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.15);
}

.avatar-glyph {
  font-size: 28px;
  font-weight: 900;
  color: #fde047;
}

.role-pill {
  position: absolute;
  bottom: -7px;
  padding: 1px 7px;
  border-radius: 999px;
  background: #0f172a;
  border: 1px solid rgba(251, 191, 36, 0.6);
  color: #fde047;
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.6px;
}

.meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
}

.name {
  max-width: 104px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 800;
  color: #f8fafc;
}

.stack {
  font-size: 13px;
  font-weight: 700;
  color: #cbd5e1;
}

.delta {
  font-size: 12px;
  font-weight: 800;
}

.delta.pos {
  color: #86efac;
}

.delta.neg {
  color: #fca5a5;
}

.hand-panel {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(10, 15, 25, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.09);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
}

.fanned-cards {
  display: flex;
  align-items: center;
  padding-left: 8px;
  min-height: 54px;
}

.mini-card {
  width: 40px;
  height: 54px;
  border-radius: 7px;
  background: #f8fafc;
  color: #0f172a;
  border: 1.5px solid #cbd5e1;
  font-size: 14px;
  font-weight: 900;
  display: grid;
  place-items: center;
  box-shadow: -3px 3px 8px rgba(0, 0, 0, 0.45);
}

.mini-card.back {
  background: linear-gradient(135deg, #2563eb, #1e3a8a);
  color: #bfdbfe;
  border-color: #60a5fa;
}

.mini-card.red {
  color: #dc2626;
}

.hand-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hand-tag {
  font-size: 13px;
  font-weight: 800;
  color: #fde047;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bet-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}

.bet-caption {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 700;
}

.bet-amt {
  font-size: 14px;
  font-weight: 900;
  color: #f8fafc;
}
</style>
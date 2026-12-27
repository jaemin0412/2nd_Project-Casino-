<script setup>
import PokerSeatReaction from './social/PokerSeatReaction.vue';
import PokerVoiceBadge from './voice/PokerVoiceBadge.vue';
import { isRedSuit } from './deckAndEval.js';

const props = defineProps({
  seat: { type: Object, required: true },
  isTurn: { type: Boolean, default: false },
  isFirst: { type: Boolean, default: false },
  revealCards: { type: Boolean, default: false },
  sevenCardMode: { type: Boolean, default: false },
});

const emit = defineEmits(['sit']);

// 1) 서버 hidden 플래그 우선 반영
function isCardFaceUp(card, idx) {
  if (props.seat.folded) return false;
  if (card?.hidden) return false;
  if (props.revealCards) return true;
  if (props.sevenCardMode) {
    return idx >= 2 && idx <= 5;
  }
  return Boolean(card?.label);
}
</script>

<template>
  <div
    v-if="seat.isEmpty"
    class="seat-slot empty-slot clickable"
    role="button"
    tabindex="0"
    @click="emit('sit', seat)"
    @keydown.enter="emit('sit', seat)"
  >
    <div class="empty-inner">
      <span class="empty-plus">+</span>
      <div class="empty-title">빈 좌석 (착석하기)</div>
      <div class="empty-sub">클릭하면 이 자리에 앉습니다</div>
    </div>
  </div>

  <div v-else class="seat-slot" :class="{ active: isTurn, folded: seat.folded }">
    <div class="profile">
      <div class="avatar-box">
        <span class="avatar-glyph">{{ seat.avatar }}</span>
        <PokerVoiceBadge :seat="seat" />
        <PokerSeatReaction :seat="seat" />
        <span class="role-pill">{{ seat.isHuman ? 'YOU' : (seat.isBot === false ? 'USER' : 'BOT') }}</span>
      </div>
      <div class="badges-row">
        <span v-if="isFirst" class="first-badge">선</span>
        <span v-if="isTurn" class="turn-badge">턴</span>
        <span v-if="seat.queuedForNextHand" class="turn-badge">대기</span>
        <span v-if="seat.disconnected" class="first-badge">이탈</span>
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
          v-for="(c, idx) in seat.cards || []"
          :key="c?.id || idx"
          class="mini-card"
          :class="{
            back: !isCardFaceUp(c, idx),
            red: isCardFaceUp(c, idx) && isRedSuit(c?.suit),
          }"
          :style="{ transform: `translateX(${idx * -8}px)` }"
        >
          {{ isCardFaceUp(c, idx) ? c.label : '✦' }}
        </div>
      </div>

      <div class="hand-info">
        <span class="hand-tag">
          {{ seat.folded ? '폴드' : (seat.handLabel || seat.lastAction || '대기') }}
        </span>
        <div class="bet-line">
          <span class="bet-caption">베팅</span>
          <span class="bet-amt">{{ Number(seat.roundBet || 0).toLocaleString() }}</span>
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
  min-height: 152px;
  padding: 16px 16px;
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
  min-width: 98px;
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
.badges-row {
  display: flex;
  gap: 4px;
  min-height: 18px;
}
.first-badge {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.22);
  border: 1px solid #38bdf8;
  color: #bae6fd;
  font-size: 10px;
  font-weight: 900;
}
.turn-badge {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(250, 204, 21, 0.25);
  border: 1px solid #fde047;
  color: #fde047;
  font-size: 10px;
  font-weight: 900;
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
.delta.pos { color: #86efac; }
.delta.neg { color: #fca5a5; }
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
  padding-left: 10px;
  min-height: 68px;
}
.mini-card {
  width: 48px;
  height: 66px;
  border-radius: 8px;
  background: #f8fafc;
  color: #0f172a;
  border: 1.5px solid #cbd5e1;
  font-size: 16px;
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
.seat-slot.empty-slot {
  justify-content: center;
  align-items: center;
  border-style: dashed;
  border-color: rgba(148, 163, 184, 0.25);
  background: rgba(15, 23, 42, 0.45);
  box-shadow: none;
}
.seat-slot.empty-slot.clickable {
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.seat-slot.empty-slot.clickable:hover {
  border-color: #fde047;
  background: rgba(251, 191, 36, 0.12);
}
.empty-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: #94a3b8;
}
.empty-plus {
  font-size: 24px;
  font-weight: 900;
  color: #64748b;
}
.empty-title {
  font-size: 13px;
  font-weight: 800;
}
.empty-sub {
  font-size: 11px;
  color: #64748b;
}
</style>
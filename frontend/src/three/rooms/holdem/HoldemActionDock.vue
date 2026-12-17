<!-- src/three/rooms/holdem/HoldemActionDock.vue -->
<script setup>
import { isRedSuit } from './deckAndEval.js';

defineProps({
  logs: { type: Array, default: () => [] },
  seat: { type: Object, default: null },
  handEval: { type: Object, default: null },
  isTurn: { type: Boolean, default: false },
  callAmount: { type: Number, default: 0 },
});
const emit = defineEmits(['action']);
</script>

<template>
  <footer class="dock">
    <div class="logs">
      <div class="logs-title">진행 로그</div>
      <div class="logs-body">
        <div v-for="(line, i) in logs" :key="i">{{ line }}</div>
      </div>
    </div>

    <div class="mine" :class="{ turn: isTurn, 'folded-view': Boolean(seat?.folded) }">
      <div class="mine-head">
        <span>{{ seat?.folded ? '내 핸드 (폴드됨)' : '내 핸드' }}</span>
        <span v-if="handEval && !seat?.folded" class="eval">{{ handEval.name }}</span>
      </div>
      <div class="hole">
        <div
          v-for="(c, i) in seat?.cards || []"
          :key="c?.id || i"
          class="hcard"
          :class="{ red: c && isRedSuit(c.suit) }"
        >
          {{ c?.label || '🂠' }}
        </div>
      </div>
      <div class="mine-sub">
        스택 {{ Number(seat?.stack || 0).toLocaleString() }} · {{ seat?.lastAction }}
      </div>
    </div>

    <div class="btns">
      <button class="b fold" :disabled="!isTurn" @click="emit('action', 'FOLD')">폴드</button>
      <button class="b check" :disabled="!isTurn || callAmount > 0" @click="emit('action', 'CHECK')">체크</button>
      <button class="b call" :disabled="!isTurn || callAmount <= 0" @click="emit('action', 'CALL')">
        콜 {{ callAmount > 0 ? `(${callAmount.toLocaleString()})` : '' }}
      </button>
      <button class="b raise" :disabled="!isTurn" @click="emit('action', 'RAISE', 2)">레이즈 (2x)</button>
    </div>
  </footer>
</template>

<style scoped>
.dock {
  display: grid;
  grid-template-columns: 280px 1fr 340px;
  gap: 16px;
  padding: 14px 18px;
  border-radius: 16px;
  background: rgba(9, 14, 13, 0.94);
  border: 1px solid rgba(212, 175, 55, 0.35);
}
.logs {
  background: rgba(15, 23, 42, 0.7);
  border-radius: 10px;
  padding: 8px 10px;
  max-height: 116px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.logs-title { font-size: 11px; font-weight: 800; color: #fde047; }
.logs-body { overflow-y: auto; font-size: 11px; color: #cbd5e1; display: flex; flex-direction: column; gap: 2px; }

.mine {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.65);
  border: 1px solid rgba(253, 224, 71, 0.2);
  transition: filter 0.25s ease, background-color 0.25s ease, opacity 0.25s ease;
}
.mine.turn { border-color: #fde047; }
.mine.folded-view {
  background: rgba(75, 85, 99, 0.42);
  border-color: rgba(156, 163, 175, 0.35);
  filter: grayscale(100%);
  opacity: 0.62;
}
.mine-head { display: flex; gap: 10px; align-items: center; font-size: 14px; font-weight: 800; color: #f8fafc; }
.eval { padding: 3px 10px; border-radius: 999px; background: rgba(212, 175, 55, 0.22); color: #fde047; font-size: 13px; font-weight: 800; }
.hole { display: flex; gap: 14px; }
.hcard {
  width: 68px;
  height: 94px;
  border-radius: 10px;
  background: #f8fafc;
  color: #0f172a;
  font-size: 26px;
  font-weight: 900;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
}
.hcard.red { color: #dc2626; }
.mine-sub { font-size: 13px; color: #cbd5e1; }

.btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.b { border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.18); font-size: 13px; font-weight: 800; color: #f8fafc; cursor: pointer; }
.b:disabled { opacity: 0.35; cursor: not-allowed; }
.b.fold { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
.b.check { background: rgba(148, 163, 184, 0.2); color: #e2e8f0; }
.b.call { background: rgba(56, 189, 248, 0.22); color: #7dd3fc; }
.b.raise { background: linear-gradient(135deg, #d4af37, #fde047); color: #0f172a; }
</style>
<!-- src/three/rooms/holdem/HoldemActionDock.vue -->
<script setup>
import PokerBetBadge from './social/PokerBetBadge.vue';
import PokerVoiceStatus from './voice/PokerVoiceStatus.vue';
import PokerTableChat from './social/PokerTableChat.vue';
import PokerSeatReaction from './social/PokerSeatReaction.vue';
import { computed, ref, watch } from 'vue';
import { isRedSuit } from './deckAndEval.js';
import HoldemLiveRank from './holdem/HoldemLiveRank.vue';
import { isBestCard } from './holdem/holdemLiveRank.js';
import { cardImage } from './sevenCard/sevenCardVisuals.js';

const props = defineProps({
  seat: { type: Object, default: null },
  handEval: { type: Object, default: null },
  winProbability: { type: Number, default: null },
  isTurn: { type: Boolean, default: false },
  callAmount: { type: Number, default: 0 },
  currentBet: { type: Number, default: 0 },
  bigBlind: { type: Number, default: 1000 },
});
const emit = defineEmits(['action']);

const canAllIn = computed(() => Number(props.seat?.stack || 0) > 0);

const calcRaiseTarget = (mult) => {
  const me = props.seat;
  if (!me) return 0;
  const maxBet = Number(me.roundBet || 0) + Math.max(0, Number(me.stack || 0));
  const base = Math.max(Number(props.currentBet || 0), Number(props.bigBlind || 1000));
  const rawTarget =
    Number(me.roundBet || 0) +
    Math.max(Number(props.bigBlind || 1000), Math.round(base * mult));
  return Math.min(maxBet, rawTarget);
};

const raise2Amount = computed(() => calcRaiseTarget(2));
const raise3Amount = computed(() => calcRaiseTarget(3));

const isSubmitting = ref(false);
watch(
  () => [props.isTurn, props.currentBet, props.callAmount, props.seat?.potContribution],
  () => {
    isSubmitting.value = false;
  },
);

function triggerAction(type, mult = 2) {
  if (!props.isTurn || isSubmitting.value) return;
  isSubmitting.value = true;
  emit('action', type, mult);
}

const canRaise = computed(() => {
  const stack = Number(props.seat?.stack || 0);
  return props.isTurn && !isSubmitting.value && stack > Number(props.callAmount || 0);
});
</script>

<template>
  <footer class="dock">
    <PokerTableChat class="holdem-table-chat" />

    <div class="mine" :class="{ turn: isTurn, 'folded-view': Boolean(seat?.folded) }">
        <div class="own-emote-anchor"><PokerSeatReaction :seat="seat" own /></div>
      <div class="mine-head">
        <span>{{ seat?.folded ? '내 핸드 (폴드)' : '내 핸드' }}</span>
        <PokerVoiceStatus :seat="seat" />
        <span
          v-if="typeof winProbability === 'number' && !seat?.folded"
          class="win-prob"
          :class="{
            high: winProbability >= 70,
            mid: winProbability >= 45 && winProbability < 70,
            low: winProbability < 45,
          }"
        >
          승률 {{ winProbability }}%
        </span>
      </div>
      <div class="hand-and-rank">
        <div class="hole">
          <div
            v-for="(c, i) in seat?.cards || []"
            :key="c?.id || i"
            class="hcard"
            :class="{ red: c && isRedSuit(c.suit), best: isBestCard(handEval, c) }"
          >
            <img v-if="c" :src="cardImage(c)" :alt="c.label || '카드'" draggable="false" />
          </div>
        </div>
        <HoldemLiveRank v-if="!seat?.folded" :evaluation="handEval" />
      </div>
      <div class="mine-sub">
        스택 {{ Number(seat?.stack || 0).toLocaleString() }} ·
        <PokerBetBadge label="내 베팅" :amount="Number(seat?.potContribution || 0)" />
        · {{ seat?.lastAction || '대기 중' }}
      </div>
    </div>

    <div class="action-panel">
      <div class="shortcut-hint">
        단축키: <b>F</b> 폴드 · <b>C</b> 체크/콜 · <b>R</b> 레이즈 2x · <b>Space</b> 다음 핸드
      </div>

      <div class="base-btns">
        <button class="b fold" :disabled="!isTurn || isSubmitting" @click="triggerAction('FOLD')">
          폴드 (F)
        </button>
        <button
          class="b check"
          :disabled="!isTurn || isSubmitting || callAmount > 0"
          @click="triggerAction('CHECK')"
        >
          체크 (C)
        </button>
        <button
          class="b call"
          :disabled="!isTurn || isSubmitting || callAmount <= 0"
          @click="triggerAction('CALL')"
        >
          콜 {{ callAmount > 0 ? `(${callAmount.toLocaleString()})` : '(C)' }}
        </button>
      </div>

      <div class="raise-btns">
        <button class="b raise" :disabled="!canRaise" @click="triggerAction('RAISE', 2)">
          2x ({{ raise2Amount.toLocaleString() }})
        </button>
        <button class="b raise" :disabled="!canRaise" @click="triggerAction('RAISE', 3)">
          3x ({{ raise3Amount.toLocaleString() }})
        </button>
        <button
          class="b allin"
          :disabled="!isTurn || isSubmitting || !canAllIn"
          @click="triggerAction('RAISE', 'ALLIN')"
        >
          ALL-IN
        </button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.dock {
  flex-shrink: 0;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(110px,.7fr) minmax(240px,1.35fr) minmax(255px,1fr);
  gap: 16px;
  padding: 14px 18px;
  border-radius: 16px;
  background: rgba(15, 20, 30, 0.94);
  border: 1px solid rgba(251, 191, 36, 0.35);
}
@media (max-width: 700px) {
  .dock { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; padding: 8px; }
  .holdem-table-chat { grid-column: 1 / -1; }
}

.mine {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 12px;
  background: rgba(20, 27, 40, 0.78);
  border: 1px solid rgba(251, 191, 36, 0.25);
  transition: filter 0.25s ease, background-color 0.25s ease, opacity 0.25s ease;
}
.mine.turn { border-color: #fde047; }
.mine.folded-view {
  background: rgba(75, 85, 99, 0.45);
  border-color: rgba(156, 163, 175, 0.35);
  filter: grayscale(100%);
  opacity: 0.55;
}
.mine-head { display: flex; gap: 10px; align-items: center; font-size: 14px; font-weight: 800; color: #f8fafc; }
.hand-and-rank { display:flex; align-items:center; justify-content:center; gap:14px; width:100%; min-width:0; flex-wrap:wrap; }
.hole { display: flex; gap: 14px; }
.hcard {
  width: clamp(45px,4.35vw,68px);
  aspect-ratio:254/354;
  overflow:hidden;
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
.hcard img { width:100%; height:100%; display:block; object-fit:contain; }
.hcard.best { outline:2px solid #e4c581; outline-offset:2px; box-shadow:0 0 13px #e5c58377; }
.mine-sub { font-size: 12px; color: #cbd5e1; }

.action-panel {
  display: flex;
  flex-direction: column;
  gap: 7px;
  justify-content: center;
}
.shortcut-hint {
  font-size: 11px;
  color: #94a3b8;
  text-align: right;
}
.shortcut-hint b {
  color: #fde047;
}
.base-btns {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.raise-btns {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.b {
  padding: 9px 6px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 12px;
  font-weight: 800;
  color: #f8fafc;
  cursor: pointer;
}
.b:disabled { opacity: 0.35; cursor: not-allowed; }
.b.fold { background: rgba(239, 68, 68, 0.22); color: #fca5a5; }
.b.check { background: rgba(148, 163, 184, 0.22); color: #e2e8f0; }
.b.call { background: rgba(56, 189, 248, 0.24); color: #7dd3fc; }
.b.raise { background: linear-gradient(135deg, #f59e0b, #fde047); color: #0f172a; }
.b.allin {
  background: linear-gradient(135deg, #ef4444, #f97316);
  border-color: #fed7aa;
  color: #ffffff;
  font-weight: 900;
}
.win-prob {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 900;
  border: 1px solid rgba(255, 255, 255, 0.18);
}
.win-prob.high {
  background: rgba(34, 197, 94, 0.2);
  border-color: rgba(74, 222, 128, 0.55);
  color: #86efac;
}
.win-prob.mid {
  background: rgba(56, 189, 248, 0.2);
  border-color: rgba(125, 211, 252, 0.55);
  color: #7dd3fc;
}
.win-prob.low {
  background: rgba(248, 113, 113, 0.2);
  border-color: rgba(252, 165, 165, 0.55);
  color: #fca5a5;
}

.action-panel .b {
  min-width: 0; min-height: 44px; padding: 6px 5px; overflow-wrap: anywhere;
  border-radius: 8px; border: 1px solid var(--edge,#66778c);
  background: linear-gradient(160deg,var(--tile,#25394c),#111a26); color: var(--label,#e6eef7);
  box-shadow: inset 0 1px #c3d8ed28, 0 2px 5px #05070c91;
  transition: filter .15s, transform .15s;
}
.action-panel .fold { --tile:#453039; --edge:#88616e; --label:#f4c9d1; }
.action-panel .check { --tile:#25334b; }
.action-panel .call { --tile:#214859; --edge:#659ab1; --label:#c8edf8; }
.action-panel .raise { --tile:#57452a; --edge:#b38f51; --label:#f9deaa; }
.action-panel .allin { background:linear-gradient(150deg,#f3dbac,#c89d5d);border-color:#f4d1a1;color:#241a0f; }
.action-panel .b:not(:disabled):hover {filter:brightness(1.16);transform:translateY(-1px);}
.action-panel .b:not(:disabled):active {transform:translateY(1px);}
.action-panel .b:disabled {opacity:.5;cursor:default;box-shadow:none;}
.action-panel .b:focus-visible {outline:2px solid #b5ddf8;outline-offset:2px;}
</style>


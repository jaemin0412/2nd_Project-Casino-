<!-- src/three/rooms/holdem/HoldemGameView.vue -->
<script setup>
import HoldemRulesModal from './HoldemRulesModal.vue';
const showRules = ref(false);
import { computed, onMounted, ref } from 'vue';
import { isRedSuit } from './deckAndEval.js';
import { useHoldemEngine } from './useHoldemEngine.js';
import HoldemSeatCard from './HoldemSeatCard.vue';
import HoldemActionDock from './HoldemActionDock.vue';

const props = defineProps({ chipBalance: { type: Number, default: 0 } });
const emit = defineEmits(['settle', 'exit']);

const showHandGuide = ref(false);

const HAND_RANKINGS = [
  { rank: 1, cat: 8, name: '로열 스트레이트 플러시', desc: '같은 무늬의 A, K, Q, J, 10' },
  { rank: 2, cat: 8, name: '스트레이트 플러시', desc: '같은 무늬로 이어지는 연속된 5장' },
  { rank: 3, cat: 7, name: '포카드', desc: '동일한 숫자의 카드 4장' },
  { rank: 4, cat: 6, name: '풀하우스', desc: '트리플(3장) + 원페어(2장)' },
  { rank: 5, cat: 5, name: '플러시', desc: '숫자 순서와 무관하게 같은 무늬 5장' },
  { rank: 6, cat: 4, name: '스트레이트', desc: '무늬와 무관하게 이어지는 연속 5장 (A-2-3-4-5 포함)' },
  { rank: 7, cat: 3, name: '트리플', desc: '동일한 숫자의 카드 3장' },
  { rank: 8, cat: 2, name: '투페어', desc: '서로 다른 숫자 페어 2쌍' },
  { rank: 9, cat: 1, name: '원페어', desc: '동일한 숫자의 카드 2장' },
  { rank: 10, cat: 0, name: '하이카드', desc: '메이드 족보가 없을 때 가장 높은 카드' },
];

const {
  seats,
  communityCards,
  street,
  currentBet,
  activeTurnIdx,
  handNumber,
  isSettling,
  resultBanner,
  logs,
  thrownChips,
  potChipStacks,
  totalPot,
  humanSeat,
  callAmount,
  isHumanTurn,
  myHandEval,
  startHand,
  actHuman,
  cleanup,
} = useHoldemEngine(() => props.chipBalance, emit);

const leftBots = computed(() => seats.value.filter((s) => !s.isHuman).slice(0, 2));
const rightBots = computed(() => seats.value.filter((s) => !s.isHuman).slice(2, 4));

onMounted(() => {
  startHand();
});

function onExit() {
  cleanup();
  emit('exit');
}
</script>

<template>
  <div class="holdem-view">
    <header class="top">
      <div class="left">
        <span class="tag">HOLD'EM POKER</span>
        <span class="meta">HAND #{{ handNumber }} · {{ street }}</span>
      </div>
      <div class="right">
        <span class="bal">보유 칩: <strong>{{ Number(chipBalance || 0).toLocaleString() }}</strong></span>
        <button class="guide-btn" @click="showHandGuide = true">📖 족보 보기</button>
        <button class="rules-btn" @click="showRules = true">📜 게임 룰</button>
        <button class="exit" @click="onExit">✕ 나가기</button>
      </div>
    </header>

    <main class="stage">
      <div class="col">
        <HoldemSeatCard
          v-for="s in leftBots"
          :key="s.id"
          :seat="s"
          :is-turn="seats[activeTurnIdx]?.id === s.id"
          :reveal-cards="street === 'SHOWDOWN'"
        />
      </div>

      <section class="felt">
        <div class="pot-box">
          <div class="pot-row">
            <span class="pot-label">Total</span>
            <span class="pot-val">{{ totalPot.toLocaleString() }} 칩</span>
          </div>
          <div class="pot-row sub">
            <span class="pot-label">Call</span>
            <span class="pot-call">{{ currentBet.toLocaleString() }} 칩</span>
          </div>
        </div>

        <!-- HoldemGameView.vue의 .pot-chips-area 및 .thrown-chip-burst 교체 -->
      <div class="pot-chips-area">
        <!-- 수직 칩 타워 2개 -->
        <div class="tower-group">
          <div v-for="tIdx in 2" :key="tIdx" class="chip-tower">
            <span
              v-for="n in Math.min(9, Math.max(2, Math.floor(totalPot / 1500) + tIdx))"
              :key="n"
              class="tower-disc"
              :class="tIdx === 1 ? 'emerald' : 'crimson'"
              :style="{
                transform: `translateY(${-(n - 1) * 4}px)`,
                zIndex: n,
              }"
            />
          </div>
        </div>

        <!-- 원형 단가 칩 코인들 -->
        <div class="coin-cluster">
          <div class="chip-coin red" :title="`POT ${totalPot.toLocaleString()}`">
            <span>100</span>
          </div>
          <div class="chip-coin teal">
            <span>1K</span>
          </div>
          <div class="chip-coin dark">
            <span>10</span>
          </div>
          <div v-if="potChipStacks.length > 0" class="chip-coin gold">
            <span>+{{ potChipStacks.length }}</span>
          </div>
        </div>
      </div>

      <div
        v-for="tc in thrownChips"
        :key="tc.id"
        class="thrown-chip-burst"
        :class="[`from-${tc.fromSeatId}`, tc.kind.toLowerCase()]"
      >
        <span
          v-for="n in tc.chipCount"
          :key="n"
          class="burst-disc"
          :style="{
            '--dx': `${(n - (tc.chipCount + 1) / 2) * 14}px`,
            '--dy': `${-(n % 3) * 6}px`,
          }"
        />
        <span class="burst-label">
          {{ tc.kind === 'RAISE' ? '레이즈' : tc.kind === 'BLIND' ? '블라인드' : '콜' }} +{{ tc.amount.toLocaleString() }}
        </span>
      </div>

        <div class="comm">
          <div
            v-for="n in 5"
            :key="n"
            class="ccard"
            :class="{
              open: Boolean(communityCards[n - 1]),
              red: communityCards[n - 1] && isRedSuit(communityCards[n - 1].suit),
            }"
          >
            {{ communityCards[n - 1]?.label || '✦' }}
          </div>
        </div>

        <div v-if="resultBanner" class="banner">
          <div class="b-title">{{ resultBanner.title }}</div>
          <div class="b-sub">{{ resultBanner.subtitle }}</div>
          <div class="b-delta" :class="{ up: resultBanner.delta > 0, dn: resultBanner.delta < 0 }">
            {{ resultBanner.delta > 0 ? '+' : '' }}{{ Number(resultBanner.delta).toLocaleString() }} CHIPS
          </div>
          <button class="b-btn" :disabled="isSettling" @click="startHand">
            {{ isSettling ? '정산 중...' : '다음 핸드 시작' }}
          </button>
        </div>
      </section>

      <div class="col">
        <HoldemSeatCard
          v-for="s in rightBots"
          :key="s.id"
          :seat="s"
          :is-turn="seats[activeTurnIdx]?.id === s.id"
          :reveal-cards="street === 'SHOWDOWN'"
        />
      </div>
    </main>

    <HoldemActionDock
      :logs="logs"
      :seat="humanSeat"
      :hand-eval="myHandEval"
      :is-turn="isHumanTurn"
      :call-amount="callAmount"
      @action="actHuman"
    />

    <div v-if="showHandGuide" class="guide-backdrop" @click.self="showHandGuide = false">
      <div class="guide-modal">
        <div class="guide-head">
          <div>
            <h3>텍사스 홀덤 족보 순위</h3>
            <p v-if="myHandEval" class="guide-current">
              현재 내 족보: <strong>{{ myHandEval.name }}</strong>
            </p>
          </div>
          <button class="guide-close" @click="showHandGuide = false">✕ 닫기</button>
        </div>

        <div class="guide-list">
          <div
            v-for="item in HAND_RANKINGS"
            :key="item.rank"
            class="guide-item"
            :class="{ current: myHandEval && myHandEval.cat === item.cat && !(item.rank === 1 && myHandEval.name !== '로열 스트레이트 플러시') }"
          >
            <span class="g-rank">{{ item.rank }}위</span>
            <div class="g-body">
              <div class="g-name">{{ item.name }}</div>
              <div class="g-desc">{{ item.desc }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <HoldemRulesModal :visible="showRules" @close="showRules = false" />
  </div>
</template>

<style scoped>
.rules-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(56, 189, 248, 0.55);
  background: rgba(56, 189, 248, 0.15);
  color: #7dd3fc;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.rules-btn:hover {
  background: rgba(56, 189, 248, 0.25);
}
.holdem-view {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  z-index: 60;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 18px;
  color: #f8fafc;
  background: radial-gradient(circle at 50% 35%, #2b3548 0%, #171d29 65%, #0c0f16 100%);
}
.top {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(15, 20, 30, 0.92);
  border: 1px solid rgba(251, 191, 36, 0.35);
}
.left, .right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tag {
  padding: 4px 10px;
  border-radius: 6px;
  background: rgba(251, 191, 36, 0.18);
  border: 1px solid #fbbf24;
  color: #fde047;
  font-size: 13px;
  font-weight: 900;
}
.meta { font-size: 13px; color: #cbd5e1; }
.bal {
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(253, 224, 71, 0.35);
  font-size: 13px;
}
.bal strong { color: #fde047; }
.guide-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(251, 191, 36, 0.55);
  background: rgba(251, 191, 36, 0.16);
  color: #fde047;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.guide-btn:hover {
  background: rgba(251, 191, 36, 0.28);
}
.exit {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(248, 113, 113, 0.55);
  background: rgba(239, 68, 68, 0.18);
  color: #fecaca;
  font-weight: 700;
  cursor: pointer;
}
.stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 365px 1fr 365px;
  gap: 18px;
  align-items: center;
  max-width: 1560px;
  width: 100%;
  margin: 0 auto;
}
.col {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.felt {
  position: relative;
  min-height: 270px;
  max-height: 310px;
  border-radius: 130px;
  background: radial-gradient(ellipse at center, #29364a 0%, #1b2433 78%, #121824 100%);
  border: 5px solid rgba(251, 191, 36, 0.45);
  box-shadow: inset 0 0 36px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px 26px;
}
.pot-box {
  min-width: 220px;
  padding: 8px 16px;
  border-radius: 10px;
  background: rgba(10, 14, 22, 0.85);
  border: 1px solid rgba(251, 191, 36, 0.4);
  z-index: 2;
}
.pot-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  font-size: 14px;
  font-weight: 800;
}
.pot-row.sub {
  margin-top: 3px;
  font-size: 12px;
  color: #cbd5e1;
}
.pot-label { color: #94a3b8; }
.pot-val { color: #fde047; font-size: 16px; font-weight: 900; }
.pot-call { color: #7dd3fc; }

/* HoldemGameView.vue <style scoped> 안의 칩 스타일 */
.pot-chips-area {
  min-height: 58px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 18px;
  padding-top: 10px;
  z-index: 2;
}

.tower-group {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

.chip-tower {
  position: relative;
  width: 34px;
  height: 44px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.tower-disc {
  position: absolute;
  bottom: 0;
  width: 34px;
  height: 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.7),
    inset 0 1px 1px rgba(255, 255, 255, 0.45);
  background-image: repeating-linear-gradient(
    90deg,
    transparent 0px,
    transparent 5px,
    rgba(255, 255, 255, 0.75) 5px,
    rgba(255, 255, 255, 0.75) 7px
  );
}

.tower-disc.emerald {
  background-color: #15803d;
}

.tower-disc.crimson {
  background-color: #991b1b;
}

.coin-cluster {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 4px;
}

.chip-coin {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 900;
  color: #ffffff;
  border: 2px dashed rgba(255, 255, 255, 0.88);
  box-shadow:
    0 5px 12px rgba(0, 0, 0, 0.6),
    inset 0 0 0 3px rgba(0, 0, 0, 0.25);
}

.chip-coin.red {
  background: radial-gradient(circle at 35% 30%, #f87171, #b91c1c);
}

.chip-coin.teal {
  background: radial-gradient(circle at 35% 30%, #2dd4bf, #0f766e);
}

.chip-coin.dark {
  background: radial-gradient(circle at 35% 30%, #475569, #1e293b);
}

.chip-coin.gold {
  background: radial-gradient(circle at 35% 30%, #fde047, #ca8a04);
  color: #0f172a;
}

.thrown-chip-burst {
  position: absolute;
  left: 50%;
  top: 44%;
  z-index: 8;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: flyToCenter 0.65s cubic-bezier(0.2, 0.85, 0.3, 1) forwards;
}

.thrown-chip-burst.from-bot-1 { --sx: -260px; --sy: -90px; }
.thrown-chip-burst.from-bot-2 { --sx: -260px; --sy: 70px; }
.thrown-chip-burst.from-bot-3 { --sx: 260px; --sy: -90px; }
.thrown-chip-burst.from-bot-4 { --sx: 260px; --sy: 70px; }
.thrown-chip-burst.from-human { --sx: 0px; --sy: 190px; }

.burst-disc {
  position: absolute;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px dashed #ffffff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.6);
  background: radial-gradient(circle at 35% 30%, #fde047, #d97706);
  transform: translate(var(--dx, 0px), var(--dy, 0px));
}

.thrown-chip-burst.call .burst-disc {
  background: radial-gradient(circle at 35% 30%, #5eead4, #0f766e);
}

.burst-label {
  margin-top: 34px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid #fbbf24;
  color: #fde047;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}

@keyframes flyToCenter {
  0% {
    opacity: 1;
    transform: translate(var(--sx, 0px), var(--sy, 0px)) scale(0.85);
  }
  75% {
    opacity: 1;
    transform: translate(0px, 0px) scale(1.08);
  }
  100% {
    opacity: 0;
    transform: translate(0px, 0px) scale(0.9);
  }
}

.comm { display: flex; gap: 10px; z-index: 2; }
.ccard {
  width: 62px;
  height: 88px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.65);
  border: 1px dashed rgba(251, 191, 36, 0.35);
  display: grid;
  place-items: center;
  font-size: 20px;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.35);
}
.ccard.open { background: #f8fafc; color: #0f172a; border: 1px solid #cbd5e1; }
.ccard.open.red { color: #dc2626; }
.banner {
  position: absolute;
  inset: 10px;
  border-radius: 120px;
  background: rgba(8, 12, 18, 0.94);
  border: 1px solid #fbbf24;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  text-align: center;
  z-index: 10;
}
.b-title { font-size: 20px; font-weight: 900; color: #fde047; }
.b-sub { font-size: 13px; color: #e2e8f0; }
.b-delta { font-size: 17px; font-weight: 800; }
.b-delta.up { color: #86efac; }
.b-delta.dn { color: #fca5a5; }
.b-btn {
  margin-top: 6px;
  padding: 8px 18px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #f59e0b, #fde047);
  color: #0f172a;
  font-weight: 900;
  cursor: pointer;
}

.guide-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(4, 7, 12, 0.72);
  display: flex;
  justify-content: flex-end;
  padding: 18px;
}
.guide-modal {
  width: min(420px, 92vw);
  max-height: 100%;
  overflow-y: auto;
  border-radius: 16px;
  background: #101622;
  border: 1px solid rgba(251, 191, 36, 0.45);
  padding: 18px;
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.guide-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.guide-head h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
  color: #fde047;
}
.guide-current {
  margin: 6px 0 0;
  font-size: 12px;
  color: #cbd5e1;
}
.guide-current strong {
  color: #86efac;
}
.guide-close {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.guide-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.guide-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.16);
}
.guide-item.current {
  background: rgba(251, 191, 36, 0.14);
  border-color: #fde047;
}
.g-rank {
  min-width: 38px;
  font-size: 12px;
  font-weight: 900;
  color: #fbbf24;
}
.g-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.g-name {
  font-size: 13px;
  font-weight: 800;
  color: #f8fafc;
}
.g-desc {
  font-size: 11px;
  color: #94a3b8;
}
</style>
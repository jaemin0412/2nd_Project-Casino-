<template>
  <section class="seotda-room">
    <!-- 홀덤과 동일한 상단 바 -->
    <header class="room-header">
      <div class="header-left">
        <div class="title-col">
          <span class="room-badge">SEOTDA</span>
          <select
            class="mode-select"
            :value="mode"
            @change="$emit('change-mode', $event.target.value)"
          >
            <option value="holdem">텍사스 홀덤</option>
            <option value="sevencard">세븐 포커</option>
            <option value="seotda">섯다</option>
          </select>
        </div>
        <span class="meta-pill">ROUND {{ engine.roundNumber.value || 0 }}/2 · {{ engine.street.value }}</span>
        <span class="meta-pill">HAND #{{ engine.handNumber.value || 0 }}</span>
      </div>

      <div class="header-right">
        <select v-model.number="botCount" class="bot-select" @change="restartHand">
          <option :value="1">AI 1명</option>
          <option :value="2">AI 2명</option>
          <option :value="3">AI 3명</option>
          <option :value="4">AI 4명</option>
        </select>
        <span class="balance-pill">보유 칩: <strong>{{ Number(chipBalance || 0).toLocaleString() }}</strong></span>
        <button type="button" class="btn-ghost" @click="restartHand">새 핸드</button>
        <button type="button" class="btn-danger" @click="$emit('exit')">✕ 나가기</button>
      </div>
    </header>

    <!-- 홀덤과 동일한 3열 테이블 스테이지: 좌 2봇 | 중앙 초록 펠트 | 우 2봇 -->
    <main class="table-stage">
      <div class="col">
        <article
          v-for="seat in leftBots"
          :key="seat.id"
          class="seat-card"
          :class="{
            'is-active': engine.activeTurnIdx.value === seatIndex(seat.id),
            'is-folded': seat.folded,
            'is-empty': seat.isEmpty,
          }"
        >
          <div class="seat-top">
            <span class="avatar">{{ seat.avatar }}</span>
            <div>
              <div class="seat-name">{{ seat.name }}</div>
              <div class="seat-stack">{{ Number(seat.stack || 0).toLocaleString() }} 칩</div>
            </div>
            <span v-if="engine.dealerIdx.value === seatIndex(seat.id)" class="dealer-tag">선</span>
          </div>

          <div class="card-row">
            <template v-if="seat.cards?.length">
              <div
                v-for="(card, cIdx) in seat.cards"
                :key="`${seat.id}-${cIdx}`"
                class="hwatu-card"
                :class="{
                  'is-back': !isOpponentCardFaceUp(seat, cIdx),
                  'is-kwang': card.isKwang,
                }"
              >
                <template v-if="isOpponentCardFaceUp(seat, cIdx)">
                  <span class="hwatu-month">{{ card.month }}월</span>
                  <span class="hwatu-badge">{{ card.badge }}</span>
                </template>
                <template v-else>
                  <span class="back-mark">花</span>
                </template>
              </div>
            </template>
            <div v-else class="card-placeholder">대기</div>
          </div>

          <div class="seat-foot">
            <span class="action-text">{{ seat.lastAction }}</span>
            <span class="pot-text">{{ Number(seat.potContribution || 0).toLocaleString() }}</span>
          </div>
        </article>
      </div>

      <section class="felt-center">
        <div class="pot-box">
          <div class="pot-row"><span>Total</span><strong>{{ engine.totalPot.value.toLocaleString() }} 칩</strong></div>
          <div class="pot-row sub"><span>Call</span><strong>{{ engine.callAmount.value.toLocaleString() }} 칩</strong></div>
          <div class="pot-row sub"><span>현재 베팅</span><strong>{{ engine.currentBet.value.toLocaleString() }} 칩</strong></div>
        </div>

        <div class="rule-note">2장 섯다 · 광땡/땡/특수패(암행어사·땡잡이) · 라운드당 레이즈 최대 3회</div>

        <div v-if="engine.resultBanner.value" class="result-banner">
          <strong>{{ engine.resultBanner.value.title }}</strong>
          <span>{{ engine.resultBanner.value.subtitle }}</span>
        </div>
      </section>

      <div class="col">
        <article
          v-for="seat in rightBots"
          :key="seat.id"
          class="seat-card"
          :class="{
            'is-active': engine.activeTurnIdx.value === seatIndex(seat.id),
            'is-folded': seat.folded,
            'is-empty': seat.isEmpty,
          }"
        >
          <div class="seat-top">
            <span class="avatar">{{ seat.avatar }}</span>
            <div>
              <div class="seat-name">{{ seat.name }}</div>
              <div class="seat-stack">{{ Number(seat.stack || 0).toLocaleString() }} 칩</div>
            </div>
            <span v-if="engine.dealerIdx.value === seatIndex(seat.id)" class="dealer-tag">선</span>
          </div>

          <div class="card-row">
            <template v-if="seat.cards?.length">
              <div
                v-for="(card, cIdx) in seat.cards"
                :key="`${seat.id}-${cIdx}`"
                class="hwatu-card"
                :class="{
                  'is-back': !isOpponentCardFaceUp(seat, cIdx),
                  'is-kwang': card.isKwang,
                }"
              >
                <template v-if="isOpponentCardFaceUp(seat, cIdx)">
                  <span class="hwatu-month">{{ card.month }}월</span>
                  <span class="hwatu-badge">{{ card.badge }}</span>
                </template>
                <template v-else>
                  <span class="back-mark">花</span>
                </template>
              </div>
            </template>
            <div v-else class="card-placeholder">대기</div>
          </div>

          <div class="seat-foot">
            <span class="action-text">{{ seat.lastAction }}</span>
            <span class="pot-text">{{ Number(seat.potContribution || 0).toLocaleString() }}</span>
          </div>
        </article>
      </div>
    </main>

    <!-- 하단 독 -->
    <footer class="bottom-dock">
      <div class="log-box">
        <div v-for="(line, i) in engine.logs.value.slice(0, 5)" :key="i" class="log-line">{{ line }}</div>
      </div>

      <div class="my-hand-box">
        <div class="my-hand-head">
          <span>내 패 ({{ myCards.length }}장)</span>
          <strong v-if="engine.myHandEval.value" class="hand-rank">{{ engine.myHandEval.value.name }}</strong>
        </div>
        <div class="card-row">
          <div
            v-for="(card, cIdx) in myCards"
            :key="`me-${cIdx}`"
            class="hwatu-card lg"
            :class="{ 'is-kwang': card.isKwang }"
          >
            <span class="hwatu-month">{{ card.month }}월</span>
            <span class="hwatu-badge">{{ card.badge }}</span>
          </div>
        </div>
      </div>

      <div class="action-box">
        <button type="button" class="act fold" :disabled="!engine.isHumanTurn.value || engine.isSettling.value" @click="engine.actHuman('FOLD')">
          다이 (F)
        </button>
        <button
          type="button"
          class="act check"
          :disabled="!engine.isHumanTurn.value || engine.isSettling.value || engine.callAmount.value > 0"
          @click="engine.actHuman('CHECK')"
        >
          체크 (C)
        </button>
        <button type="button" class="act call" :disabled="!engine.isHumanTurn.value || engine.isSettling.value" @click="engine.actHuman('CALL')">
          콜 ({{ engine.callAmount.value.toLocaleString() }})
        </button>
        <button type="button" class="act raise" :disabled="!engine.isHumanTurn.value || engine.isSettling.value" @click="engine.actHuman('RAISE', 2)">
          2x 레이즈
        </button>
        <button type="button" class="act allin" :disabled="!engine.isHumanTurn.value || engine.isSettling.value" @click="engine.actHuman('RAISE', 'ALLIN')">
          ALL-IN
        </button>
      </div>
    </footer>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useSeotdaEngine } from './useSeotdaEngine';

const props = defineProps({
  chipBalance: { type: Number, default: 0 },
  mode: { type: String, default: 'seotda' },
});

const emit = defineEmits(['sync-balance', 'settle', 'change-mode', 'exit']);

const botCount = ref(4);
const engine = useSeotdaEngine(() => props.chipBalance, emit);

const opponentSeats = computed(() => engine.seats.value.filter((s) => !s.isHuman));
const leftBots = computed(() => opponentSeats.value.slice(0, 2));
const rightBots = computed(() => opponentSeats.value.slice(2, 4));
const myCards = computed(() => engine.humanSeat.value?.cards || []);

function seatIndex(id) {
  return engine.seats.value.findIndex((s) => s.id === id);
}

function isOpponentCardFaceUp(seat, cardIdx) {
  if (seat.isEmpty || seat.folded) return false;
  if (engine.street.value === 'SHOWDOWN') return true;
  return cardIdx === 1;
}

function restartHand() {
  engine.startHand(botCount.value);
}

function onKeyDown(e) {
  if (!engine.isHumanTurn.value || engine.isSettling.value) return;
  const tag = e.target?.tagName?.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
  const key = e.key.toLowerCase();
  if (key === 'f') engine.actHuman('FOLD');
  if (key === 'c') engine.actHuman(engine.callAmount.value > 0 ? 'CALL' : 'CHECK');
}

onMounted(() => {
  engine.startHand(botCount.value);
  window.addEventListener('keydown', onKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
  engine.cleanup();
});
</script>

<style scoped>
.seotda-room {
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
  /* 초록색 룸 배경 */
  background: radial-gradient(circle at 50% 35%, #1d4d3b 0%, #102b22 65%, #081712 100%);
}
.room-header, .bottom-dock {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(8, 22, 17, 0.92);
  border: 1px solid rgba(74, 222, 128, 0.35);
}
.header-left, .header-right, .action-box { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.title-col { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
.room-badge {
  padding: 3px 9px;
  border-radius: 6px;
  background: rgba(34, 197, 94, 0.2);
  border: 1px solid #4ade80;
  color: #86efac;
  font-size: 12px;
  font-weight: 900;
}
.mode-select, .bot-select {
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(7, 20, 15, 0.95);
  color: #bbf7d0;
  border: 1px solid rgba(74, 222, 128, 0.5);
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}
.meta-pill, .balance-pill {
  padding: 5px 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(134, 239, 172, 0.25);
  font-size: 13px;
}
.balance-pill strong { color: #86efac; }

.table-stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(340px, 1.1fr) minmax(360px, 0.95fr) minmax(340px, 1.1fr);
  gap: 16px;
  align-items: center;
  max-width: 1620px;
  width: 100%;
  margin: 0 auto;
}
.col { display: flex; flex-direction: column; gap: 16px; }
.seat-card {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(9, 25, 19, 0.9);
  border: 1px solid rgba(134, 239, 172, 0.22);
}
.seat-card.is-active { border-color: #4ade80; box-shadow: 0 0 0 1px #4ade80; }
.seat-top, .seat-foot, .pot-row, .my-hand-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pot-row.sub { margin-top: 3px; font-size: 12px; color: #d1fae5; }
.card-row { display: flex; gap: 8px; margin: 10px 0; min-height: 76px; align-items: center; }
.hwatu-card {
  width: 56px; height: 76px; border-radius: 8px;
  background: #fdf6e7; color: #1b1f24;
  border: 2px solid #b7791f;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  font-weight: 700;
}
.hwatu-card.lg { width: 68px; height: 92px; }
.hwatu-card.is-kwang { border-color: #e53e3e; }
.hwatu-card.is-back { background: linear-gradient(135deg, #1b5e3c, #0d3320); color: #86efac; border-color: #4ade80; }

.felt-center {
  min-height: 270px;
  border-radius: 120px;
  padding: 20px;
  /* 초록색 펠트 */
  background: radial-gradient(ellipse at center, #256d4c 0%, #174a33 75%, #0e2e20 100%);
  border: 5px solid rgba(74, 222, 128, 0.45);
  box-shadow: inset 0 0 36px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.pot-box {
  min-width: 230px;
  padding: 10px 16px;
  border-radius: 12px;
  background: rgba(6, 18, 13, 0.85);
  border: 1px solid rgba(74, 222, 128, 0.35);
}
.rule-note { font-size: 12px; color: #d1fae5; text-align: center; }
.result-banner {
  padding: 8px 14px;
  border-radius: 10px;
  background: rgba(74, 222, 128, 0.18);
  border: 1px solid #4ade80;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.log-box { width: 260px; font-size: 12px; color: #d1fae5; max-height: 92px; overflow: hidden; }
.hand-rank { color: #86efac; }
.act { padding: 10px 14px; border-radius: 10px; border: 0; font-weight: 700; cursor: pointer; }
.act:disabled { opacity: 0.4; cursor: not-allowed; }
.act.fold { background: #475569; color: #fff; }
.act.check { background: #0284c7; color: #fff; }
.act.call { background: #16a34a; color: #fff; }
.act.raise { background: #eab308; color: #0f172a; }
.act.allin { background: #dc2626; color: #fff; }
.btn-ghost, .btn-danger { padding: 6px 12px; border-radius: 8px; border: 0; font-weight: 700; cursor: pointer; }
.btn-ghost { background: #1e3a2f; color: #dcfce7; }
.btn-danger { background: #991b1b; color: #fee2e2; }
</style>
<!-- src/three/rooms/holdem/SeotdaGameView.vue -->
<template>
  <section class="seotda-room">
    <!-- 상단 바 -->
    <header class="room-header">
      <div class="header-left">
        <div class="title-col">
          <span class="room-badge">3장 섯다</span>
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
        <span class="meta-pill">1000냥 / 3장 섯다 · {{ stageLabel }} · HAND #{{ engine.handNumber.value || 0 }}</span>
      </div>

      <div class="header-right">
        <button type="button" class="btn-guide" @click="showRankModal = true">📖 족보 보기</button>
        <button type="button" class="btn-rules" @click="showRulesModal = true">📜 게임 룰</button>
        <select v-model.number="botCount" class="bot-select" @change="restartHand">
          <option :value="1">AI 1명</option>
          <option :value="2">AI 2명</option>
          <option :value="3">AI 3명</option>
          <option :value="4">AI 4명</option>
        </select>
        <span class="balance-pill">보유 칩: <strong>{{ Number(localBalance || 0).toLocaleString() }}</strong></span>
        <button type="button" class="btn-ghost" @click="restartHand">새 핸드</button>
        <button type="button" class="btn-danger" @click="$emit('exit')">✕ 나가기</button>
      </div>
    </header>

    <!-- 중앙 3열 테이블 스테이지 (여백 축소형) -->
    <main class="table-stage">
      <!-- 좌측 2봇 -->
      <div class="col">
        <article
          v-for="seat in leftBots"
          :key="seat.id"
          class="seat-card"
          :class="{
            'is-active': engine.activeTurnIdx.value === seatIndex(seat.id),
            'is-folded': seat.folded,
            'is-winner': isWinnerSeat(seat),
          }"
        >
          <div class="seat-side">
            <div class="seat-top">
              <span class="avatar">{{ seat.avatar }}</span>
              <div class="seat-meta">
                <div class="seat-name">{{ seat.name }}</div>
                <div class="seat-stack">{{ Number(seat.stack || 0).toLocaleString() }} 칩</div>
              </div>
              <span v-if="engine.dealerIdx.value === seatIndex(seat.id)" class="dealer-tag">선</span>
            </div>
            <div class="seat-foot">
              <span class="action-text">{{ seat.lastAction }}</span>
              <span v-if="seat.handLabel" class="hand-chip">{{ seat.handLabel }}</span>
              <span class="pot-text">{{ Number(seat.potContribution || 0).toLocaleString() }}</span>
            </div>
          </div>

          <div class="card-row">
            <template v-if="seat.cards?.length">
              <div
                v-for="(card, cIdx) in seat.cards"
                :key="`${seat.id}-${cIdx}`"
                class="hwatu-card"
                :class="{ 'is-back': !isOpponentCardFaceUp(seat, cIdx) }"
              >
                <template v-if="isOpponentCardFaceUp(seat, cIdx)">
                  <span class="month-pill sm">{{ card.month }}</span>
                  <span v-if="card.badge" class="kind-pill sm" :class="card.kind?.toLowerCase()">{{ card.badge }}</span>
                  <img
                    v-if="!brokenImgs[card.id]"
                    :src="getCardSrc(card)"
                    :alt="card.label"
                    @error="onImgError(card.id)"
                  />
                  <span v-else class="fallback-txt">{{ card.month }}월<br />{{ card.badge }}</span>
                </template>
                <template v-else>
                  <span class="back-mark">花</span>
                </template>
              </div>
            </template>
            <div v-else class="card-placeholder">선택중...</div>
          </div>
        </article>
      </div>

      <!-- 중앙 모포 + 지폐/칩 누적 더미 -->
      <section class="felt-center">
        <div class="pot-box">
          <div class="pot-row"><span>큰판</span><strong>{{ engine.totalPot.value.toLocaleString() }} 칩</strong></div>
          <div class="pot-row sub"><span>콜 비용</span><strong>{{ engine.callAmount.value.toLocaleString() }} 칩</strong></div>
          <div class="pot-row sub"><span>현재 베팅</span><strong>{{ engine.currentBet.value.toLocaleString() }} 칩</strong></div>
        </div>

        <div class="cash-pile-stage" aria-hidden="true">
          <div
            v-for="bundle in pileBundles"
            :key="bundle.id"
            class="pile-item"
            :class="bundle.type"
            :style="{
              '--tx': `${bundle.x}px`,
              '--ty': `${bundle.y}px`,
              '--rot': `${bundle.rot}deg`,
              zIndex: bundle.z,
            }"
          >
            <template v-if="bundle.type === 'bill'">
              <span class="bill-band" />
              <span class="bill-denom">{{ bundle.label }}</span>
            </template>
            <template v-else>
              <span class="pile-chip" :class="bundle.tier" />
            </template>
          </div>
        </div>

        <div
          v-for="tc in engine.thrownChips.value"
          :key="tc.id"
          class="thrown-chip-burst"
          :class="[`from-${tc.fromSeatId}`, tc.kind.toLowerCase()]"
        >
          <span class="fly-bill">₩</span>
          <span
            v-for="n in Math.min(4, tc.chipCount)"
            :key="n"
            class="burst-disc"
            :style="{
              '--dx': `${(n - 2.5) * 12}px`,
              '--dy': `${-(n % 2) * 6}px`,
            }"
          />
          <span class="burst-label">+{{ tc.amount.toLocaleString() }}</span>
        </div>

        <div class="rule-note">{{ stageLabel }} · 2장 1차 베팅 → 3장 중 2장 선택 → 최종 베팅</div>

        <div v-if="engine.resultBanner.value" class="result-banner gold-celebrate">
          <div class="win-badge">✦ ROUND WINNER · 축하합니다 ✦</div>
          <strong class="win-title">{{ engine.winnerShowcase.value?.winnerName || engine.resultBanner.value.title }}</strong>
          <span class="win-sub">{{ engine.resultBanner.value.subtitle }}</span>

          <div v-if="engine.winnerShowcase.value?.cards?.length" class="win-cards-row">
            <div
              v-for="(wc, wIdx) in engine.winnerShowcase.value.cards"
              :key="`win-${wc.id}-${wIdx}`"
              class="win-hwatu"
            >
              <span class="month-pill sm">{{ wc.month }}</span>
              <span v-if="wc.badge" class="kind-pill sm" :class="wc.kind?.toLowerCase()">{{ wc.badge }}</span>
              <img
                v-if="!brokenImgs[wc.id]"
                :src="getCardSrc(wc)"
                :alt="wc.label"
                @error="onImgError(wc.id)"
              />
              <span v-else class="fallback-txt">{{ wc.month }}월<br />{{ wc.badge }}</span>
            </div>
          </div>

          <div
            class="win-delta"
            :class="{ up: engine.resultBanner.value.delta > 0, dn: engine.resultBanner.value.delta < 0 }"
          >
            {{ engine.resultBanner.value.delta > 0 ? '+' : '' }}{{ Number(engine.resultBanner.value.delta).toLocaleString() }} CHIPS
          </div>

          <button type="button" class="btn-next" :disabled="engine.isSettling.value" @click="restartHand">
            {{ engine.isSettling.value ? '정산 중...' : '다음 핸드 시작' }}
          </button>
        </div>
      </section>

      <!-- 우측 2봇 -->
      <div class="col">
        <article
          v-for="seat in rightBots"
          :key="seat.id"
          class="seat-card"
          :class="{
            'is-active': engine.activeTurnIdx.value === seatIndex(seat.id),
            'is-folded': seat.folded,
            'is-winner': isWinnerSeat(seat),
          }"
        >
          <div class="seat-side">
            <div class="seat-top">
              <span class="avatar">{{ seat.avatar }}</span>
              <div class="seat-meta">
                <div class="seat-name">{{ seat.name }}</div>
                <div class="seat-stack">{{ Number(seat.stack || 0).toLocaleString() }} 칩</div>
              </div>
              <span v-if="engine.dealerIdx.value === seatIndex(seat.id)" class="dealer-tag">선</span>
            </div>
            <div class="seat-foot">
              <span class="action-text">{{ seat.lastAction }}</span>
              <span v-if="seat.handLabel" class="hand-chip">{{ seat.handLabel }}</span>
              <span class="pot-text">{{ Number(seat.potContribution || 0).toLocaleString() }}</span>
            </div>
          </div>

          <div class="card-row">
            <template v-if="seat.cards?.length">
              <div
                v-for="(card, cIdx) in seat.cards"
                :key="`${seat.id}-${cIdx}`"
                class="hwatu-card"
                :class="{ 'is-back': !isOpponentCardFaceUp(seat, cIdx) }"
              >
                <template v-if="isOpponentCardFaceUp(seat, cIdx)">
                  <span class="month-pill sm">{{ card.month }}</span>
                  <span v-if="card.badge" class="kind-pill sm" :class="card.kind?.toLowerCase()">{{ card.badge }}</span>
                  <img
                    v-if="!brokenImgs[card.id]"
                    :src="getCardSrc(card)"
                    :alt="card.label"
                    @error="onImgError(card.id)"
                  />
                  <span v-else class="fallback-txt">{{ card.month }}월<br />{{ card.badge }}</span>
                </template>
                <template v-else>
                  <span class="back-mark">花</span>
                </template>
              </div>
            </template>
            <div v-else class="card-placeholder">선택중...</div>
          </div>
        </article>
      </div>
    </main>

    <!-- 1단계: 3장 중 2장 선택 모달 -->
    <div v-if="engine.needsHandPick?.value" class="open-pick-backdrop">
      <div class="open-pick-modal">
        <h3>3장 중 승부에 쓸 2장을 선택해 주세요!</h3>
        <p class="pick-sub">선택한 2장으로 족보가 판정됩니다. ({{ draftPair.length }}/2)</p>
        <div class="pick-cards">
          <button
            v-for="(card, idx) in myCards"
            :key="card.id || idx"
            type="button"
            class="pick-card"
            :class="{ 'is-selected': draftPair.includes(idx) }"
            @click="toggleDraftPair(idx)"
          >
            <span class="month-pill">{{ card.month }}</span>
            <span v-if="card.badge" class="kind-pill" :class="card.kind?.toLowerCase()">{{ card.badge }}</span>
            <img
              v-if="!brokenImgs[card.id]"
              :src="getCardSrc(card)"
              :alt="card.label"
              @error="onImgError(card.id)"
            />
            <span v-else class="fallback-txt">{{ card.month }}월<br />{{ card.badge }}</span>
          </button>
        </div>
        <button type="button" class="btn-next" :disabled="draftPair.length !== 2" @click="submitDraftPair">
          2장 확정 (오픈패 고르기)
        </button>
      </div>
    </div>

    <!-- 2단계: 선택한 2장 중 오픈패 1장 선택 모달 -->
    <div v-if="engine.needsOpenPick?.value" class="open-pick-backdrop">
      <div class="open-pick-modal">
        <h3>보여줄 오픈패를 선택해 주세요!</h3>
        <p class="pick-sub">선택한 1장은 상대에게 공개됩니다.</p>
        <div class="pick-cards">
          <button
            v-for="(card, idx) in selectedPairCards"
            :key="card.id || idx"
            type="button"
            class="pick-card"
            @click="engine.selectOpenCard(idx)"
          >
            <span class="month-pill">{{ card.month }}</span>
            <span v-if="card.badge" class="kind-pill" :class="card.kind?.toLowerCase()">{{ card.badge }}</span>
            <img
              v-if="!brokenImgs[card.id]"
              :src="getCardSrc(card)"
              :alt="card.label"
              @error="onImgError(card.id)"
            />
            <span v-else class="fallback-txt">{{ card.month }}월<br />{{ card.badge }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 하단 독 (확대형) -->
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
            :class="{
              'is-open-pick': isSelectedPairCard(cIdx) && getSelectedPairIndex(cIdx) === engine.openCardIndex?.value,
              'is-dimmed': engine.pickedPairIndices?.value?.length === 2 && !isSelectedPairCard(cIdx),
            }"
          >
            <span class="month-pill">{{ card.month }}</span>
            <span v-if="card.badge" class="kind-pill" :class="card.kind?.toLowerCase()">{{ card.badge }}</span>
            <img
              v-if="!brokenImgs[card.id]"
              :src="getCardSrc(card)"
              :alt="card.label"
              @error="onImgError(card.id)"
            />
            <span v-else class="fallback-txt">{{ card.month }}월<br />{{ card.badge }}</span>
            <span
              v-if="isSelectedPairCard(cIdx) && getSelectedPairIndex(cIdx) === engine.openCardIndex?.value"
              class="open-tag"
            >
              오픈
            </span>
          </div>
        </div>
      </div>

      <div class="action-box">
        <button type="button" class="act fold" :disabled="!canAct" @click="onSeotdaAction('FOLD')">다이</button>
        <button type="button" class="act raise" :disabled="!canAct" @click="onSeotdaAction('DDANDANG')">따당</button>
        <button type="button" class="act call" :disabled="!canAct" @click="onSeotdaAction('HALF')">하프</button>
        <button type="button" class="act allin" :disabled="!canAct" @click="onSeotdaAction('RAISE', 'ALLIN')">올인</button>
      </div>
    </footer>

    <!-- 족보 보기 모달 -->
    <div v-if="showRankModal" class="modal-backdrop" @click.self="showRankModal = false">
      <div class="modal-card wide">
        <div class="modal-head">
          <h3>3장 섯다 족보 서열 (높은 순 → 낮은 순)</h3>
          <button type="button" class="modal-close" @click="showRankModal = false">✕ 닫기</button>
        </div>
        <div class="rank-table">
          <div v-for="row in SEOTDA_RANK_ROWS" :key="row.title" class="rank-row">
            <div class="rank-order">{{ row.order }}</div>
            <div class="rank-cards">
              <div v-for="id in row.cards" :key="id" class="mini-hwatu">
                <span class="month-pill sm">{{ parseMonthFromId(id) }}</span>
                <img :src="`${baseUrl}images/hwatu/${id}.jpg`" :alt="id" @error="onImgError(id)" />
              </div>
            </div>
            <div class="rank-meta">
              <strong>{{ row.title }}</strong>
              <span>{{ row.desc }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 게임 룰 모달 -->
    <div v-if="showRulesModal" class="modal-backdrop" @click.self="showRulesModal = false">
      <div class="modal-card wide">
        <div class="modal-head">
          <h3>3장 섯다 게임 룰</h3>
          <button type="button" class="modal-close" @click="showRulesModal = false">✕ 닫기</button>
        </div>
        <div class="rules-grid">
          <article v-for="step in SEOTDA_RULES_STEPS" :key="step.num" class="rule-step">
            <div class="rule-step-head">
              <span class="step-num">{{ step.num }}</span>
              <strong>{{ step.title }}</strong>
            </div>
            <p>{{ step.desc }}</p>
            <div class="rule-cards">
              <div v-for="id in step.cards" :key="id" class="mini-hwatu">
                <span class="month-pill sm">{{ parseMonthFromId(id) }}</span>
                <img :src="`${baseUrl}images/hwatu/${id}.jpg`" :alt="id" @error="onImgError(id)" />
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useSeotdaEngine } from './useSeotdaEngine';
import { gameSfx } from '../../../utils/gameSfx.js';

const props = defineProps({
  chipBalance: { type: Number, default: 0 },
  mode: { type: String, default: 'seotda' },
});

const emit = defineEmits(['sync-balance', 'settle', 'change-mode', 'exit']);

const botCount = ref(4);
const brokenImgs = reactive({});
const draftPair = ref([]);
const showRankModal = ref(false);
const showRulesModal = ref(false);
const localBalance = ref(Math.max(0, Number(props.chipBalance || 0)));
const baseUrl = import.meta.env.BASE_URL || '/';

watch(
  () => props.chipBalance,
  (val) => {
    localBalance.value = Math.max(0, Number(val || 0));
  },
  { immediate: true },
);

const SEOTDA_RANK_ROWS = [
  { order: '1위', title: '38광땡', desc: '최고 족보 · 모든 패를 제압', cards: ['3-kwang', '8-kwang'] },
  { order: '2위', title: '18광땡 / 13광땡', desc: '광땡 서열 · 암행어사에 견제 가능', cards: ['1-kwang', '8-kwang'] },
  { order: '3위', title: '땡 (장땡 ~ 1땡)', desc: '같은 월 2장 · 10월 장땡이 최상위', cards: ['10-yul', '10-tti'] },
  { order: '4위', title: '알리 (1+2)', desc: '끗 서열 최상위 조합', cards: ['1-tti', '2-tti'] },
  { order: '5위', title: '독사 (1+4)', desc: '1월과 4월 조합', cards: ['1-tti', '4-tti'] },
  { order: '6위', title: '구삥 (9+1)', desc: '9월과 1월 조합', cards: ['9-tti', '1-tti'] },
  { order: '7위', title: '장삥 (10+1)', desc: '10월과 1월 조합', cards: ['10-tti', '1-tti'] },
  { order: '8위', title: '장사 (10+4)', desc: '10월과 4월 조합', cards: ['10-tti', '4-tti'] },
  { order: '9위', title: '세륙 (4+6)', desc: '특수 조합 최하위', cards: ['4-tti', '6-tti'] },
  { order: '10위', title: '갑오(9끗) ~ 망통(0끗)', desc: '두 패 월 합계의 일의 자리', cards: ['9-yul', '10-yul'] },
  { order: '특수', title: '암행어사 / 땡잡이', desc: '4열+7열은 광땡 견제, 3광+7열은 땡 견제', cards: ['4-yul', '7-yul', '3-kwang'] },
];

const SEOTDA_RULES_STEPS = [
  { num: '01', title: '2장 배분 & 1차 베팅', desc: '기본 판돈(500) 후 2장을 받고 1차 베팅으로 판돈을 키웁니다.', cards: ['1-kwang', '3-kwang'] },
  { num: '02', title: '3장째 수령 & 2장 선택', desc: '1장을 추가해 총 3장 중 유리한 2장을 고르고 오픈패 1장을 공개합니다.', cards: ['7-yul', '10-yul', '8-kwang'] },
  { num: '03', title: '최종 베팅 & 쇼다운', desc: '최종 베팅 뒤 선택한 2장 조합으로 승자를 판정하고 정산합니다.', cards: ['4-yul', '7-yul'] },
];

const engine = useSeotdaEngine(
  () => localBalance.value,
  (eventName, payload) => {
    if (eventName === 'sync-balance') {
      const next = Math.max(0, Number(payload || 0));
      localBalance.value = next;
      emit('sync-balance', next);
      return;
    }
    emit(eventName, payload);
  },
);

const stageLabel = computed(() => {
  if (engine.street.value === 'BETTING_1') return '1차 베팅 (2장)';
  if (engine.street.value === 'PICK_PAIR') return '2장 선택 (3장 중)';
  if (engine.street.value === 'PICK_OPEN') return '오픈패 선택';
  if (engine.street.value === 'BETTING_FINAL') return '최종 베팅';
  if (engine.street.value === 'SHOWDOWN') return '쇼다운';
  return '대기';
});

const pileBundles = computed(() => {
  const stacks = engine.potChipStacks.value || [];
  const pot = Number(engine.totalPot.value || 0);
  if (pot <= 0 && stacks.length === 0) return [];
  const count = Math.min(28, Math.max(6, stacks.length * 2 + Math.floor(pot / 3500)));
  return Array.from({ length: count }, (_, i) => {
    const seed = (i + 1) * 37;
    const isBill = i % 3 !== 2;
    const x = ((seed * 19) % 176) - 88;
    const y = ((seed * 13) % 62) - 32 - Math.floor(i / 6) * 4;
    const rot = ((seed * 29) % 38) - 19;
    return {
      id: `pile-${i}`,
      type: isBill ? 'bill' : 'chip',
      tier: i % 2 === 0 ? 'gold' : 'crimson',
      label: pot >= 20000 ? '만' : '천',
      x,
      y,
      rot,
      z: i + 1,
    };
  });
});

const opponentSeats = computed(() => engine.seats.value.filter((s) => !s.isHuman));
const leftBots = computed(() => opponentSeats.value.slice(0, 2));
const rightBots = computed(() => opponentSeats.value.slice(2, 4));
const myCards = computed(() => engine.humanSeat.value?.cards || []);
const selectedPairCards = computed(() => engine.humanSeat.value?.selectedCards || []);
const canAct = computed(
  () =>
    engine.isHumanTurn.value &&
    !engine.isSettling.value &&
    !engine.needsHandPick?.value &&
    !engine.needsOpenPick?.value,
);

function onSeotdaAction(type, mult) {
  const normalized = String(type || '').toUpperCase();
  if (normalized === 'FOLD' || normalized === 'DIE') {
    gameSfx.action('DIE');
  } else if (normalized === 'HALF') {
    gameSfx.action('HALF');
  } else if (normalized === 'DDANDANG' || normalized === 'DOUBLE') {
    gameSfx.action('DOUBLE');
  } else if (normalized === 'RAISE' && mult === 'ALLIN') {
    gameSfx.action('ALL_IN');
  } else {
    gameSfx.action(normalized);
  }
  engine.actHuman(type, mult);
}

function parseMonthFromId(id = '') {
  return String(id).split('-')[0] || '?';
}
function getCardSrc(card) {
  return card?.img || `${baseUrl}images/hwatu/${card.id}.jpg`;
}
function seatIndex(id) {
  return engine.seats.value.findIndex((s) => s.id === id);
}
function isOpponentCardFaceUp(seat, cardIdx) {
  if (seat.isEmpty || seat.folded) return false;
  if (engine.street.value === 'SHOWDOWN') return true;
  return cardIdx === seat.openCardIdx;
}
function isWinnerSeat(seat) {
  const winIds = engine.winnerShowcase.value?.winnerIds;
  if (Array.isArray(winIds) && winIds.length > 0) return winIds.includes(seat.id);
  const winName = engine.winnerShowcase.value?.winnerName || '';
  return Boolean(winName && winName.includes(seat.name));
}
function isSelectedPairCard(cardIdx) {
  return (engine.pickedPairIndices?.value || []).includes(cardIdx);
}
function getSelectedPairIndex(cardIdx) {
  return (engine.pickedPairIndices?.value || []).indexOf(cardIdx);
}
function toggleDraftPair(idx) {
  const pos = draftPair.value.indexOf(idx);
  if (pos >= 0) {
    draftPair.value = draftPair.value.filter((i) => i !== idx);
    return;
  }
  draftPair.value = draftPair.value.length >= 2 ? [draftPair.value[1], idx] : [...draftPair.value, idx];
}
function submitDraftPair() {
  if (draftPair.value.length !== 2) return;
  engine.confirmPairSelection(draftPair.value);
  draftPair.value = [];
}
function onImgError(id) {
  if (id) brokenImgs[id] = true;
}
function restartHand() {
  draftPair.value = [];
  engine.startHand(botCount.value);
}
function handleKeydown(e) {
  if (e.key === 'Escape') {
    showRankModal.value = false;
    showRulesModal.value = false;
  }
}

onMounted(() => {
  engine.startHand(botCount.value);
  window.addEventListener('keydown', handleKeydown);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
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
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 8px;
  padding: 10px 14px;
  color: #f8fafc;
  background: radial-gradient(circle at 50% 35%, #2d6a4f 0%, #163829 65%, #0b1d15 100%);
}
.room-header,
.bottom-dock {
  flex-shrink: 0;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(10, 28, 20, 0.96);
  border: 1px solid rgba(74, 222, 128, 0.4);
}
.header-left,
.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.title-col {
  display: flex;
  align-items: center;
  gap: 6px;
}
.room-badge {
  padding: 4px 10px;
  border-radius: 6px;
  background: rgba(220, 38, 38, 0.3);
  border: 1px solid #f87171;
  color: #fecaca;
  font-size: 13px;
  font-weight: 900;
}
.mode-select,
.bot-select {
  padding: 5px 9px;
  border-radius: 7px;
  background: #0d2218;
  color: #bbf7d0;
  border: 1px solid rgba(74, 222, 128, 0.55);
  font-size: 12px;
  font-weight: 800;
}
.meta-pill,
.balance-pill {
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 13px;
  font-weight: 700;
}
.balance-pill strong {
  color: #fde047;
}

.table-stage {
  min-height: 0;
  height: 100%;
  display: grid;
  grid-template-columns: minmax(360px, 1.12fr) minmax(360px, 0.96fr) minmax(360px, 1.12fr);
  gap: 12px;
  align-items: stretch;
  max-width: 1860px;
  width: 100%;
  margin: 0 auto;
}
.col {
  min-height: 0;
  display: grid;
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.seat-card {
  min-height: 0;
  overflow: hidden;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(11, 31, 22, 0.94);
  border: 1.5px solid rgba(134, 239, 172, 0.3);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.seat-card.is-active {
  border-color: #fde047;
  box-shadow: 0 0 0 2px rgba(253, 224, 71, 0.45);
}
.seat-card.is-winner {
  border-color: #4ade80;
  box-shadow: 0 0 20px rgba(74, 222, 128, 0.5);
}
.seat-side {
  flex: 0 1 142px;
  min-width: 110px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.seat-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.avatar {
  font-size: 20px;
}
.seat-meta {
  flex: 1;
  min-width: 0;
}
.seat-name {
  font-size: 16px;
  font-weight: 900;
  color: #fff;
}
.seat-stack {
  font-size: 13px;
  color: #bbf7d0;
  font-weight: 700;
}
.dealer-tag {
  padding: 2px 7px;
  border-radius: 6px;
  background: #eab308;
  color: #0f172a;
  font-size: 11px;
  font-weight: 900;
}
.seat-foot {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #d1fae5;
}
.hand-chip {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(250, 204, 21, 0.22);
  border: 1px solid #fde047;
  color: #fde047;
  font-size: 11px;
  font-weight: 900;
}

.card-row {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  gap: 6px;
  align-items: center;
  flex-shrink: 0;
}
.hwatu-card,
.pick-card,
.win-hwatu,
.mini-hwatu {
  position: relative;
  overflow: hidden;
  background: #fffbeb;
}
.hwatu-card {
  border-radius: 8px;
  border: 2px solid #fde68a;
  display: grid;
  place-items: center;
}
.seat-card .hwatu-card {
  width: auto;
  height: clamp(68px, 11vh, 96px);
  aspect-ratio: 5 / 7;
  border-radius: 8px;
}
.seat-card .hwatu-card.is-back {
  font-size: 22px;
}
.hwatu-card.lg {
  width: auto;
  height: clamp(74px, 11.5vh, 100px);
  aspect-ratio: 5 / 7;
}
.hwatu-card.is-open-pick {
  border-color: #38bdf8;
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.65);
}
.hwatu-card.is-dimmed {
  opacity: 0.45;
}

@media (max-width: 1560px) {
  .table-stage {
    grid-template-columns: minmax(310px, 1.08fr) minmax(320px, 0.94fr) minmax(310px, 1.08fr);
  }
  .seat-side {
    flex: 0 1 118px;
    min-width: 96px;
  }
  .seat-card .hwatu-card {
    height: clamp(64px, 10vh, 88px);
  }
}

.month-pill {
  position: absolute;
  top: 4px;
  left: 4px;
  z-index: 4;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 6px;
  background: rgba(10, 15, 22, 0.9);
  border: 1px solid rgba(253, 224, 71, 0.9);
  color: #fde047;
  font-size: 13px;
  font-weight: 900;
  line-height: 20px;
  text-align: center;
  pointer-events: none;
}
.month-pill.sm {
  top: 3px;
  left: 3px;
  min-width: 18px;
  height: 18px;
  font-size: 11px;
  line-height: 16px;
}
.kind-pill {
  position: absolute;
  top: 4px;
  right: 4px;
  z-index: 4;
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 900;
  color: #fff;
  background: rgba(15, 23, 42, 0.85);
  pointer-events: none;
}
.kind-pill.sm {
  top: 3px;
  right: 3px;
  font-size: 10px;
  padding: 0 4px;
}
.kind-pill.kwang {
  background: rgba(220, 38, 38, 0.94);
}
.kind-pill.yul {
  background: rgba(217, 119, 6, 0.94);
}
.kind-pill.tti {
  background: rgba(2, 132, 199, 0.94);
}
.open-tag {
  position: absolute;
  bottom: 4px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(2, 132, 199, 0.95);
  color: #fff;
  font-size: 11px;
  font-weight: 900;
}
.hwatu-card img,
.pick-card img,
.win-hwatu img,
.mini-hwatu img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hwatu-card.is-back {
  background: repeating-linear-gradient(45deg, #b91c1c 0px, #b91c1c 7px, #991b1b 7px, #991b1b 14px);
  color: #fde68a;
  font-size: 22px;
  font-weight: 900;
}
.fallback-txt {
  color: #1f2937;
  font-size: 13px;
  font-weight: 900;
  text-align: center;
}

.felt-center {
  position: relative;
  min-height: 0;
  border-radius: 130px;
  padding: 20px 24px;
  background:
    repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.025) 0px, rgba(255, 255, 255, 0.025) 2px, transparent 2px, transparent 6px),
    repeating-linear-gradient(-45deg, rgba(0, 0, 0, 0.06) 0px, rgba(0, 0, 0, 0.06) 2px, transparent 2px, transparent 6px),
    radial-gradient(ellipse at center, #2f7d57 0%, #1d5339 72%, #113322 100%);
  border: 5px solid rgba(234, 179, 8, 0.58);
  box-shadow: inset 0 0 0 2px rgba(254, 240, 138, 0.25), inset 0 0 42px rgba(0, 0, 0, 0.62);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.pot-box {
  min-width: 260px;
  padding: 12px 18px;
  border-radius: 14px;
  background: rgba(8, 24, 17, 0.9);
  border: 1px solid rgba(74, 222, 128, 0.4);
  z-index: 2;
}
.pot-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 15px;
  font-weight: 800;
}
.pot-row strong {
  color: #fde047;
  font-size: 19px;
}
.pot-row.sub {
  margin-top: 3px;
  font-size: 13px;
  color: #d1fae5;
}
.pot-row.sub strong {
  font-size: 14px;
  color: #86efac;
}

.cash-pile-stage {
  position: relative;
  width: 290px;
  height: 138px;
  z-index: 2;
  pointer-events: none;
}
.pile-item {
  position: absolute;
  left: 50%;
  top: 56%;
  transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) rotate(var(--rot));
  transition: transform 0.25s ease-out;
}
.pile-item.bill {
  width: 68px;
  height: 34px;
  border-radius: 5px;
  background: linear-gradient(180deg, #f3efe2 0%, #dcd4be 55%, #b6ab8e 100%);
  border: 1px solid #6b5e42;
  box-shadow: 0 3px 0 #8a7f63, 0 6px 10px rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
}
.bill-band {
  width: 10px;
  height: 100%;
  background: linear-gradient(180deg, #d97706, #92400e);
}
.bill-denom {
  position: absolute;
  right: 7px;
  font-size: 11px;
  font-weight: 900;
  color: #3f3624;
}
.pile-chip {
  display: block;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 2px dashed #fffbeb;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.55);
}
.pile-chip.gold {
  background: radial-gradient(circle at 35% 30%, #fde047, #ca8a04);
}
.pile-chip.crimson {
  background: radial-gradient(circle at 35% 30%, #f87171, #b91c1c);
}

.thrown-chip-burst {
  position: absolute;
  left: 50%;
  top: 46%;
  z-index: 9;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: flyToCenter 0.65s cubic-bezier(0.2, 0.85, 0.3, 1) forwards;
}
.thrown-chip-burst.from-bot-1 { --sx: -280px; --sy: -95px; }
.thrown-chip-burst.from-bot-2 { --sx: -280px; --sy: 75px; }
.thrown-chip-burst.from-bot-3 { --sx: 280px; --sy: -95px; }
.thrown-chip-burst.from-bot-4 { --sx: 280px; --sy: 75px; }
.thrown-chip-burst.from-human { --sx: 0px; --sy: 200px; }
.fly-bill {
  position: relative;
  z-index: 2;
  width: 52px;
  height: 24px;
  border-radius: 4px;
  background: linear-gradient(180deg, #f8f5ea, #d5cbb0);
  border: 1px solid #5c4f35;
  color: #3b311e;
  font-size: 12px;
  font-weight: 900;
  display: grid;
  place-items: center;
}
.burst-disc {
  position: absolute;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px dashed #fff;
  background: radial-gradient(circle at 35% 30%, #fde047, #d97706);
  transform: translate(var(--dx, 0px), var(--dy, 0px));
}
.burst-label {
  margin-top: 34px;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid #fbbf24;
  color: #fde047;
  font-size: 12px;
  font-weight: 900;
  white-space: nowrap;
}
@keyframes flyToCenter {
  0% { opacity: 1; transform: translate(var(--sx, 0px), var(--sy, 0px)) scale(0.85); }
  75% { opacity: 1; transform: translate(0px, 0px) scale(1.08); }
  100% { opacity: 0; transform: translate(0px, 0px) scale(0.9); }
}

.rule-note {
  font-size: 13px;
  color: #d1fae5;
  font-weight: 700;
  text-align: center;
  z-index: 2;
}
.result-banner.gold-celebrate {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(480px, 92vw);
  z-index: 95;
  padding: 22px 26px;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(24, 19, 8, 0.98), rgba(10, 12, 18, 0.99));
  border: 2px solid #fde047;
  box-shadow: 0 0 38px rgba(253, 224, 71, 0.6), 0 24px 55px rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}
.win-badge {
  font-size: 12px;
  font-weight: 900;
  color: #fde047;
  letter-spacing: 0.7px;
}
.win-title {
  font-size: 22px;
  font-weight: 900;
  color: #fde047;
}
.win-sub {
  font-size: 13px;
  color: #e2e8f0;
}
.win-cards-row {
  display: flex;
  gap: 12px;
  margin: 4px 0;
}
.win-hwatu {
  width: 78px;
  height: 112px;
  border-radius: 9px;
  border: 2px solid #fde047;
}
.win-delta {
  font-size: 18px;
  font-weight: 900;
}
.win-delta.up {
  color: #86efac;
}
.win-delta.dn {
  color: #fca5a5;
}

.open-pick-backdrop {
  position: fixed;
  inset: 0;
  z-index: 85;
  background: rgba(0, 0, 0, 0.68);
  display: grid;
  place-items: center;
}
.open-pick-modal {
  padding: 24px 30px;
  border-radius: 18px;
  background: rgba(16, 32, 24, 0.98);
  border: 2px solid #fde047;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.open-pick-modal h3 {
  margin: 0;
  color: #fde047;
  font-size: 20px;
}
.pick-sub {
  margin: 0;
  font-size: 14px;
  color: #bbf7d0;
}
.pick-cards {
  display: flex;
  gap: 16px;
}
.pick-card {
  width: 122px;
  height: 174px;
  padding: 0;
  border-radius: 11px;
  border: 2.5px solid #fde68a;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.pick-card.is-selected {
  border-color: #38bdf8;
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.8);
  transform: translateY(-7px);
}

.log-box {
  width: 320px;
  flex-shrink: 0;
  font-size: 12px;
  color: #d1fae5;
  max-height: 104px;
  overflow: hidden;
  line-height: 1.45;
}
.my-hand-box {
  flex: 1;
  min-width: 0;
}
.my-hand-head {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 800;
}
.hand-rank {
  color: #fde047;
  font-size: 17px;
}
.action-box {
  flex-shrink: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(84px, 1fr));
  gap: 8px;
}
.act {
  padding: 12px 14px;
  border-radius: 11px;
  border: 0;
  font-weight: 900;
  font-size: 15px;
  white-space: nowrap;
  cursor: pointer;
}
.act:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.act.fold { background: #475569; color: #fff; }
.act.raise { background: #eab308; color: #0f172a; }
.act.call { background: #16a34a; color: #fff; }
.act.allin { background: #dc2626; color: #fff; }
.btn-guide,
.btn-rules,
.btn-ghost,
.btn-danger,
.btn-next,
.modal-close {
  padding: 7px 13px;
  border-radius: 8px;
  border: 0;
  font-weight: 800;
  font-size: 13px;
  cursor: pointer;
}
.btn-guide { background: rgba(250, 204, 21, 0.22); color: #fde047; border: 1px solid rgba(250, 204, 21, 0.55); }
.btn-rules { background: rgba(74, 222, 128, 0.2); color: #bbf7d0; border: 1px solid rgba(74, 222, 128, 0.5); }
.btn-ghost { background: #1e3a2f; color: #dcfce7; }
.btn-danger { background: #991b1b; color: #fee2e2; }
.btn-next { background: #fde047; color: #0f172a; padding: 10px 22px; font-size: 15px; }
.btn-next:disabled { opacity: 0.5; cursor: not-allowed; }
.modal-close { background: rgba(255, 255, 255, 0.12); color: #f8fafc; }

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(4, 10, 7, 0.82);
  display: grid;
  place-items: center;
  padding: 18px;
}
.modal-card.wide {
  width: min(840px, 95vw);
  max-height: 88vh;
  overflow: auto;
  border-radius: 16px;
  background: #0d2118;
  border: 1.5px solid rgba(250, 204, 21, 0.55);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.modal-head h3 {
  margin: 0;
  color: #fde047;
  font-size: 18px;
  font-weight: 900;
}
.rank-table {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rank-row {
  display: grid;
  grid-template-columns: 58px auto 1fr;
  align-items: center;
  gap: 14px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(134, 239, 172, 0.18);
}
.rank-order {
  font-weight: 900;
  color: #fde047;
  font-size: 13px;
}
.rank-cards,
.rule-cards {
  display: flex;
  gap: 6px;
}
.mini-hwatu {
  width: 44px;
  height: 64px;
  border-radius: 6px;
  border: 1.5px solid #fde68a;
}
.rank-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.rank-meta strong {
  font-size: 14px;
  color: #fff;
}
.rank-meta span {
  font-size: 12px;
  color: #bbf7d0;
}
.rules-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(180px, 1fr));
  gap: 12px;
}
.rule-step {
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(134, 239, 172, 0.22);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rule-step-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.step-num {
  padding: 2px 7px;
  border-radius: 6px;
  background: #eab308;
  color: #0f172a;
  font-weight: 900;
  font-size: 12px; 
}
.rule-step p {
  margin: 0;
  font-size: 12px;
  color: #e2e8f0;
  line-height: 1.45;
}
</style>
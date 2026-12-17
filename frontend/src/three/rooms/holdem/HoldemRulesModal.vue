<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
});
const emit = defineEmits(['close']);

const pageIndex = ref(0);

watch(
  () => props.visible,
  (open) => {
    if (open) pageIndex.value = 0;
  },
);

const pages = [
  {
    step: '1 / 4',
    badge: '기본 목표 & 진행 순서',
    title: '내 카드 2장 + 공용 카드 5장으로 최고의 5장 만들기',
    summary:
      '텍사스 홀덤은 나에게 주어진 카드 2장과 테이블 중앙에 깔리는 커뮤니티 카드 5장(총 7장) 중 가장 높은 족보의 5장을 만들어 팟(판돈)을 가져가는 게임입니다.',
    points: [
      '프리플랍(PREFLOP): 각자 2장의 카드를 받고 첫 번째 베팅을 진행합니다.',
      '플랍(FLOP): 중앙에 공용 카드 3장이 동시에 공개되고 두 번째 베팅을 합니다.',
      '턴(TURN): 4번째 공용 카드가 열리고 세 번째 베팅을 합니다.',
      '리버(RIVER): 마지막 5번째 공용 카드가 열리고 최종 베팅을 합니다.',
      '쇼다운(SHOWDOWN): 폴드하지 않고 남은 인원이 카드를 공개해 가장 높은 족보가 승리합니다.',
    ],
    example: null,
  },
  {
    step: '2 / 4',
    badge: '블라인드 & 베팅 버튼',
    title: '판돈을 키우는 블라인드와 4가지 행동',
    summary:
      '매 핸드 시작 전 딜러 왼쪽 두 좌석이 스몰 블라인드(SB 500)와 빅 블라인드(BB 1,000)를 먼저 내며 게임이 시작됩니다. 내 차례가 되면 아래 버튼 중 하나를 선택합니다.',
    points: [
      '폴드(FOLD): 이번 판을 포기하고 낸 칩을 접습니다. 내 핸드 영역이 회색으로 바뀝니다.',
      '체크(CHECK): 추가로 내야 할 콜 금액(0)이 없을 때 칩을 내지 않고 차례를 넘깁니다.',
      '콜(CALL): 현재 기준 베팅 금액만큼 칩을 내고 판에 계속 참여합니다.',
      '레이즈(RAISE 2x): 현재 베팅 기준보다 더 많은 칩을 올려 판을 키우고 상대에게 압박을 줍니다.',
    ],
    example: {
      title: '상황 예시 · 현재 콜 기준이 1,000 칩일 때',
      cards: ['Q♠', 'J♠'],
      board: ['10♠', '4♦', '2♣'],
      note: '플랍에서 스트레이트 드로우(K나 9가 오면 스트레이트)와 스페이드 플러시 드로우가 동시에 잡혔습니다. 콜(1,000)로 싸게 다음 카드를 보거나, 레이즈(2x)로 주도권을 잡을 수 있습니다.',
    },
  },
  {
    step: '3 / 4',
    badge: '족보 서열',
    title: '어떤 족보가 더 높을까? (위에서 아래로 강함)',
    summary:
      '두 명 이상이 끝까지 남으면 5장 조합의 족보 등급을 비교합니다. 등급이 같으면 더 높은 숫자(A > K > Q > J > 10 > 9... > 2)를 가진 쪽이 이깁니다.',
    points: [
      '1~2위 · 로열/스트레이트 플러시: 같은 무늬 5장이 연속으로 이어지는 최강 패(A-K-Q-J-10은 로열).',
      '3~4위 · 포카드 / 풀하우스: 같은 숫자 4장(포카드) 또는 트리플+원페어(풀하우스).',
      '5~6위 · 플러시 / 스트레이트: 같은 무늬 5장(플러시) 또는 연속 숫자 5장(스트레이트).',
      '7~10위 · 트리플 / 투페어 / 원페어 / 하이카드: 초보 실전에서 가장 자주 승부를 가르는 기본 족보.',
    ],
    example: null,
  },
  {
    step: '4 / 4',
    badge: '실전 따라잡기',
    title: '한 판 예시로 보는 승부 판단',
    summary:
      '초보자는 약한 카드로 무리하게 따라가기보다, 내 카드가 보드와 어떻게 연결되는지 보고 콜/레이즈/폴드를 결정하는 것이 핵심입니다.',
    points: [
      '내 패가 약하고 보드와도 맞지 않는데 상대 레이즈가 크다면 → 폴드(FOLD)로 손실을 줄입니다.',
      '원페어 이상이 만들어졌거나 강한 드로우가 있다면 → 콜(CALL) 또는 레이즈(RAISE)로 팟을 가져옵니다.',
      '리버까지 끝나 쇼다운이 되면 족보가 자동으로 계산되어 승자에게 TOTAL POT이 지급됩니다.',
    ],
    example: {
      title: '완성 예시 · A·K 투페어 승리 케이스',
      cards: ['A♠', 'K♠'],
      board: ['A♥', '7♣', '2♦', 'K♦', '9♠'],
      note: '내 카드 A♠, K♠가 보드의 A♥, K♦와 합쳐져 [A·K 투페어]가 완성되었습니다. 상대가 원페어(예: A 원페어)라면 내 투페어가 앞서므로 콜·레이즈로 팟을 노릴 수 있습니다.',
    },
  },
];

const currentPage = computed(() => pages[pageIndex.value] || pages[0]);

function prevPage() {
  if (pageIndex.value > 0) pageIndex.value -= 1;
}

function nextPage() {
  if (pageIndex.value < pages.length - 1) pageIndex.value += 1;
}
</script>

<template>
  <div v-if="visible" class="rules-backdrop" @click.self="emit('close')">
    <div class="rules-modal">
      <header class="rules-top">
        <div>
          <div class="rules-kicker">{{ currentPage.badge }} · {{ currentPage.step }}</div>
          <h3 class="rules-title">{{ currentPage.title }}</h3>
        </div>
        <button class="rules-close" @click="emit('close')">✕ 닫기</button>
      </header>

      <div class="rules-body">
        <p class="rules-summary">{{ currentPage.summary }}</p>

        <ul class="rules-list">
          <li v-for="(pt, idx) in currentPage.points" :key="idx">{{ pt }}</li>
        </ul>

        <div v-if="currentPage.example" class="example-box">
          <div class="ex-title">{{ currentPage.example.title }}</div>
          <div class="ex-cards-row">
            <div class="ex-group">
              <span class="ex-label">내 카드</span>
              <div class="ex-chips">
                <span v-for="c in currentPage.example.cards" :key="c" class="ex-card mine">{{ c }}</span>
              </div>
            </div>
            <div class="ex-group">
              <span class="ex-label">중앙 카드</span>
              <div class="ex-chips">
                <span v-for="c in currentPage.example.board" :key="c" class="ex-card comm">{{ c }}</span>
              </div>
            </div>
          </div>
          <p class="ex-note">{{ currentPage.example.note }}</p>
        </div>
      </div>

      <footer class="rules-footer">
        <div class="dots">
          <button
            v-for="(p, idx) in pages"
            :key="p.step"
            class="dot-btn"
            :class="{ active: idx === pageIndex }"
            @click="pageIndex = idx"
          >
            {{ idx + 1 }}
          </button>
        </div>

        <div class="pager-btns">
          <button class="pager-btn" :disabled="pageIndex === 0" @click="prevPage">← 이전 페이지</button>
          <button
            v-if="pageIndex < pages.length - 1"
            class="pager-btn primary"
            @click="nextPage"
          >
            다음 페이지 →
          </button>
          <button v-else class="pager-btn primary" @click="emit('close')">이해했어요 · 게임 계속</button>
        </div>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.rules-backdrop {
  position: fixed;
  inset: 0;
  z-index: 110;
  background: rgba(4, 7, 13, 0.78);
  display: grid;
  place-items: center;
  padding: 20px;
}

.rules-modal {
  width: min(680px, 95vw);
  max-height: 90vh;
  border-radius: 18px;
  background: linear-gradient(180deg, #151d2c 0%, #0e131e 100%);
  border: 1.5px solid rgba(251, 191, 36, 0.5);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #f8fafc;
}

.rules-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 18px 22px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.rules-kicker {
  font-size: 12px;
  font-weight: 800;
  color: #fbbf24;
  letter-spacing: 0.4px;
}

.rules-title {
  margin: 4px 0 0;
  font-size: 19px;
  font-weight: 900;
  color: #f8fafc;
}

.rules-close {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.rules-body {
  flex: 1;
  overflow-y: auto;
  padding: 18px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.rules-summary {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: #e2e8f0;
}

.rules-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
  line-height: 1.55;
  color: #cbd5e1;
}

.example-box {
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(56, 189, 248, 0.35);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ex-title {
  font-size: 13px;
  font-weight: 800;
  color: #7dd3fc;
}

.ex-cards-row {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
}

.ex-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ex-label {
  font-size: 11px;
  color: #94a3b8;
  font-weight: 700;
}

.ex-chips {
  display: flex;
  gap: 6px;
}

.ex-card {
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 900;
}

.ex-card.mine {
  background: #fde047;
  color: #0f172a;
}

.ex-card.comm {
  background: #f8fafc;
  color: #0f172a;
}

.ex-note {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: #cbd5e1;
}

.rules-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 22px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.dots {
  display: flex;
  gap: 6px;
}

.dot-btn {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.3);
  background: rgba(255, 255, 255, 0.05);
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}

.dot-btn.active {
  background: #fbbf24;
  border-color: #fbbf24;
  color: #0f172a;
}

.pager-btns {
  display: flex;
  gap: 8px;
}

.pager-btn {
  padding: 8px 14px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.07);
  color: #f8fafc;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}

.pager-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pager-btn.primary {
  border: none;
  background: linear-gradient(135deg, #f59e0b, #fde047);
  color: #0f172a;
}
</style>
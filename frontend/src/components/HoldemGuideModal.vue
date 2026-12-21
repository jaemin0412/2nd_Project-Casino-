<template>
  <Teleport to="body">
    <div v-if="open" class="hg-backdrop" @click.self="closeModal">
      <div class="hg-modal" role="dialog" aria-modal="true" aria-label="홀덤 · 섯다 안내서">
        <!-- 상단 헤더 -->
        <div class="hg-header">
          <div class="hg-title-wrap">
            <span class="hg-badge">CARD ROOM GUIDE</span>
            <h2 class="hg-title">홀덤 · 섯다 안내서</h2>
          </div>
          <div class="hg-page-indicator">{{ currentPage + 1 }} / {{ pages.length }}</div>
        </div>

        <!-- 상단 빠른 이동 탭 -->
        <div class="hg-tabs">
          <button
            v-for="(page, idx) in pages"
            :key="page.id"
            type="button"
            class="hg-tab"
            :class="{ active: currentPage === idx }"
            @click="currentPage = idx"
          >
            {{ page.tab }}
          </button>
        </div>

        <!-- 본문 (페이지별 콘텐츠) -->
        <div class="hg-body">
          <!-- 1페이지: 공간 및 조작 안내 -->
          <section v-if="currentPage === 0" class="hg-page">
            <h3 class="hg-section-title">1. 카드룸 구조 & 기본 조작</h3>
            <div class="hg-grid-2">
              <div class="hg-card hg-map-card">
                <div class="hg-map">
                  <div class="hg-map-zone top">금고 구역 (Storage Safe)</div>
                  <div class="hg-map-middle">
                    <div class="hg-map-zone holdem">
                      <div class="hg-zone-icon">♠ ♥</div>
                      <strong>텍사스 홀덤</strong>
                      <span>왼쪽 테이블</span>
                    </div>
                    <div class="hg-map-curtain">커튼</div>
                    <div class="hg-map-zone seotda">
                      <div class="hg-zone-icon">光</div>
                      <strong>3장 섯다</strong>
                      <span>오른쪽 안쪽</span>
                    </div>
                  </div>
                  <div class="hg-map-zone bottom">
                    정면 <strong>Card Room 문 (E)</strong> → 메인 로비 복귀
                  </div>
                </div>
              </div>

              <div class="hg-card">
                <ul class="hg-list">
                  <li><strong>왼쪽 테이블</strong>로 다가가 <code>E</code>키를 누르면 <strong>텍사스 홀덤</strong>(및 세븐포커)에 입장합니다.</li>
                  <li><strong>오른쪽 커튼 안쪽</strong> 섯다판에 다가가면 <strong>3장 섯다</strong>를 바로 시작할 수 있습니다.</li>
                  <li><strong>정면 Card Room 문</strong>에서 <code>E</code>키를 누르면 메인 로비로 돌아갑니다.</li>
                  <li>게임 중 <strong>하단 베팅 버튼</strong>을 클릭해 배팅하며, 음성·효과음으로 진행 상황을 바로 확인할 수 있습니다.</li>
                </ul>
                <div class="hg-keys">
                  <span class="hg-key"><kbd>WASD</kbd> 이동</span>
                  <span class="hg-key"><kbd>E</kbd> 입장 / 문 열기</span>
                  <span class="hg-key"><kbd>←</kbd><kbd>→</kbd> 페이지 넘김</span>
                  <span class="hg-key"><kbd>Esc</kbd> 닫기</span>
                </div>
              </div>
            </div>
          </section>

          <!-- 2페이지: 텍사스 홀덤 진행 흐름 -->
          <section v-else-if="currentPage === 1" class="hg-page">
            <h3 class="hg-section-title">2. 텍사스 홀덤 — 진행 흐름</h3>
            <p class="hg-desc">
              내 손패 <strong>2장(홀 카드)</strong>과 바닥의 공용 카드 <strong>5장(커뮤니티 카드)</strong> 중
              가장 강한 <strong>5장 조합</strong>을 만들어 승부하는 게임입니다.
            </p>

            <div class="hg-steps">
              <div class="hg-step">
                <span class="hg-step-no">STEP 1</span>
                <strong>프리플롭</strong>
                <div class="hg-mini-cards">
                  <span class="hg-pcard red">A♥</span>
                  <span class="hg-pcard">K♠</span>
                </div>
                <p>각자 비공개 카드 2장을 받고 1차 베팅</p>
              </div>
              <div class="hg-step">
                <span class="hg-step-no">STEP 2</span>
                <strong>플롭 (Flop)</strong>
                <div class="hg-mini-cards">
                  <span class="hg-pcard">Q♠</span>
                  <span class="hg-pcard red">J♥</span>
                  <span class="hg-pcard">10♦</span>
                </div>
                <p>바닥에 공용 카드 3장 오픈 후 2차 베팅</p>
              </div>
              <div class="hg-step">
                <span class="hg-step-no">STEP 3</span>
                <strong>턴 (Turn)</strong>
                <div class="hg-mini-cards">
                  <span class="hg-pcard">Q♠</span>
                  <span class="hg-pcard red">J♥</span>
                  <span class="hg-pcard">10♦</span>
                  <span class="hg-pcard">2♣</span>
                </div>
                <p>공용 카드 4번째 오픈 후 3차 베팅</p>
              </div>
              <div class="hg-step">
                <span class="hg-step-no">STEP 4</span>
                <strong>리버 & 쇼다운</strong>
                <div class="hg-mini-cards">
                  <span class="hg-pcard red">9♥</span>
                </div>
                <p>마지막 5번째 오픈 후 최종 베팅 & 패 공개</p>
              </div>
            </div>

            <div class="hg-action-grid">
              <div class="hg-action"><strong>체크 (Check)</strong><span>베팅 없이 다음 사람에게 차례 넘김</span></div>
              <div class="hg-action"><strong>콜 (Call)</strong><span>앞사람이 건 금액만큼 똑같이 베팅</span></div>
              <div class="hg-action"><strong>레이즈 (Raise)</strong><span>판돈을 키워 상대를 압박</span></div>
              <div class="hg-action"><strong>폴드 (Fold)</strong><span>이번 판을 포기하고 손실 최소화</span></div>
              <div class="hg-action"><strong>올인 (All-in)</strong><span>보유한 칩 전부를 승부에 투입</span></div>
            </div>
          </section>

          <!-- 3페이지: 텍사스 홀덤 족보 -->
          <section v-else-if="currentPage === 2" class="hg-page">
            <h3 class="hg-section-title">3. 텍사스 홀덤 — 족보 순위 (위에서 아래로 강함)</h3>
            <div class="hg-rank-grid">
              <div v-for="rank in holdemRanks" :key="rank.name" class="hg-rank-item">
                <div class="hg-rank-head">
                  <span class="hg-rank-no">{{ rank.no }}</span>
                  <strong>{{ rank.name }}</strong>
                </div>
                <div class="hg-rank-cards">
                  <span
                    v-for="(card, cIdx) in rank.cards"
                    :key="cIdx"
                    class="hg-pcard sm"
                    :class="{ red: card.includes('♥') || card.includes('♦') }"
                  >
                    {{ card }}
                  </span>
                </div>
                <p class="hg-rank-desc">{{ rank.desc }}</p>
              </div>
            </div>
          </section>

          <!-- 4페이지: 3장 섯다 진행 방법 -->
          <section v-else-if="currentPage === 3" class="hg-page">
            <h3 class="hg-section-title">4. 3장 섯다 — 진행 흐름</h3>
            <p class="hg-desc">
              화투패를 사용하는 본 프로젝트의 <strong>3장 섯다</strong>는 2장 베팅 후 3번째 패를 받아
              <strong>2장을 조합하고 1장을 상대에게 공개</strong>하는 심리전 게임입니다.
            </p>

            <div class="hg-seotda-flow">
              <div class="hg-card hg-flow-box">
                <span class="hg-step-no">ROUND 1</span>
                <strong>2장 지급 & 1차 베팅</strong>
                <div class="hg-hwatu-row">
                  <img :src="hwatuImg('3_gwang.jpg')" alt="3광" class="hg-hwatu" @error="onImgError" />
                  <img :src="hwatuImg('8_gwang.jpg')" alt="8광" class="hg-hwatu" @error="onImgError" />
                </div>
                <p>처음 받은 2장의 가능성을 보고 콜 / 하프 / 따당 / 다이 선택</p>
              </div>

              <div class="hg-arrow">→</div>

              <div class="hg-card hg-flow-box">
                <span class="hg-step-no">ROUND 2</span>
                <strong>3번째 패 지급 & 선택</strong>
                <div class="hg-hwatu-row">
                  <img :src="hwatuImg('3_gwang.jpg')" alt="3광" class="hg-hwatu" @error="onImgError" />
                  <img :src="hwatuImg('8_gwang.jpg')" alt="8광" class="hg-hwatu" @error="onImgError" />
                  <img :src="hwatuImg('1_gwang.jpg')" alt="1광" class="hg-hwatu open" @error="onImgError" />
                </div>
                <p>3장 중 <strong>내 족보로 쓸 2장</strong>을 고르고 나머지 <strong>1장은 공개</strong>합니다.</p>
              </div>

              <div class="hg-arrow">→</div>

              <div class="hg-card hg-flow-box">
                <span class="hg-step-no">SHOWDOWN</span>
                <strong>최종 베팅 & 패 오픈</strong>
                <div class="hg-hwatu-row">
                  <img :src="hwatuImg('1_gwang.jpg')" alt="1광" class="hg-hwatu" @error="onImgError" />
                  <img :src="hwatuImg('3_gwang.jpg')" alt="3광" class="hg-hwatu" @error="onImgError" />
                </div>
                <p>남은 참가자들이 최종 베팅 후 선택한 2장의 족보로 승자를 가립니다.</p>
              </div>
            </div>
          </section>

          <!-- 5페이지: 3장 섯다 족보 & 베팅 -->
          <section v-else-if="currentPage === 4" class="hg-page">
            <h3 class="hg-section-title">5. 3장 섯다 — 주요 족보 & 베팅 용어</h3>
            <div class="hg-grid-2">
              <div class="hg-card">
                <h4 class="hg-sub-title">대표 족보 (강한 순서)</h4>
                <ul class="hg-list compact">
                  <li><strong>삼팔광땡 (3광+8광)</strong> — 최강 족보</li>
                  <li><strong>일팔 / 일삼광땡</strong> — 1광+8광, 1광+3광</li>
                  <li><strong>장땡 ~ 삥땡</strong> — 같은 월(10~1) 두 장</li>
                  <li><strong>알리 (1+2) · 독사 (1+4) · 구삥 (1+9)</strong></li>
                  <li><strong>장삥 (1+10) · 장사 (4+10) · 세륙 (4+6)</strong></li>
                  <li><strong>갑오 (끝자리 9) ~ 1끗 · 망통 (끝자리 0)</strong></li>
                  <li><strong>특수:</strong> 땡잡이(3+7, 땡 잡음), 암행어사(4+7, 광땡 잡음), 구사(4+9, 재경기)</li>
                </ul>
              </div>

              <div class="hg-card">
                <h4 class="hg-sub-title">섯다 베팅 액션</h4>
                <div class="hg-action-stack">
                  <div class="hg-action"><strong>체크 / 콜</strong><span>판돈 추가 없이 넘기거나 앞 베팅 금액 맞춤</span></div>
                  <div class="hg-action"><strong>하프 (Half)</strong><span>현재 판돈(팟)의 50%를 추가로 베팅</span></div>
                  <div class="hg-action"><strong>따당 (Double)</strong><span>앞사람이 베팅한 금액의 2배를 베팅</span></div>
                  <div class="hg-action"><strong>다이 (Die)</strong><span>이번 판을 포기하고 물러남</span></div>
                  <div class="hg-action"><strong>올인 (All-in)</strong><span>남은 칩 전액을 걸고 끝까지 승부</span></div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- 하단 네비게이션 -->
        <div class="hg-footer">
          <button
            type="button"
            class="hg-btn"
            :disabled="currentPage === 0"
            @click="prevPage"
          >
            ← 이전
          </button>

          <div class="hg-dots">
            <button
              v-for="(page, idx) in pages"
              :key="page.id"
              type="button"
              class="hg-dot"
              :class="{ active: currentPage === idx }"
              :aria-label="`${idx + 1}페이지로 이동`"
              @click="currentPage = idx"
            />
          </div>

          <div class="hg-footer-right">
            <button
              v-if="currentPage < pages.length - 1"
              type="button"
              class="hg-btn primary"
              @click="nextPage"
            >
              다음 →
            </button>
            <button type="button" class="hg-btn" @click="closeModal">
              닫기 (Esc)
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
});

const emit = defineEmits(['close']);

const currentPage = ref(0);

const pages = [
  { id: 'overview', tab: '1. 구조·조작' },
  { id: 'holdem-flow', tab: '2. 홀덤 진행' },
  { id: 'holdem-rank', tab: '3. 홀덤 족보' },
  { id: 'seotda-flow', tab: '4. 섯다 진행' },
  { id: 'seotda-rank', tab: '5. 섯다 족보·베팅' },
];

const holdemRanks = [
  { no: 1, name: '로열 스트레이트 플러시', cards: ['A♠', 'K♠', 'Q♠', 'J♠', '10♠'], desc: '같은 무늬 A·K·Q·J·10' },
  { no: 2, name: '스트레이트 플러시', cards: ['9♥', '8♥', '7♥', '6♥', '5♥'], desc: '같은 무늬 연속 5장' },
  { no: 3, name: '포카드 (Four of a Kind)', cards: ['K♠', 'K♥', 'K♦', 'K♣', '3♠'], desc: '같은 숫자 4장' },
  { no: 4, name: '풀하우스 (Full House)', cards: ['Q♠', 'Q♥', 'Q♦', '7♣', '7♥'], desc: '트리플 + 원페어' },
  { no: 5, name: '플러시 (Flush)', cards: ['A♦', 'J♦', '8♦', '5♦', '2♦'], desc: '같은 무늬 5장' },
  { no: 6, name: '스트레이트 (Straight)', cards: ['8♣', '7♦', '6♠', '5♥', '4♣'], desc: '무늬 무관 연속 5장' },
  { no: 7, name: '트리플 / 투페어', cards: ['9♠', '9♥', '9♦', '4♣', '2♠'], desc: '같은 숫자 3장 (또는 2쌍)' },
  { no: 8, name: '원페어 / 하이카드', cards: ['A♣', 'A♥', 'K♦', '8♠', '3♣'], desc: '같은 숫자 1쌍 또는 높은 카드' },
];

function hwatuImg(fileName) {
  return `/images/hwatu/${fileName}`;
}

function onImgError(e) {
  // 이미지 파일명이 다를 경우 깨진 아이콘 대신 깔끔하게 숨김 처리
  e.target.style.display = 'none';
}

function prevPage() {
  if (currentPage.value > 0) currentPage.value -= 1;
}

function nextPage() {
  if (currentPage.value < pages.length - 1) currentPage.value += 1;
}

function closeModal() {
  emit('close');
}

function handleKeydown(e) {
  if (!props.open) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'ArrowRight') nextPage();
  if (e.key === 'ArrowLeft') prevPage();
}

onMounted(() => window.addEventListener('keydown', handleKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown));
</script>

<style scoped>
.hg-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(3, 12, 9, 0.72);
  backdrop-filter: blur(4px);
  padding: 20px;
}

.hg-modal {
  width: min(920px, 100%);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(160deg, #0d2b21 0%, #071b14 100%);
  border: 1px solid #d4af37;
  border-radius: 14px;
  color: #f3ead3;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
  overflow: hidden;
}

.hg-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px 12px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.25);
}

.hg-badge {
  display: inline-block;
  font-size: 11px;
  letter-spacing: 0.14em;
  color: #d4af37;
  margin-bottom: 2px;
}

.hg-title {
  margin: 0;
  font-size: 24px;
  color: #f8e3a1;
}

.hg-page-indicator {
  font-size: 13px;
  color: #d4af37;
  border: 1px solid rgba(212, 175, 55, 0.5);
  border-radius: 999px;
  padding: 4px 12px;
}

.hg-tabs {
  display: flex;
  gap: 8px;
  padding: 10px 24px;
  background: rgba(0, 0, 0, 0.22);
  overflow-x: auto;
}

.hg-tab {
  background: transparent;
  color: #cbbd98;
  border: 1px solid rgba(212, 175, 55, 0.25);
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}

.hg-tab.active {
  background: rgba(212, 175, 55, 0.22);
  color: #fff3cc;
  border-color: #d4af37;
  font-weight: 600;
}

.hg-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
}

.hg-section-title {
  margin: 0 0 12px;
  font-size: 18px;
  color: #f8e3a1;
}

.hg-desc {
  margin: 0 0 16px;
  color: #ddd2b8;
  font-size: 14px;
  line-height: 1.55;
}

.hg-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.hg-card {
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(212, 175, 55, 0.25);
  border-radius: 10px;
  padding: 16px;
}

.hg-map {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 13px;
  text-align: center;
}

.hg-map-zone {
  background: rgba(255, 255, 255, 0.05);
  border: 1px dashed rgba(212, 175, 55, 0.45);
  border-radius: 8px;
  padding: 10px;
}

.hg-map-middle {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 8px;
  align-items: stretch;
}

.hg-map-zone.holdem,
.hg-map-zone.seotda {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-style: solid;
  padding: 18px 8px;
}

.hg-zone-icon {
  font-size: 20px;
  color: #f8e3a1;
}

.hg-map-curtain {
  writing-mode: vertical-rl;
  background: #491724;
  border: 1px solid #d4af37;
  border-radius: 6px;
  padding: 8px 4px;
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hg-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 14px;
  line-height: 1.5;
}

.hg-list.compact {
  gap: 8px;
  font-size: 13px;
}

.hg-keys {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hg-key {
  font-size: 12px;
  color: #e5d8b7;
}

kbd {
  background: #1a3b30;
  border: 1px solid #d4af37;
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 11px;
  color: #fff3cc;
  margin-right: 4px;
}

.hg-steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.hg-step {
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(212, 175, 55, 0.25);
  border-radius: 10px;
  padding: 12px;
  text-align: center;
  font-size: 12px;
}

.hg-step-no {
  display: block;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: #d4af37;
  margin-bottom: 4px;
}

.hg-mini-cards {
  display: flex;
  justify-content: center;
  gap: 4px;
  margin: 10px 0;
  flex-wrap: wrap;
}

.hg-pcard {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 46px;
  background: #faf7f0;
  color: #18181b;
  border-radius: 5px;
  font-weight: 700;
  font-size: 13px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
}

.hg-pcard.sm {
  min-width: 30px;
  height: 40px;
  font-size: 11px;
}

.hg-pcard.red {
  color: #c81e1e;
}

.hg-action-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.hg-action-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hg-action {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 8px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

.hg-action strong {
  color: #f8e3a1;
}

.hg-rank-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.hg-rank-item {
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(212, 175, 55, 0.22);
  border-radius: 8px;
  padding: 10px 12px;
}

.hg-rank-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 13px;
}

.hg-rank-no {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #d4af37;
  color: #0b1c15;
  font-weight: 700;
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.hg-rank-cards {
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
}

.hg-rank-desc {
  margin: 0;
  font-size: 12px;
  color: #cfc3a5;
}

.hg-seotda-flow {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  gap: 10px;
  align-items: center;
}

.hg-flow-box {
  text-align: center;
  font-size: 13px;
}

.hg-hwatu-row {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin: 12px 0;
  min-height: 76px;
}

.hg-hwatu {
  width: 48px;
  height: 74px;
  object-fit: cover;
  border-radius: 5px;
  border: 1px solid #d4af37;
  background: #2b0f16;
}

.hg-hwatu.open {
  box-shadow: 0 0 0 2px #facc15;
}

.hg-arrow {
  font-size: 20px;
  color: #d4af37;
  font-weight: 700;
}

.hg-sub-title {
  margin: 0 0 10px;
  font-size: 15px;
  color: #f8e3a1;
}

.hg-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  border-top: 1px solid rgba(212, 175, 55, 0.25);
  background: rgba(0, 0, 0, 0.22);
}

.hg-footer-right {
  display: flex;
  gap: 8px;
}

.hg-btn {
  background: transparent;
  color: #f8e3a1;
  border: 1px solid #d4af37;
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 13px;
  cursor: pointer;
}

.hg-btn.primary {
  background: #d4af37;
  color: #0b1c15;
  font-weight: 700;
}

.hg-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.hg-dots {
  display: flex;
  gap: 8px;
}

.hg-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  border: 1px solid #d4af37;
  background: transparent;
  padding: 0;
  cursor: pointer;
}

.hg-dot.active {
  background: #d4af37;
}

@media (max-width: 768px) {
  .hg-grid-2,
  .hg-steps,
  .hg-rank-grid,
  .hg-action-grid,
  .hg-seotda-flow {
    grid-template-columns: 1fr;
  }
  .hg-arrow {
    display: none;
  }
}
</style>
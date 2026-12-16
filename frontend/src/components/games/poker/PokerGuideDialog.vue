<template>
  <div class="poker-guide-backdrop" @click.self="$emit('close')">
    <section role="dialog" aria-modal="true" aria-labelledby="pg-title" class="poker-guide">
      <button ref="closeButton" class="close" aria-label="포커 설명 닫기" @click="$emit('close')">
        닫기 (Esc)</button
      ><small>CASH-NO · THE EMERALD SOCIETY</small>
      <h2 id="pg-title">에메랄드 포커 안내</h2>
      <p>
        1명은 딜러 상대 솔로 모드, 2명 이상은 플레이어끼리 겨루는 텍사스 홀덤입니다. 진행 중인 판은
        유지하고 다음 판부터 모드를 바꿉니다.
      </p>
      <p>
        각자 2장, 공통 카드 5장 중 가장 좋은 5장을 만듭니다. 내 카드 0·1·2장 어느 조합도 가능합니다.
      </p>
      <section v-for="section in pokerGuideSections" :key="section.title">
        <h3>{{ section.title }}</h3>
        <p v-for="[label, detail] in section.rows" :key="label" class="guide-entry">
          <strong>{{ label }}</strong><span>{{ detail }}</span>
        </p>
      </section>
      <h3>포커 족보</h3>
      <div v-for="(h, i) in hands" :key="h[0]" class="rank">
        <b>{{ i + 1 }}. {{ h[0] }}</b
        ><span>{{ h[1] }}</span>
      </div>
      <p>
        A는 가장 높게 쓰거나 A·2·3·4·5의 낮은 스트레이트로 쓸 수 있습니다. 무늬에는 우열이 없고
        족보가 같으면 남은 높은 카드까지 비교합니다.
      </p>
      <p>올인 금액이 다르면 받을 수 있는 팟을 나눠 계산합니다.</p>
      <p>스몰 블라인드 100 · 빅 블라인드 200 · 판당 맡기는 스택은 최대 20,000칩입니다. 각 차례는 25초이며, 시간이 지나면 추가로 맞출 금액이 없을 때 체크, 있으면 폴드합니다. 사용하지 않은 스택은 판 종료 때 반환합니다.</p>
<p>조작은 블랙잭과 같습니다. 검지를 좌우로 움직여 메뉴를 고르고 주먹으로 선택하세요. 왼쪽 카드를 먼저 집고 엄지·검지를 벌려 천천히 확인합니다. V를 누르면 남은 카드가 부드럽게 함께 넘어갑니다. 첫 장을 확인한 뒤 오른쪽 카드를 선택하세요. 판돈 더 걸기는 별도 화면에서 금액을 고른 뒤 추가 칩을 확정합니다.</p>
<p class="foot">
        방 안의 좌석 조명은 착석 표시입니다. 트로피는 장식이며 실제 우승 기록을 표시하지 않습니다.
      </p>
      <button @click="$emit('close')">닫기 (Esc)</button>
    </section>
  </div>
</template>
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import '../../../three/common/roomGuideTheme.css';
import { pokerGuideSections } from '../../../three/games/poker/pokerGuide.js';
const emit = defineEmits(['close']);
const closeButton = ref(null);
const hands = [
  ['로열 스트레이트 플러시', '같은 무늬 A·K·Q·J·10'],
  ['스트레이트 플러시', '같은 무늬의 연속 5장'],
  ['포카드', '같은 숫자 4장'],
  ['풀 하우스', '같은 숫자 3장 + 다른 숫자 2장'],
  ['플러시', '같은 무늬 5장'],
  ['스트레이트', '연속 숫자 5장'],
  ['트리플', '같은 숫자 3장'],
  ['투 페어', '같은 숫자 두 쌍'],
  ['원 페어', '같은 숫자 한 쌍'],
  ['하이카드', '위 족보가 없으면 높은 카드 비교'],
];
const key = (e) => {
  if (e.code === 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
    emit('close');
  }
};
onMounted(() => {
  closeButton.value?.focus();
  window.addEventListener('keydown', key, true);
});
onBeforeUnmount(() => window.removeEventListener('keydown', key, true));
</script>
<style scoped>
.poker-guide-backdrop {
  position: fixed;
  inset: 0;
  z-index: 110;
  background: #020b08bb;
  display: grid;
  place-items: center;
  backdrop-filter: blur(5px);
}
.poker-guide {
  position: relative;
  width: min(720px, 86vw);
  max-height: 82vh;
  overflow: auto;
  border: 1px solid #c9ab69;
  border-radius: 16px;
  padding: 28px;
  color: #e6e7d6;
  box-shadow: 0 18px 100px #000b;
}
.poker-guide h2 {
  color: #e6ca8b;
}
.poker-guide p {
  font-size: 14px;
  line-height: 1.7;
}
.rank {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 9px;
  border-bottom: 1px solid #c5a45d25;
  font-size: 14px;
}
.rank b {
  color: #e5cc93;
}
.rank span {
  color: #becdc4;
}
.close {
  position: absolute;
  right: 15px;
  top: 12px;
  font-size: 14px;
}
.foot {
  color: #b5bfae;
  font-size: 12px !important;
}
@media (max-width: 600px) {
  .rank {
    display: grid;
    gap: 4px;
  }
  .poker-guide {
    padding: 20px;
  }
}
</style>

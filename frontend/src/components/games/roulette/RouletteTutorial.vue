<template>
  <section class="roulette-practice" aria-label="룰렛 튜토리얼">
    <template v-if="!mode">
      <h3>룰렛 연습 테이블</h3>
      <p>룰렛은 구슬이 멈출 칸을 맞히는 게임이에요. 숫자 하나나 빨강·검정처럼 여러 칸을 묶은 구역에 칩을 놓을 수 있어요. 0은 빨강·검정과 홀짝에 포함되지 않아요.</p>
      <p>연습 칩으로만 진행합니다. 실제 잔액은 바뀌지 않아요.</p>
      <div class="practice-modes">
        <button type="button" @click="start('mouse')">마우스로 연습</button>
        <button type="button" @click="start('camera')">카메라로 연습</button>
      </div>
    </template>
    <template v-else>
      <p v-if="!result">
        {{ mode === 'camera'
          ? '검지로 칸과 칩을 차례로 가리키세요. 손바닥을 보인 뒤 주먹으로 칩을 놓고, 검지를 아래로 내려 고정을 푼 뒤 BAT!를 가리키세요.'
          : '칸과 칩을 차례로 누른 뒤 칩 놓기를 누르세요. 다른 칸에도 걸 수 있고, 마지막에 BAT!를 누르면 됩니다.' }}
      </p>
      <RouletteBetting v-if="!result" :key="run" :state="boardState" practice :practice-camera="mode === 'camera'"
        :chip-balance="10000" :min-bet="100" @play="finish" />
      <template v-else>
        <RouletteTablePreview :sectors="sectors" :result="landed ? result : null" :playing="!landed" :winning-number="17" @landed="showResult" @unavailable="showResult" />
        <p v-if="!landed" role="status">딜러가 공을 굴렸어요. 어느 칸에 들어갈지 확인해 보세요.</p>
        <template v-if="landed">
        <p><strong>연습 결과 · 검정 17번</strong></p>
        <p>{{ result.isWin ? '맞혔어요! 적중한 칸의 배율로 연습 칩 ' + result.payout.toLocaleString() + '개를 돌려받아요.' : '이번에는 미적중이에요. 연습 결과는 실제 잔액에 반영되지 않아요.' }}</p>
        <p>잠시 뒤 연습 창이 닫힙니다.</p>
        </template>
      </template>
      <Teleport v-if="switchTarget" :to="switchTarget">
        <button type="button" class="guide-close" @click="start(mode === 'camera' ? 'mouse' : 'camera')">{{ mode === 'camera' ? '마우스로 연습' : '카메라로 다시 연습' }}</button>
      </Teleport>
    </template>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { CHIP_DENOMS } from '../../../games/common/chips.js';
import { WHEEL_NUMBERS, roulettePocketColor } from '../../../games/roulette/wheelNumbers.js';
import { useRouletteBetting } from '../../../composables/games/roulette/useRouletteBetting.js';
import RouletteBetting from './RouletteBetting.vue';
import RouletteTablePreview from './RouletteTablePreview.vue';

defineProps({ switchTarget: Object });
const emit = defineEmits(['complete']);
let closeTimer;
onBeforeUnmount(() => clearTimeout(closeTimer));
const mode = ref(null);
const result = ref(null);
const landed = ref(false);
const run = ref(0);
const boardState = { CHIP_DENOMS, ...useRouletteBetting({ props: { gameCode: 'ROULETTE' } }) };
const sectors = WHEEL_NUMBERS.map(num => ({ num, fill: roulettePocketColor(num) }));

function showResult() {
  if (landed.value) return;
  landed.value = true;
  closeTimer = setTimeout(() => emit('complete'), 3500);
}

function start(nextMode) {
  clearTimeout(closeTimer);
  mode.value = nextMode;
  result.value = null;
  landed.value = false;
  run.value++;
}

function finish({ bets }) {
  const multipliers = { NUM_17: 36, DOZEN_2: 3, BLACK: 2, ODD: 2, LOW: 2 };
  const payout = bets.reduce((sum, bet) => sum + bet.betAmount * (multipliers[bet.betOption] ?? 0), 0);
  result.value = { isWin: payout > 0, payout, parsed: { winningNumber: 17 } };
}
</script>

<style scoped>
.roulette-practice { display: grid; gap: 10px; }
.roulette-practice h3, .roulette-practice p { margin: 0; font-family: system-ui, "Malgun Gothic", sans-serif; }
.roulette-practice p { color: #edf2e9; font-size: 1rem; line-height: 1.65; }
.practice-modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.roulette-practice button { color: #f1dfb6; border: 1px solid #c2a97477; border-radius: 8px; background: #2d4034; padding: 10px 14px; cursor: pointer; }
</style>

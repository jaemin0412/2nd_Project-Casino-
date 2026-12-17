<template>
  <section class="tutorial">
    <template v-if="!mode">
      <h3>바카라 연습 테이블</h3>
      <p>딜러가 플레이어와 뱅커에 카드를 나눠요. 둘 중 9점에 가까운 쪽이 이기고, 점수가 같으면 타이예요. 첫 카드를 보고 어느 결과에 칩을 걸지 골라보세요.</p>
      <h3>어떻게 연습할까요?</h3>
      <p>연습용 칩으로 한 판을 진행합니다. 실제 베팅이나 잔액에는 반영되지 않습니다.</p>
      <div class="choices mode-choices">
        <button type="button" @click="start('mouse')">마우스로 연습</button>
        <button type="button" @click="start('camera')">카메라로 연습</button>
      </div>
    </template>
    <template v-else>
      <p>{{ mode === 'camera' ? '카메라 연습' : '마우스 연습' }} · {{ step + 1 }} / 4</p>
      <progress :value="step + 1" max="4" aria-label="튜토리얼 진행률" />
      <h3>{{ titles[step] }}</h3>
      <div class="practice-table" aria-label="바카라 연습 테이블">
        <div class="cards" aria-label="공개 카드">
          <div><small>PLAYER</small><span><b>4♣</b><b :class="{ covered: step < 3 }">{{ step === 3 ? '3♦' : '▧' }}</b></span><strong v-if="step === 3">7점</strong></div>
          <div><small>BANKER</small><span><b>6♠</b><b :class="{ covered: step < 3 }">{{ step === 3 ? '3♥' : '▧' }}</b></span><strong v-if="step === 3">9점</strong></div>
        </div>
        <div class="zones" aria-label="연습 베팅 구역">
          <button v-for="(zone, i) in zones" :key="zone" type="button" :disabled="step !== 1"
            :class="{ marked: step === 1 ? pick === i : step >= 2 && zoneIndex === i }"
            @click="confirmChoice(i)">
            <strong>{{ headers[i] }}</strong><small>{{ zone }}</small>
            <span v-if="step >= 2 && zoneIndex === i" class="placed-chip">{{ chips[chipIndex].toLocaleString() }}</span>
          </button>
        </div>
        <div v-if="step === 0" class="chip-tray" aria-label="연습 칩">
          <button v-for="(amount, i) in chips" :key="amount" type="button"
            :class="['shared-chip', 'chip-' + amount, { selected: pick === i }]"
            :aria-pressed="pick === i" @click="confirmChoice(i)">{{ amount.toLocaleString() }}</button>
        </div>
      </div>
      <template v-if="step < 2">
        <p>{{ step === 0 ? '딜러가 양쪽에 카드를 두 장씩 놓고 첫 장을 공개했어요. 먼저 걸고 싶은 칩을 고르세요.' : '플레이어와 뱅커 중 누가 9점에 더 가까울까요? 두 점수가 같다고 생각하면 타이를 고르세요.' }}</p>
        <p v-if="mode === 'camera'" role="status">{{ cameraStatus }}</p>

      </template>
      <template v-else-if="step === 2">
        <p>{{ zones[zoneIndex] }}에 연습 칩 {{ chips[chipIndex].toLocaleString() }}개를 놓았어요. 실전에서는 모두 완료하거나 최대 30초가 지나면 딜러가 다음 카드를 공개해요.</p>
        <p v-if="mode === 'camera' && cameraState === 'on'">검지와 중지로 V 모양을 만들고 잠깐 유지해 베팅을 확정하세요.</p>
        <button type="button" @click="step = 3">연습 베팅 완료 · 카드 공개</button>
      </template>
      <template v-else>
        <p>플레이어는 4 + 3 = 7점, 뱅커는 6 + 3 = 9점이에요. 뱅커 승리! 10점이 넘어가면 끝 한 자리만 세어요. 예를 들어 15는 5점이에요.</p>
        <p>A는 1점이고 10·J·Q·K는 0점이에요. 이 판은 뱅커가 두 장으로 9점이어서 셋째 카드를 뽑지 않아요.</p>
        <p>{{ zoneIndex === 2 ? '뱅커 적중! 원금을 포함해 ' + (chips[chipIndex] * 195 / 100).toLocaleString() + '칩을 돌려받아요.' : '이번 연습 판은 미적중이에요. 실제 잔액에는 변동이 없어요.' }}</p>
        <p>플레이어 적중은 2배, 뱅커 적중은 1.95배, 타이 적중은 9배예요. 무승부라면 플레이어와 뱅커에 건 칩은 원금을 돌려받아요.</p>
      </template>
      <div class="choices">
        <button v-if="mode === 'camera' && cameraState !== 'on'" type="button" :disabled="cameraBusy" @click="$emit('camera', true)">카메라 연결</button>
        <Teleport v-if="switchTarget" :to="switchTarget">
          <button type="button" class="mode-switch" @click="start(mode === 'camera' ? 'mouse' : 'camera')">
            {{ mode === 'camera' ? '마우스로 연습' : '카메라로 다시 연습' }}
          </button>
        </Teleport>
        <button v-if="step === 3" type="button" @click="start(null)">다시 하기</button>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import '../common/chipVisual.css';
import { IndexCommands } from '../../../three/games/baccarat/indexCommands.js';
import { CHIP_DENOMS } from '../../../games/common/chips.js';

const props = defineProps({ cameraState: String, cameraError: String, switchTarget: Object });
const emit = defineEmits(['camera']);
const chips = CHIP_DENOMS.map(({ value }) => value);
const zones = ['플레이어', '타이', '뱅커'];
const headers = ['PLAYER', 'TIE', 'BANKER'];
const titles = ['칩 고르기', '베팅할 곳 고르기', '베팅 확인하기', '결과 읽기'];
const gesture = new IndexCommands();
const mode = ref(null);
const step = ref(0);
const pick = ref(0);
const chipIndex = ref(0);
const zoneIndex = ref(0);
const cameraBusy = computed(() => ['permission', 'loading'].includes(props.cameraState));
const cameraStatus = computed(() => props.cameraState === 'on'
  ? '검지를 좌우로 움직여 고른 뒤, 손바닥을 보여주고 주먹을 쥐세요.'
  : props.cameraError || (cameraBusy.value ? '카메라 연결 중이에요. 권한 요청이 뜨면 허용하세요.' : '카메라 연결 버튼을 눌러주세요.'));

function start(nextMode) {
  mode.value = nextMode;
  step.value = 0;
  pick.value = 0;
  gesture.reset();
  emit('camera', nextMode === 'camera');
}

function confirmChoice(index) {
  if (step.value === 0) chipIndex.value = index;
  else zoneIndex.value = index;
  step.value++;
  pick.value = 0;
  gesture.reset();
}

function handFrame(data) {
  const now = performance.now();
  if (mode.value !== 'camera' || step.value >= 3 || document.hidden
      || data.points === undefined || now - data.timestamp > 450) return;
  const { command } = gesture.update({ ...data, now });
  if (step.value === 2) {
    if (command === 'confirm') step.value = 3;
    return;
  }
  if (command === 'grip') confirmChoice(pick.value);
  else if (command === 'left' || command === 'right') {
    const count = step.value === 0 ? chips.length : zones.length;
    pick.value = Math.max(0, Math.min(count - 1, pick.value + (command === 'right' ? 1 : -1)));
  }
}
defineExpose({ handFrame });
</script>

<style scoped>
.tutorial { display: grid; gap: 12px; }
.tutorial p { color: #edf2e9; font: 400 clamp(.95rem, 1.9vw, 1.0625rem)/1.65 system-ui, "Malgun Gothic", sans-serif; word-break: keep-all; overflow-wrap: break-word; }
.tutorial h3 { color: #f6dfab; font: 700 clamp(1.1rem, 2.8vw, 1.35rem)/1.4 system-ui, "Malgun Gothic", sans-serif; }
.tutorial h3, .tutorial p { margin: 0; }
progress { width: 100%; accent-color: #78cc9d; }
.choices, .cards { display: flex; gap: 8px; flex-wrap: wrap; }
.mode-choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mode-choices button { min-height: 44px; }
@media (max-width: 420px) { .mode-choices { grid-template-columns: 1fr; } }
.cards > div { flex: 1 1 130px; display: flex; align-items: center; gap: 8px; padding: 10px; border: 1px solid #9db79755; border-radius: 9px; }
.cards small { margin-right: auto; }
.cards b { background: #f5ebd3; color: #1a3026; padding: 4px 8px; border-radius: 4px; }
button { cursor: pointer; border: 1px solid #c2a97477; border-radius: 8px; background: #2d4034; color: #f1dfb6; padding: 8px 12px; }
button[aria-pressed="true"] { border-color: #a1dfb6; background: #38664a; }
button.mode-switch { min-height: 40px; background: #294638; color: #f4f0df; }
button:focus-visible { outline: 2px solid #ead6a6; outline-offset: 2px; }
 .practice-table {
  display: grid;
  gap: 12px;
  padding: clamp(10px, 3vw, 20px);
  border: 3px double #c8ab6d;
  border-radius: 28px 28px 44px 44px;
  color: #f3dfaa;
  background: radial-gradient(ellipse at top, #316d55, #153f32 70%);
  box-shadow: inset 0 0 28px #071d18a8;
}
.practice-table .cards { justify-content: center; }
.practice-table .cards > div { display: grid; flex: 0 1 120px; justify-items: center; border: 0; padding: 0; }
.practice-table .cards small { margin: 0; }
.practice-table .cards span { display: flex; gap: 5px; }
.practice-table .cards b { min-width: 26px; min-height: 34px; box-sizing: border-box; padding: 6px; }
.practice-table .cards b.covered { color: #f3d59e; background: #863a3b; }
.zones { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 6px; }
.zones button { display: grid; justify-items: center; gap: 3px; min-width: 0; padding-inline: 3px; }
.zones button:first-child { background: #642f38; }
.zones button:last-child { background: #274866; }
.zones .marked { box-shadow: inset 0 0 0 2px #edcb85; }
.placed-chip { padding: 1px 8px; border: 1px solid #fae5ac; border-radius: 20px; background: #996b2a; }
.chip-tray { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.chip-tray .shared-chip { width: clamp(36px, 8vw, 52px); height: clamp(36px, 8vw, 52px); padding: 0; }
</style>

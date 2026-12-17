<template>
  <section class="dice-tutorial">
    <template v-if="!mode">
      <h3>다이스 연습 테이블</h3>
      <p>식보는 세 주사위의 합이나 같은 눈을, 척어럭은 고른 숫자가 나오는지 맞혀요. 크랩스는 주사위를 던지는 슈터의 성공이나 실패를 맞히는 게임이에요.</p>
      <p>연습용 칩으로 한 판을 진행합니다. 실제 계정 잔액에는 반영되지 않습니다.</p>
      <div class="modes">
        <button type="button" @click="start('mouse')">마우스로 연습</button>
        <button type="button" @click="start('camera')">카메라로 연습</button>
      </div>
    </template>
    <template v-else>
      <p>{{ mode === 'camera' ? '카메라 연습' : '마우스 연습' }} · {{ step + 1 }} / 4</p>
      <progress :value="step + 1" max="4" aria-label="튜토리얼 진행률" />
      <div class="practice-stage" aria-hidden="true"><div ref="stageHost" class="practice-scene"></div><span>EMERALD DICE CLUB</span></div>
      <section class="practice-felt">
        <h3>{{ titles[step] }}</h3>
        <p>{{ description }}</p>
        <div v-if="step < 3" class="practice-options" :class="{ 'game-card-grid': step === 0, 'practice-chips': step === 1 }">
          <button v-for="(option, i) in options" :key="option.id" type="button"
            :class="step === 1 ? ['shared-chip', 'chip-' + option.id] : null"
            :aria-pressed="focused === i" @click="choose(i)">
            <span v-if="option.dice" class="card-dice" aria-hidden="true">
              <span v-for="(face, index) in option.dice" :key="index" class="practice-die"><i v-for="pip in pips[face]" :key="pip" :style="{ gridArea: pip }"></i></span>
            </span>
            <strong>{{ option.label }}</strong><small v-if="option.hint">{{ option.hint }}</small>
          </button>
        </div>
        <p v-else-if="rolling" role="status">주사위를 굴리는 중…</p>
        <template v-else>
          <div class="practice-dice" :aria-label="'주사위 결과 ' + sample.join(', ')">
            <span v-for="(die, i) in sample" :key="i" class="practice-die" :style="{ '--delay': i * 160 + 'ms' }">
              <i v-for="pip in pips[die]" :key="pip" :style="{ gridArea: pip }"></i>
            </span>
          </div>
          <p role="status"><strong>{{ payout ? '적중' : '미적중' }}</strong> · 내 선택 {{ selectedChoice }} · 지급 {{ payout.toLocaleString() }} 연습 칩</p>
          <button type="button" @click="start(mode)">한 번 더 연습</button>
        </template>
      </section>
      <div v-if="mode === 'camera' && step < 3" class="camera-feedback" role="status">
        <strong>{{ trackingStatus }}</strong>
        <small>검지 좌우로 이동 · 주먹으로 선택<span v-if="step === 1"> · V로 게임 다시 선택</span></small>
        <button v-if="['off', 'error'].includes(cameraStatus)" type="button" @click="connectCamera">카메라 다시 연결</button>
      </div>
      <Teleport v-if="switchTarget" :to="switchTarget">
        <button type="button" class="guide-close" @click="start(mode === 'camera' ? 'mouse' : 'camera')">{{ mode === 'camera' ? '마우스로 연습' : '카메라로 다시 연습' }}</button>
      </Teleport>
    </template>
    <video ref="video" class="practice-camera" :class="{ visible: mode === 'camera' && cameraStatus === 'on' }"
      autoplay muted playsinline aria-hidden="true" />
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { createDiceStage } from '../../../three/games/dice/diceStage.js';
import { games, pips } from '../../../games/dice/guide.js';
import { CHIP_DENOMS } from '../../../games/common/chips.js';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { DiceMenuGesture } from '../../../three/games/dice/diceMenuGesture.js';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
import '../common/chipVisual.css';

defineProps({ switchTarget: Object });
const mode = ref(null), step = ref(0), focused = ref(0);
const game = ref(games[0]), amount = ref(100), choice = ref('');
const cameraStatus = ref('off'), cameraError = ref(''), video = ref(null);
const leftHand = useGameCameraSetting('dice', 'swapHand', false);
const gesture = new DiceMenuGesture();
const titles = ['어떤 게임을 할까요?', '칩을 골라요', '어느 결과에 걸까요?', '결과를 확인해요'];
const samples = { SIC_BO: [1, 2, 3], CHUCK: [4, 4, 2], CRAPS: [3, 4] };
let camera, stage, rollTimer;
const stageHost = ref(null), rolling = ref(false), handSeen = ref(false), handPose = ref('');
const trackingStatus = computed(() => {
  if (cameraError.value) return cameraError.value;
  if (cameraStatus.value === 'permission') return '브라우저에서 카메라를 허용해 주세요.';
  if (cameraStatus.value === 'loading') return '손 인식 준비 중…';
  if (cameraStatus.value !== 'on') return '카메라 대기 중';
  if (!handSeen.value) return '손 전체를 카메라 화면 안에 넣어 주세요.';
  return { index: '검지 인식 중', fist: '주먹 인식 중', palm: '손바닥 인식 중', v: 'V 손짓 인식 중' }[handPose.value] || '손 인식 중';
});
watch(stageHost, (host) => {
  stage?.dispose();
  stage = null;
  if (!host) return;
  try { stage = createDiceStage(host); } catch { /* Illustrated controls remain usable. */ }
  syncStage();
});
function syncStage() {
  stage?.sync({
    game: game.value.id,
    phase: rolling.value ? 'ROLL' : step.value === 3 ? 'RESULT' : 'BETTING',
    dice: step.value === 3 && !rolling.value ? sample.value : [],
  });
}

const description = computed(() => [
  '세 가지 게임 중 하나를 골라보세요.',
  game.value.question,
  game.value.example,
  { SIC_BO: '1 + 2 + 3 = 6이라서 작음이에요.', CHUCK: '4가 두 번, 2가 한 번 나왔어요.', CRAPS: '첫 굴림에서 7이 나와 슈터가 성공했어요.' }[game.value.id],
][step.value]);
const options = computed(() => {
  if (step.value === 0) return games.map(item => ({ id: item.id, label: item.title, hint: item.english, dice: samples[item.id] }));
  if (step.value === 1) return CHIP_DENOMS.map(chip => ({ id: chip.value, label: chip.value.toLocaleString() }));
  return game.value.choices.map(([id, label]) => ({ id, label }));
});
const sample = computed(() => samples[game.value.id]);
const selectedChoice = computed(() => game.value.choices.find(([id]) => id === choice.value)?.[1]);
const payout = computed(() => {
  if (game.value.id === 'CHUCK') {
    const matches = sample.value.filter(die => die === Number(choice.value)).length;
    return matches ? (matches + 1) * amount.value : 0;
  }
  return choice.value === (game.value.id === 'CRAPS' ? 'PASS' : 'SMALL') ? amount.value * 2 : 0;
});

async function start(nextMode) {
  clearTimeout(rollTimer);
  rolling.value = false;
  mode.value = nextMode;
  step.value = focused.value = 0;
  gesture.block();
  if (nextMode !== 'camera') camera?.stop();
  await nextTick();
  syncStage();
  if (mode.value === 'camera') connectCamera();
}

function choose(index) {
  if (step.value >= 3) return;
  const option = options.value[index];
  if (!option) return;
  if (step.value === 0) game.value = games[index];
  else if (step.value === 1) amount.value = option.id;
  else choice.value = option.id;
  step.value++;
  focused.value = 0;
  gesture.block();
  if (step.value === 3) {
    camera?.stop();
    rolling.value = true;
    rollTimer = setTimeout(() => { rolling.value = false; syncStage(); }, 850);
  }
  syncStage();
}

function connectCamera() {
  if (['permission', 'loading', 'on'].includes(cameraStatus.value)) return;
  cameraError.value = '';
  camera ??= new HandCamera(video.value, {
    handsOnly: true,
    onState: status => { cameraStatus.value = status; if (status !== 'on') { handSeen.value = false; handPose.value = ''; } },
    onError: message => { cameraError.value = message; },
    onResult: frame => {
      if (frame.points === undefined || step.value >= 3) return;
      handSeen.value = !!frame.points;
      const input = gesture.update({ ...frame, confidence: frame.points ? 1 : 0, now: performance.now(), context: step.value, allowBack: step.value === 1 });
      handPose.value = input.pose || '';
      if (input.back) {
        step.value = focused.value = 0;
        gesture.block();
      } else if (input.move) {
        focused.value = (focused.value + input.move + options.value.length) % options.value.length;
      } else if (input.select) choose(focused.value);
    },
  });
  camera.swapHand = leftHand.value;
  camera.acceptEitherHand = true;
  camera.trackHead = false;
  void camera.start();
}
onBeforeUnmount(() => { clearTimeout(rollTimer); camera?.stop(); stage?.dispose(); });
</script>

<style scoped>
.dice-tutorial { display: grid; gap: 10px; color: #edf2e9; font: 400 1rem/1.55 system-ui, "Malgun Gothic", sans-serif; }
.dice-tutorial h3, .dice-tutorial p { margin: 0; }
.dice-tutorial h3 { font: 700 1.25rem/1.35 system-ui, "Malgun Gothic", sans-serif; color: #f6dfab; }
.dice-tutorial progress { width: 100%; accent-color: #78cc9d; }
.modes, .practice-options { display: flex; gap: 8px; flex-wrap: wrap; }
.modes button { flex: 1 1 140px; }
.practice-felt { display: grid; gap: 10px; padding: 16px; border: 3px double #ba9f65; border-radius: 14px; background: radial-gradient(ellipse at top, #2b5542, #102b22); }
.practice-felt button:not(.shared-chip), .modes button { display: grid; gap: 3px; background: #243c33; color: #f7e1b2; border: 1px solid #c8ab7180; border-radius: 8px; padding: 9px 13px; cursor: pointer; }
.practice-options button[aria-pressed="true"] { outline: 2px solid #f3d58f; outline-offset: 2px; }
.practice-options .shared-chip { width: 56px; height: 56px; }
.practice-dice { display: flex; justify-content: center; gap: 12px; }
.practice-die { display: grid; width: 62px; aspect-ratio: 1; padding: 10px; gap: 4px; grid-template: 'tl tc tr' 1fr 'ml m mr' 1fr 'bl bc br' 1fr / repeat(3,1fr); border-radius: 13px; background: linear-gradient(#fff5d8,#dcc294); box-shadow: 0 5px 12px #0008; animation: die-reveal .45s both var(--delay); }
.practice-die i { border-radius: 50%; background: #202d27; }
@keyframes die-reveal { from { opacity: 0; transform: translateY(-12px) scale(1.12); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .practice-die { animation: none; } }
 .practice-stage { position: relative; height: clamp(120px, 24dvh, 200px); overflow: hidden; border: 1px solid #ba9f6580; border-radius: 12px; background: radial-gradient(ellipse at bottom, #325f46, #0e201a); }
.practice-scene { position: absolute; inset: 0; }
.practice-scene :deep(canvas) { display: block; width: 100%; height: 100%; }
.practice-stage > span { position: absolute; inset: 10px auto auto 12px; padding: 3px 8px; color: #f3deac; background: #12231dea; border-radius: 4px; font-size: .76rem; letter-spacing: .07em; }
.practice-options.game-card-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.practice-felt .game-card-grid button { min-height: 90px; justify-items: start; text-align: left; padding: 8px; background: linear-gradient(140deg,#315445,#152b24); }
.card-dice { display: flex; gap: 4px; }
.card-dice .practice-die { width: 20px; box-sizing: border-box; padding: 4px; gap: 1px; border-radius: 4px; animation: none; }
.practice-chips { justify-content: center; padding: 8px; }
.camera-feedback { display: flex; flex-wrap: wrap; gap: 5px 12px; color: #dfeedd; font-size: .82rem; }
.camera-feedback strong { color: #a9e5be; }
.practice-camera { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.practice-camera.visible { position: static; width: min(126px, 45vw); height: auto; aspect-ratio: 4 / 3; opacity: 1; object-fit: cover; border: 1px solid #ba9f6580; border-radius: 8px; transform: scaleX(-1); }
</style>

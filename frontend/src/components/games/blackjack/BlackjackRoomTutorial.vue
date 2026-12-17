<template>
  <section class="card-practice" @keydown.v.prevent="reveal">
    <template v-if="!mode">
      <h3>블랙잭 카드 들춰보기</h3>
      <p>두 번째 카드와 히트로 받은 카드를 직접 열어보세요.</p>
      <div class="controls">
        <button type="button" @click="start('mouse')">마우스로 연습</button>
        <button type="button" @click="start('camera')">카메라로 연습</button>
      </div>
    </template>
    <template v-else>
      <h3>{{ headings[step] }}</h3>
      <div class="stage" aria-label="내 연습 카드">
        <div ref="stageHost" class="stage-canvas"></div>
        <div v-if="stageFailed" class="fallback">
          <span v-for="(code, i) in cards" :key="i">{{ i === hiddenIndex ? '◆' : labels[code] }}</span>
        </div>
      </div>
      <div v-if="hiddenIndex >= 0" class="instructions">
        <template v-if="mode === 'camera'">
          <ol class="gesture-steps">
            <li><span aria-hidden="true">✊</span> 주먹으로 카드 집기</li>
            <li><span aria-hidden="true">🤏</span> 엄지와 검지를 천천히 벌려 들추기</li>
          </ol>
          <p>손가락을 가까이 모으면 다시 닫혀요. <b>V 손짓</b>으로 바로 열 수 있어요.</p>
          <div class="camera-feedback">
            <span role="status">{{ cameraMessage }}<template v-if="holding"> · {{ percent }}%</template></span>
            <button v-if="status === 'error' || status === 'off'" type="button" @click="connect">카메라 다시 연결</button>
          </div>
        </template>
        <div v-else class="controls">
          <label for="bj-card-practice-peek">카드 들추기 {{ percent }}%</label>
          <input id="bj-card-practice-peek" type="range" min="0" max="100" :value="percent" @input="mousePeek">
          <button type="button" @click="reveal">바로 공개 (V)</button>
        </div>
      </div>
      <div v-else-if="step === 1" class="instructions controls">
        <span>내 점수는 <b>16점</b>이에요. 한 장 더 받아볼까요?</span>
        <button type="button" @click="advance(2)">히트 · 한 장 더</button>
      </div>
      <div v-else class="instructions controls">
        <span><b>21점!</b> 히트로 받은 카드도 직접 공개했어요.</span>
        <button type="button" @click="start(mode)">다시 연습</button>
      </div>
      <video ref="video" muted autoplay playsinline hidden />
      <Teleport v-if="switchTarget" :to="switchTarget">
        <button type="button" class="guide-close" @click="start(mode === 'camera' ? 'mouse' : 'camera')">
          {{ mode === 'camera' ? '마우스로 연습' : '카메라로 다시 연습' }}
        </button>
      </Teleport>
    </template>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { CardGesture } from '../../../three/games/blackjack/cardGesture.js';
import { createCardPracticeStage } from '../../../three/games/blackjack/cardPracticeStage.js';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';

defineProps({ switchTarget: Object });
const mode = ref(null);
const step = ref(0);
const stageHost = ref(null);
const stageFailed = ref(false);
const video = ref(null);
const status = ref('off');
const error = ref('');
const tracking = ref(false);
const holding = ref(false);
const progress = ref(0);
const leftHand = useGameCameraSetting('blackjack', 'swapHand', false);
const gesture = new CardGesture();
const labels = { S10: '10♠', H6: '6♥', D5: '5♦' };
const headings = ['두 번째 카드 열기', '내 카드 확인', '히트 카드 열기', '연습 완료'];
const cards = computed(() => step.value < 2 ? ['S10', 'H6'] : ['S10', 'H6', 'D5']);
const hiddenIndex = computed(() => step.value === 0 ? 1 : step.value === 2 ? 2 : -1);
const percent = computed(() => Math.round(progress.value * 100));
const cameraMessage = computed(() => error.value || ({
  permission: '브라우저에서 카메라 사용을 허용해 주세요.',
  loading: '손 인식을 준비하고 있어요.',
  on: tracking.value ? (holding.value ? '카드를 잡았어요. 손가락을 천천히 벌려보세요.' : '손을 인식했어요.') : '카메라에 손 전체를 보여주세요.',
}[status.value] || '카메라 연결을 기다리고 있어요.'));
let camera;

watch(stageHost, (host, _, onCleanup) => {
  if (!host) return;
  let stage;
  stageFailed.value = false;
  try {
    stage = createCardPracticeStage(host);
  } catch {
    stageFailed.value = true;
    return;
  }
  const stop = watch([cards, hiddenIndex, progress], () => stage.update(cards.value, hiddenIndex.value, progress.value), { immediate: true });
  onCleanup(() => {
    stop();
    stage.dispose();
  });
}, { flush: 'post' });

function advance(next) {
  step.value = next;
  progress.value = 0;
  holding.value = false;
  gesture.reset();
}

function reveal() {
  if (hiddenIndex.value >= 0) advance(step.value + 1);
}

function mousePeek(event) {
  progress.value = Number(event.target.value) / 100;
  if (progress.value >= 1) reveal();
}

function readHand(frame) {
  if (mode.value !== 'camera' || frame.points === undefined) return;
  tracking.value = frame.points?.length === 21;
  if (hiddenIndex.value < 0) return;
  const result = gesture.update({ ...frame, confidence: 1, now: performance.now(), canOpen: true });
  progress.value = result.progress;
  holding.value = result.holding;
  if (result.command === 'open') reveal();
}

function connect() {
  if (!video.value || ['on', 'loading', 'permission'].includes(status.value)) return;
  camera ??= new HandCamera(video.value, {
    handsOnly: true,
    onState: next => { status.value = next; },
    onError: message => { error.value = message; },
    onResult: readHand,
  });
  error.value = '';
  camera.swapHand = leftHand.value;
  void camera.start();
}

async function start(input) {
  mode.value = input;
  advance(0);
  if (input === 'mouse') {
    camera?.stop();
    camera = undefined;
    status.value = 'off';
    tracking.value = false;
  } else {
    await nextTick();
    if (mode.value === 'camera') connect();
  }
}

onBeforeUnmount(() => camera?.stop());
</script>

<style scoped>
.card-practice { display: grid; gap: 10px; color: #f5eedf; font: 1rem/1.45 system-ui, sans-serif; }
h3, p { margin: 0; }
h3 { color: #ffe3aa; }
.stage { position: relative; border: 1px solid #a38a57; border-radius: 14px; overflow: hidden; background: radial-gradient(ellipse, #295444, #10261f 76%); }
.stage-canvas { height: clamp(130px, 34dvh, 270px); }
.stage-canvas :deep(canvas) { display: block; width: 100%; height: 100%; }
.instructions, .fallback { padding: 10px 12px; }
.instructions { display: grid; gap: 8px; background: #122b24; border-radius: 10px; }
.controls, .camera-feedback, .gesture-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
.gesture-steps { margin: 0; padding-left: 1.25em; }
.gesture-steps span { margin-inline-end: 3px; }
.camera-feedback { color: #bcdcc7; }
.fallback { position: absolute; inset: 0; display: flex; justify-content: center; align-items: center; gap: 10px; }
.fallback span { background: #fbefd7; color: #253229; padding: 22px 12px; border-radius: 6px; }
.controls input { flex: 1 1 125px; min-width: 0; accent-color: #dcbc7d; }
button { padding: 7px 12px; border: 1px solid #a78c59; border-radius: 7px; color: #ffebbb; background: #263c32; cursor: pointer; }
button:focus-visible { outline: 2px solid #f2d190; outline-offset: 3px; }
@media (max-height: 620px) {
  .card-practice { font-size: .875rem; }
  .stage-canvas { height: clamp(105px, 26dvh, 155px); }
}
</style>


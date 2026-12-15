<template>
  <main class="poker-game">
    <div ref="host" class="scene"></div>
    <header>
      <b>CASH-NO · POKER</b
      ><span
        >{{ state?.mode === 'MULTI' ? '플레이어 대결' : '딜러와 대결' }} · ROUND
        {{ state?.roundNo || '—' }}</span
      >
    </header>
    <div v-if="presenting" class="dealer-presentation">
      {{
        state.phase === 'SHUFFLING'
          ? '딜러가 카드를 섞고 있습니다'
          : '각 좌석에 카드 두 장을 나눠주고 있습니다'
      }}<small>카드 배분이 끝나면 개인 모니터가 켜집니다</small>
    </div>
    <aside class="rankings" aria-label="포커 족보">
      <b>POKER HANDS</b>
      <div v-for="(rank, i) in HAND_RANKS" :key="rank" :class="{ matched: i === rankIndex }">
        {{ i + 1 }}. {{ rank }} <strong v-if="i === rankIndex">현재</strong>
      </div>
      <small>공개한 개인 카드 + 공용 카드 기준</small>
    </aside>
    <aside class="camera-panel">
      <video ref="video" v-show="cameraState === 'on'" autoplay playsinline muted></video>
      <small>{{ cameraHint }}</small>
      <button @click="toggleCamera">
        {{ cameraState === 'on' ? '카메라 끄기' : '얼굴·손 카메라 켜기' }}
      </button>
      <button @click="scene?.head.calibrate()">정면 맞추기</button>
      <small v-if="cameraState === 'on'">손 입력 {{ inputFps }} fps</small>
      <details class="input-settings">
        <summary>손·시선 감도 조절</summary>
        <label
          >메뉴 감도 {{ handSensitivity.toFixed(1)
          }}<input
            aria-label="메뉴 감도"
            type="range"
            min="0.6"
            max="1.8"
            step="0.1"
            v-model.number="handSensitivity"
        /></label>
        <label
          >주먹 유지 {{ fistDelay }}ms<input
            aria-label="주먹 유지 시간"
            type="range"
            min="80"
            max="350"
            step="10"
            v-model.number="fistDelay"
        /></label>
        <label
          >시선 감도 {{ headSensitivity.toFixed(1)
          }}<input
            aria-label="시선 감도"
            type="range"
            min="0.8"
            max="3.2"
            step="0.1"
            v-model.number="headSensitivity"
        /></label>
        <label><input type="checkbox" v-model="swapHand" /> 오른손 판별 반전</label>
      </details>
      <button @click="help = true">족보·게임 방법</button>
      <button :disabled="busy" @click="exit">방으로 돌아가기</button>
    </aside>
    <aside class="roster">
      <span v-for="p in state?.players || []" :key="p.userId" :class="{ turn: p.active }"
        >{{ p.nickname }} {{ p.self ? '· 나' : '' }} ·
        {{ p.folded ? '폴드' : p.allIn ? '올인' : fmt(p.stack) }}
        <b v-if="p.profit != null">{{ p.profit > 0 ? '+' : '' }}{{ fmt(p.profit) }}</b></span
      >
    </aside>
    <footer>
      <span>{{ inputHint }}</span><small>← → 메뉴 이동 · Enter 선택 · V 현재 카드 공개</small>
      <p v-if="error || bootError" class="error">
        {{ error || bootError }}
        <button v-if="pending && !busy" @click="retry">요청 다시 확인</button>
      </p>
    </footer>
    <details v-if="!presenting" class="mouse-help">
      <summary>마우스 보조 조작</summary>
      <div>
        <button v-for="(option, i) in menuOptions" :key="i" @click="command(option)">
          {{ option.label }}</button><label v-if="active >= 0"
          >현재 카드 들춰보기
          <input
            aria-label="현재 카드 들춰보기"
            type="range"
            min="0"
            max="100"
            :value="peek * 100"
            @input="manualPeek" /></label
        ><button v-if="active >= 0" @click="reveal">V · 현재 카드 공개</button>
      </div>
    </details>
    <p v-if="!loaded && !bootError" class="loading">딜러와 테이블 준비 중…</p>
    <PokerGuideDialog v-if="help" @close="help = false" />
  </main>
</template>
<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { PokerScene } from '../../../three/games/poker/PokerScene.js';
import { usePokerTable } from '../../../composables/games/poker/usePokerTable.js';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { POKER_INPUT, POKER_VIEW } from '../../../three/games/poker/pokerTuning.js';
import { PokerMenuGesture } from '../../../three/games/poker/menuGesture.js';
import { isDealerPresentation } from '../../../three/games/poker/presentation.js';
import { PokerCardInput, HAND_RANKS, currentRank } from '../../../three/games/poker/cardInput.js';
import PokerGuideDialog from './PokerGuideDialog.vue';
const props = defineProps({ roomId: { type: Number, required: true } }),
  emit = defineEmits(['balance', 'exit']);
const host = ref(null),
  video = ref(null),
  loaded = ref(false),
  bootError = ref(''),
  help = ref(false),
  cameraState = ref('off'),
  cameraHint = ref('오른손을 보여주세요'),
  inputHint = ref('검지 좌우 → 메뉴 이동 · 주먹 → 선택');
const opened = ref([false, false]),
  active = ref(-1),
  peek = ref(0),
  holding = ref(false),
  raiseTo = ref(400),
  raiseMode = ref(false),
  menuOptions = ref([]);
const handSensitivity = ref(1),
  fistDelay = ref(POKER_INPUT.fistHoldMs),
  headSensitivity = ref(POKER_VIEW.headGain),
  swapHand = ref(false),
  inputFps = ref(0);
const gesture = new PokerCardInput(),
  menuGesture = new PokerMenuGesture();
let scene,
  camera,
  timer,
  dead = false,
  autoReadyTried = false;
const table = usePokerTable(props.roomId, {
  onBalance: (b) => emit('balance', b),
  onState: (s) => scene?.sync(s),
});
const { state, busy, pending, error, retry, setReady } = table;
const presenting = computed(() => isDealerPresentation(state.value?.phase));
const fmt = (v) => Number(v || 0).toLocaleString();
const myCards = computed(() => state.value?.players?.find((p) => p.self)?.cards || []);
const rankIndex = computed(() =>
  opened.value.some(Boolean)
    ? currentRank([
        ...myCards.value.filter((_, i) => opened.value[i]),
        ...(state.value?.board || []),
      ])
    : -1,
);
function syncControls() {
  const model = {
    opened: [...opened.value],
    active: active.value,
    progress: peek.value,
    holding: holding.value,
    raiseMode: raiseMode.value,
    raiseTo: raiseTo.value,
  };
  scene?.setControls(model, busy.value || !!pending.value || help.value || presenting.value);
  menuOptions.value = scene?.monitor.options() || [];
}
watch(
  [state, opened, active, peek, holding, raiseTo, raiseMode, busy, pending, help],
  syncControls,
  { deep: true },
);
watch(
  () => state.value?.roundId,
  () => {
    opened.value = [false, false];
    active.value = -1;
    peek.value = 0;
    holding.value = false;
    raiseMode.value = false;
    gesture.reset();
    menuGesture.block();
  },
);
watch(
  () => state.value?.minRaiseTo,
  (v) => {
    raiseTo.value = v || 400;
  },
);
watch(
  () => state.value,
  async (s) => {
    if (s?.phase === 'LOBBY' && !autoReadyTried && s.balance >= 200) {
      autoReadyTried = true;
      if (!s.ready) await setReady(true);
    }
  },
);
watch([handSensitivity, fistDelay], () => {
  menuGesture.config.minMove = POKER_INPUT.minMove / handSensitivity.value;
  menuGesture.config.maxMove = POKER_INPUT.maxMove / handSensitivity.value;
  menuGesture.config.palmMoveRatio = POKER_INPUT.palmMoveRatio / handSensitivity.value;
  menuGesture.config.fistHoldMs = fistDelay.value;
  menuGesture.block();
});
watch(headSensitivity, (v) => {
  if (scene) scene.head.gain = v;
});
watch(swapHand, (v) => {
  if (camera) camera.swapHand = v;
  menuGesture.block();
});
function begin(index) {
  const next = myCards.value.findIndex((_, i) => !opened.value[i]);
  if (presenting.value || next < 0 || index !== next) return;
  active.value = next;
  peek.value = 0;
  holding.value = true;
  gesture.reset();
  menuGesture.block();
  inputHint.value =
    (next === 0 ? '왼쪽 첫 카드' : '오른쪽 두 번째 카드') +
    ' · 엄지·검지를 붙였다 천천히 벌리기 · V 즉시 공개';
  syncControls();
}
function reveal() {
  if (help.value || busy.value || presenting.value) return;
  if (active.value < 0) begin(myCards.value.findIndex((_, i) => !opened.value[i]));
  if (active.value < 0) return;
  opened.value = opened.value.map((v, i) => v || i === active.value);
  active.value = -1;
  peek.value = 0;
  holding.value = false;
  gesture.reset();
  menuGesture.block();
  inputHint.value = opened.value.every(Boolean)
    ? '두 장 확인 완료 · 검지 좌우 메뉴 · 주먹 선택'
    : '첫 장 확인 완료 · 검지/주먹으로 오른쪽 카드 확인 선택';
  syncControls();
}
function cancel() {
  active.value = -1;
  peek.value = 0;
  holding.value = false;
  gesture.reset();
  menuGesture.block();
  syncControls();
}
function manualPeek(e) {
  if (active.value < 0) return;
  peek.value = Number(e.target.value) / 100;
  if (peek.value >= 0.99) reveal();
}
async function command(option) {
  if (!option || busy.value || pending.value || help.value || presenting.value) return;
  if (option.kind === 'peek') begin(option.index);
  else if (option.kind === 'cancel') cancel();
  else if (option.kind === 'ready') await setReady(!state.value.ready);
  else if (option.kind === 'action' && option.action === 'RAISE') raiseMode.value = true;
  else if (option.kind === 'action') await table.action(option.action);
  else if (option.kind === 'back') raiseMode.value = false;
  else if (option.kind === 'less' || option.kind === 'more')
    raiseTo.value = Math.max(
      state.value.minRaiseTo,
      Math.min(state.value.maxRaiseTo, raiseTo.value + (option.kind === 'less' ? -100 : 100)),
    );
  else if (option.kind === 'raise') {
    await table.action('RAISE', raiseTo.value);
    raiseMode.value = false;
  }
  syncControls();
}
function frame(data) {
  if (dead) return;
  scene?.faceFrame(data);
  if (data.inputFps != null) inputFps.value = Math.round(data.inputFps);
  if (data.faceSampled)
    cameraHint.value = data.face
      ? scene?.head.calibrated
        ? '시선 연결됨 · 고개를 좌우로 돌려보세요'
        : '정면을 1초 바라보세요 · 시선 보정 중'
      : '얼굴을 정면에 보여주세요';
  if (data.points === undefined) return;
  if (help.value || busy.value || pending.value || presenting.value) {
    menuGesture.block();
    return;
  }
  const now = performance.now(),
    aspect = video.value?.videoWidth / video.value?.videoHeight || 4 / 3;
  if (active.value >= 0) {
    menuGesture.block();
    const v = gesture.update(data.points, now, aspect);
    peek.value = v.progress;
    inputHint.value =
      (active.value === 0 ? '왼쪽 첫 카드' : '오른쪽 두 번째 카드') +
      ' · ' +
      Math.round(v.progress * 100) +
      '% · 엄지·검지를 벌려 확인';
    holding.value = v.holding;
    if (v.opened) reveal();
    else syncControls();
    return;
  }
  const v = menuGesture.update({
    ...data,
    aspect,
    now,
    context: scene?.menuContext(),
    repeatable: false,
  });
  if (v.move) scene?.menuMove(v.move);
  if (v.select) scene?.menuSelect();
  inputHint.value = data.points
    ? '검지 좌우 → 메뉴 이동 · 주먹 → 선택'
    : '오른손을 카메라 안쪽에 보여주세요';
}
function key(e) {
  if (help.value || presenting.value || ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    scene?.menuMove(e.key === 'ArrowLeft' ? -1 : 1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    scene?.menuSelect();
  } else if (e.key.toLowerCase() === 'v') reveal();
  else if (e.key === 'Escape' && active.value >= 0) cancel();
}
async function toggleCamera() {
  if (!camera) return;
  if (cameraState.value === 'on') camera.stop();
  else {
    scene?.head.reset();
    await camera.start();
  }
}
async function exit() {
  await table.leave();
  emit('exit');
}
onMounted(async () => {
  table.start();
  window.addEventListener('keydown', key);
  camera = new HandCamera(video.value, {
    onState: (s) => (cameraState.value = s),
    onResult: frame,
    onError: (e) => (cameraHint.value = e),
  });
  try {
    scene = new PokerScene(host.value, { onCommand: command });
    syncControls();
    await scene.start();
    if (dead) return;
    loaded.value = true;
    if (state.value) scene.sync(state.value);
    syncControls();
    timer = setInterval(syncControls, 250);
  } catch (e) {
    bootError.value = e.message;
  }
});
onBeforeUnmount(() => {
  dead = true;
  clearInterval(timer);
  camera?.stop();
  window.removeEventListener('keydown', key);
  scene?.dispose();
});
</script>
<style scoped>
.input-settings {
  font-size: 10px;
  color: #c8d2c7;
}
.input-settings label {
  display: block;
  margin-top: 7px;
}
.input-settings input[type='range'] {
  width: 100%;
}
.dealer-presentation {
  position: absolute;
  top: 25px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border: 1px solid #c8ab7077;
  border-radius: 9px;
  background: #0c1c23b0;
  color: #f2db9c;
  text-align: center;
  font-size: 14px;
  pointer-events: none;
}
.dealer-presentation small {
  display: block;
  margin-top: 7px;
  font-size: 11px;
  color: #c6d1c4;
}
.poker-game {
  position: fixed;
  inset: 60px 0 0;
  background: #0a1314;
  color: #e6dbbd;
  z-index: 30;
  font-family: Arial, sans-serif;
}
.scene {
  position: absolute;
  inset: 0 0 60px;
}
header {
  position: absolute;
  left: 20px;
  top: 15px;
  display: grid;
  gap: 6px;
  pointer-events: none;
}
header b {
  font: 20px Georgia;
  color: #efd8a3;
}
header span {
  font-size: 11px;
  color: #b6c8be;
}
.rankings {
  position: absolute;
  left: 14px;
  top: 88px;
  width: 185px;
  padding: 12px;
  border: 1px solid #c8ab7066;
  border-radius: 10px;
  background: #0a14208f;
  backdrop-filter: blur(4px);
  font-size: 11px;
  pointer-events: none;
}
.rankings > b {
  display: block;
  color: #e8cc97;
  margin-bottom: 7px;
}
.rankings div {
  padding: 7px 4px;
  color: #c1ceca;
  border-radius: 4px;
}
.rankings .matched {
  background: #b4914955;
  color: #ffe6a6;
  box-shadow: inset 3px 0 #e2bd6c;
}
.rankings strong {
  float: right;
}
.rankings small {
  display: block;
  font-size: 9px;
  margin-top: 7px;
  color: #adbbb4;
}
.camera-panel {
  position: absolute;
  right: 14px;
  top: 14px;
  width: 145px;
  display: grid;
  gap: 5px;
  background: #0a14209c;
  border: 1px solid #c8ab7044;
  border-radius: 9px;
  padding: 9px;
}
.camera-panel video {
  width: 100%;
  height: 85px;
  object-fit: cover;
  transform: scaleX(-1);
}
.camera-panel small {
  font-size: 10px;
  color: #b5c9c1;
  line-height: 1.5;
}
.camera-panel button {
  font-size: 10px;
  padding: 6px;
}
button {
  border: 1px solid #c8ab7066;
  background: #173635d9;
  color: #f0dfb4;
  border-radius: 6px;
  cursor: pointer;
  padding: 7px 10px;
}
button:disabled {
  opacity: 0.4;
}
.roster {
  position: absolute;
  left: 14px;
  bottom: 84px;
  display: grid;
  gap: 5px;
  font-size: 10px;
  pointer-events: none;
}
.roster span {
  padding: 5px 8px;
  background: #0a1420a8;
  border-radius: 4px;
}
.roster .turn {
  border-left: 2px solid #e2bd6c;
  color: #f2d39b;
}
footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  min-height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  background: #0a1420dd;
  border-top: 1px solid #c8ab7055;
  font-size: 12px;
  padding: 7px 12px;
}
footer small {
  font-size: 10px;
  color: #a6bbb5;
}
.error {
  color: #f7a897;
}
.mouse-help {
  position: absolute;
  right: 14px;
  bottom: 68px;
  font-size: 10px;
  width: 170px;
  color: #c1cfbf;
}
.mouse-help > div {
  display: grid;
  gap: 5px;
  background: #0a1420ed;
  padding: 8px;
}
.mouse-help label {
  font-size: 10px;
}
.mouse-help input {
  width: 140px;
}
.loading {
  position: absolute;
  left: 50%;
  top: 20px;
  transform: translateX(-50%);
  font-size: 12px;
  pointer-events: none;
}
@media (max-width: 850px) {
  .rankings {
    width: 126px;
    padding: 7px;
    left: 7px;
    font-size: 9px;
  }
  .rankings div {
    padding: 5px 2px;
  }
  .camera-panel {
    width: 113px;
    right: 7px;
  }
  .roster {
    font-size: 9px;
  }
  .poker-game header {
    left: 9px;
  }
  .poker-game header b {
    font-size: 15px;
  }
  footer {
    font-size: 10px;
    gap: 7px;
    flex-wrap: wrap;
  }
  footer small {
    font-size: 9px;
  }
}
</style>

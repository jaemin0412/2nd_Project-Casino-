<template>
  <main class="poker-game" @pointerdown.once="unlockCardAudio">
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
    <details v-if="!presenting" class="rankings" aria-label="포커 족보">
      <summary>포커 족보</summary>
      <div v-for="(rank, i) in HAND_RANKS" :key="rank" :class="{ matched: i === rankIndex }">
        {{ i + 1 }}. {{ rank }} <strong v-if="i === rankIndex">현재</strong>
      </div>
      <small>공개한 개인 카드 + 공용 카드 기준</small>
    </details>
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
    <aside v-if="!presenting" class="roster">
      <span v-for="p in state?.players || []" :key="p.userId" :class="{ turn: p.active }"
        >{{ p.nickname }} {{ p.self ? '· 나' : '' }} ·
        {{ p.folded ? '폴드' : p.allIn ? '올인' : fmt(p.stack) }}
        <b v-if="p.profit != null">{{ p.profit > 0 ? '+' : '' }}{{ fmt(p.profit) }}</b></span
      >
    </aside>
    <footer v-show="!presenting">
      <span>{{ inputHint }}</span><small>← → 메뉴 이동 · Enter 선택 · V 전체 공개</small>
      <p v-if="error || bootError" class="error">
        {{ error || bootError }}
        <button v-if="pending && !busy" @click="retry">요청 다시 확인</button>
      </p>
    </footer>
    <details v-if="!presenting && (menuOptions.length || active >= 0)" class="mouse-help">
      <summary>마우스 보조 조작</summary>
      <div>
        <button v-for="(option, i) in menuOptions" :key="option.kind + (option.action || option.index || i)" :disabled="busy || !!pending || help || presenting" @click="command(option)">
          {{ option.label }}</button><label v-if="active >= 0"
          >현재 카드 들춰보기
          <input
            aria-label="현재 카드 들춰보기"
            type="range"
            min="0"
            max="100"
            :value="peek * 100"
            @input="manualPeek" /></label
        >
      </div>
    </details>
    <section v-if="results.length" class="round-result" aria-label="포커 결과">
      <strong>라운드 결과</strong>
      <div v-for="winner in results" :key="winner.userId" class="result-player">
        <span>{{ winner.name }} · {{ winner.cards?.length ? resultHand(winner.hand) : '팟 획득' }}</span>
        <span v-if="winner.cards?.length" class="winning-cards">
          <b v-for="card in winner.cards" :key="card" :class="{ red: 'HD'.includes(card[0]) }">{{ cardLabel(card) }}</b>
        </span>
        <span>받은 칩 {{ fmt(winner.payout) }}</span>
      </div>
      <span v-if="myResult">내 칩 {{ myResult.profit > 0 ? '+' : '' }}{{ fmt(myResult.profit) }}</span>
    </section>
    <p v-if="!loaded && !bootError" class="loading">딜러와 테이블 준비 중…</p>
    <PokerGuideDialog v-if="help" @close="help = false" />
  </main>
</template>
<script setup>
import { activeMenu } from '../../../settings/inputProtection.js';
import { audioOutput } from "../../../settings/audioMixer.js";
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { PokerScene } from '../../../three/games/poker/PokerScene.js';
import { usePokerTable } from '../../../composables/games/poker/usePokerTable.js';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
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
  headSensitivity = useGameCameraSetting('poker', 'headSensitivity', POKER_VIEW.headGain),
  swapHand = useGameCameraSetting('poker', 'swapHand', false),
  inputFps = ref(0);
const gesture = new PokerCardInput(),
  menuGesture = new PokerMenuGesture();
let scene,
  camera,
  timer,
  dead = false,
  cardAudio = null,
  readyRequested = false;
const table = usePokerTable(props.roomId, {
  onBalance: (b) => emit('balance', b),
  onState: (s) => scene?.sync(s),
});
const { state, busy, pending, error, retry, setReady } = table;
watch(state, (snapshot) => {
  if (!snapshot || snapshot.ready || readyRequested || snapshot.balance < snapshot.bigBlind ||
      !['LOBBY', 'RESULT'].includes(snapshot.phase)) return;
  readyRequested = true;
  void setReady(true);
});
const presenting = computed(() => isDealerPresentation(state.value?.phase));
const fmt = (v) => Number(v || 0).toLocaleString();
const payouts = computed(() => state.value?.phase === 'RESULT' ? state.value.result?.players || [] : []);
const results = computed(() => payouts.value.filter(player => !player.folded && player.payout > 0));
const myResult = computed(() => payouts.value.find(player =>
  state.value?.players?.some(seated => seated.self && seated.userId === player.userId)));
const resultHand = (name) => ({
  'Royal Flush': '로열 스트레이트 플러시', 'Straight Flush': '스트레이트 플러시',
  'Four of a Kind': '포카드', 'Full House': '풀 하우스', Flush: '플러시',
  Straight: '스트레이트', 'Three of a Kind': '트리플', 'Two Pair': '투 페어',
  'One Pair': '원 페어', 'High Card': '하이카드',
})[name] || name;
const cardLabel = (card) => card.slice(1) + ({ S: '♠', H: '♥', D: '♦', C: '♣' })[card[0]];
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
function begin(index, alreadyPinched = false) {
  const next = myCards.value.findIndex((_, i) => !opened.value[i]);
  if (presenting.value || next < 0 || index !== next) return;
  active.value = next;
  peek.value = 0;
  holding.value = true;
  if (!alreadyPinched) gesture.reset();
  menuGesture.block();
  inputHint.value =
    (next === 0 ? '왼쪽 첫 카드' : '오른쪽 두 번째 카드') +
    ' · 엄지·검지를 붙였다 천천히 벌리기 · V 전체 공개';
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
  playCardSound();
  inputHint.value = opened.value.every(Boolean)
    ? '두 장 확인 완료 · 검지 좌우 메뉴 · 주먹 선택'
    : '첫 장 확인 완료 · 엄지와 검지로 오른쪽 카드 집기';
  syncControls();
}
function revealAll() {
  if (help.value || busy.value || pending.value || presenting.value ||
      myCards.value.length !== 2 || opened.value.every(Boolean)) return;
  opened.value = myCards.value.map(Boolean);
  cancel();
  playCardSound();
  inputHint.value = '두 장 공개 · 내 차례에 행동을 고르세요';
}
function playCardSound() {
  if (!cardAudio || cardAudio.state !== 'running') return;
  const length = Math.round(cardAudio.sampleRate * 0.12);
  const buffer = cardAudio.createBuffer(1, length, cardAudio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / length) * 0.045;
  const sound = cardAudio.createBufferSource();
  sound.buffer = buffer;
  const filter = cardAudio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1500;
  sound.connect(filter).connect(audioOutput(cardAudio));
  sound.start();
}
function unlockCardAudio() {
  if (!window.AudioContext) return;
  cardAudio ||= new AudioContext();
  if (cardAudio.state === 'suspended') cardAudio.resume().catch(() => {});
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
  else if (option.kind === 'action' && ['RAISE', 'ALL_IN'].includes(option.action)) {
    raiseMode.value = option.action === 'RAISE' ? 'raise' : 'all-in';
  }
  else if (option.kind === 'action') await table.action(option.action);
  else if (option.kind === 'back') raiseMode.value = false;
  else if (option.kind === 'amount') {
    const min = state.value.minRaiseTo;
    const max = state.value.maxRaiseTo;
    const halfPot = Math.max(min, Math.min(max, min + Math.round(state.value.pot / 200) * 100));
    const choices = [...new Set([min, halfPot, max])];
    raiseTo.value = choices[(choices.indexOf(raiseTo.value) + 1) % choices.length];
  } else if (option.kind === 'confirm-all-in') {
    await table.action('ALL_IN');
    raiseMode.value = false;
  }
  else if (option.kind === 'raise') {
    await table.action('RAISE', raiseTo.value);
    raiseMode.value = false;
  }
  syncControls();
}
function frame(data) {
  if (dead) return;
  if (activeMenu.value) {
    menuGesture.block();
    return;
  }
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
    else if (v.released) cancel();
    else syncControls();
    return;
  }
  const nextCard = myCards.value.findIndex((card, index) => card && !opened.value[index]);
  if (nextCard >= 0 && !raiseMode.value && gesture.update(data.points, now, aspect, true).holding) {
    begin(nextCard, true);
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
  if (e.repeat && (e.key === 'Enter' || e.key.toLowerCase() === 'v')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    scene?.menuMove(e.key === 'ArrowLeft' ? -1 : 1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    scene?.menuSelect();
  } else if (e.key.toLowerCase() === 'v') { unlockCardAudio(); revealAll(); }
  else if (e.key === 'Escape' && active.value >= 0) cancel();
  else if (e.key === 'Escape' && raiseMode.value) raiseMode.value = false;
}
async function toggleCamera() {
  if (!camera) return;
  if (cameraState.value === 'on') camera.stop();
  else {
    unlockCardAudio();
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
    camera.swapHand = swapHand.value;
    scene.head.gain = headSensitivity.value;
    void camera.start();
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
  cardAudio?.close().catch(() => {});
  window.removeEventListener('keydown', key);
  scene?.dispose();
});
</script>
<style scoped>
.poker-game header, .poker-game button, .rankings summary, .round-result > strong { font-family: Georgia, 'Batang', 'Nanum Myeongjo', serif; }
.round-result { position: absolute; z-index: 9; inset: 12% auto auto 50%; transform: translateX(-50%); width: min(30rem, 84vw); padding: .85rem 1.15rem; border: 1px solid #ba9c60; border-radius: .65rem; background: #102720f2; color: #f1d99c; pointer-events: none; }
.result-player { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .75rem; padding-block: .35rem; }
.winning-cards { display: flex; gap: .2rem; }
.winning-cards b { padding: .1rem .3rem; border-radius: .22rem; background: #fff3d9; color: #1d251f; }
.winning-cards .red { color: #a72839; }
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

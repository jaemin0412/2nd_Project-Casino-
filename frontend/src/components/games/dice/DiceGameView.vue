<template>
  <main class="dice-game">
    <div ref="host" class="stage" aria-hidden="true"></div>
    <header class="game-brand">
      <span>CASH-NO</span>
      <strong>EMERALD DICE CLUB</strong>
      <small>연습 칩 {{ format(state.balance) }}</small>
    </header>
    <GameSidePanel class="hand-panel">
      <button class="help-button" @click="guide?.showModal()">게임 방법 · 모션 안내</button>
      <button :disabled="cameraStatus === 'permission' || cameraStatus === 'loading'" @click="toggleCamera">
        {{ cameraOn ? '카메라 끄기' : cameraStatus === 'permission' || cameraStatus === 'loading' ? '카메라 준비 중…' : '카메라 연결' }}
      </button>
      <GameCameraOptions v-model:preview="preview" v-model:left-hand="swapHand" v-model:head-look="headEnabled" :active="cameraOn">
        <video ref="video" muted playsinline aria-hidden="true"></video>

      </GameCameraOptions>
      <template v-if="cameraOn">
        <span class="tracking" :class="{ live: handPresent }">{{ handPresent ? '● 오른손 인식 중' : '○ 오른손을 보여주세요' }}</span>
        <small>검지 좌우로 선택 · 주먹으로 확정</small>
        <span class="tracking">{{ facePresent ? (headCalibrated ? '● 시선 보정 완료' : '정면을 잠깐 유지하세요') : '○ 얼굴 인식 대기' }}</span>

        <label>시선 감도 <input v-model.number="headGain" aria-label="시선 감도" type="range" min="1" max="4" step=".2" /></label>
        <button @click="calibrate">정면 보정</button>
        <div class="look-controls">
          <button @click="stage?.lookSide(-1)">왼쪽</button>
          <button @click="stage?.lookSide(0)">정면</button>
          <button @click="stage?.lookSide(1)">오른쪽</button>
        </div>
        <details>
          <summary>인식 설정</summary>
          <label>검지 감도 <input v-model.number="handSensitivity" aria-label="검지 감도" type="range" min=".7" max="1.4" step=".1" /></label>

          <label><input v-model="headReverse" type="checkbox" /> 고개 좌우 반전</label>

        </details>
      </template>
      <button v-if="state.game" :disabled="busy" @click="send('menu')">게임 선택</button>
      <button :disabled="busy" @click="exit">방으로 돌아가기</button>
    </GameSidePanel>
    <dialog ref="guide" class="dice-guide" aria-label="주사위 게임 방법">
      <h2>게임 방법 · 모션 안내</h2>
      <p>검지를 좌우로 움직여 항목을 고르고, 손바닥을 보인 뒤 주먹을 쥐면 선택됩니다.</p>
      <p>게임에 입장한 뒤 칩을 고르고 결과를 선택하면 베팅이 제출됩니다. 마우스로 항목을 누른 뒤 모니터 오른쪽 아래의 선택 버튼을 누르세요. 방향키와 Enter로도 조작할 수 있습니다.</p>
      <section v-for="game in games" :key="game.id">
        <h3>{{ game.title }}</h3>
        <p>{{ game.question }} {{ game.example }}</p>
      </section>
      <button @click="guide?.close()">닫기 (Esc)</button>
    </dialog>


    <Transition>
      <section v-if="showDice" class="upper glass reveal" :key="revealKey" aria-label="주사위 결과">
        <div class="result-title" :class="{ 'has-verdict': verdict }" :style="{ '--verdict-delay': verdictDelay }" aria-hidden="true">
          <span v-for="(letter, index) in 'RESULT'" :key="index" aria-hidden="true"
            :style="{ '--angle': (index - 2.5) * 8 + 'deg', '--rise': Math.abs(index - 2.5) ** 2 * 3.4 + 'px' }">{{ letter }}</span>
        </div>
        <div v-if="verdict" class="verdict" :class="verdict" :style="{ '--verdict-delay': verdictDelay }">
          <span v-if="verdict === 'success'">Success</span>
          <template v-else>
            <span>FAIL</span>
            <i v-for="drop in 5" :key="drop" class="tear-drop" aria-hidden="true"
              :style="{ '--drop': drop, '--drift': (drop - 3) * 8 + 'px' }"></i>
          </template>
        </div>
        <div class="dice-row">
          <div v-for="(die, index) in state.dice" :key="index" class="dice-impact"
            :style="{ '--delay': revealDelay + index * 490 + 'ms' }" role="img" :aria-label="die + '점'">
            <div class="die-face">
              <i v-for="pip in pips[die]" :key="pip" :style="{ gridArea: pip }"></i>
            </div>
          </div>
        </div>
        <p :style="{ animationDelay: revealDelay + state.dice.length * 490 + 'ms' }">합계 {{ total }} · {{ outcome }}</p>
      </section>
    </Transition>

    <Transition>
      <section v-if="!state.game || showLower" :key="state.game ? state.phase : 'guide'" class="lower glass" :class="{ 'is-selector': !state.game }">
        <template v-if="!state.game">
        <div class="game-options" aria-label="게임 선택">
          <button v-for="game in games" :key="game.id" :class="{ locked: game.id === 'CRAPS' && state.connected < 2 }"
            :aria-pressed="selected === game.id" :data-focus="focused === game.id" @focus="focusOption(game.id)" @mouseenter="selected = game.id" @click="focusOption(game.id)">
            <span class="game-name">{{ game.title }} <small lang="en">{{ game.english }}</small></span>
            <span class="game-dice-mark" aria-hidden="true">
              <span v-for="(_, index) in game.count" :key="index" class="die-face">
                <i v-for="pip in pips[index + 2]" :key="pip" :style="{ gridArea: pip }"></i>
              </span>
            </span>
            <small v-if="game.id === 'CRAPS' && state.connected < 2" class="lock-note">{{ state.connected || 0 }}/2명 · 2명부터 시작</small>
            <small v-else>주사위 {{ game.count }}개</small>
          </button>
        </div>
          <div class="selection-detail">
            <div>
              <h1>{{ selectedGame.question }}</h1>
              <p class="example">{{ selectedGame.example }}</p>
            </div>
          </div>
        </template>
        <template v-else-if="state.phase === 'BETTING'">
          <h1 class="bet-title">BATTING</h1>
          <p v-if="state.amount">{{ label(state.choice) }} · {{ format(state.amount) }}칩 · 다른 참가자를 기다리는 중</p>
          <template v-else>
            <template v-if="step === 'chip'">
              <p>베팅 금액</p>
              <div class="options amount-options">
                <button v-for="value in chips" :key="value" :disabled="value > state.balance"
                  :class="['shared-chip', 'chip-' + value]" :data-focus="focused === 'chip-' + value" @click="focusOption('chip-' + value)">${{ format(value) }}</button>
              </div>
              <p v-if="state.balance < chips[0]">연습 잔액이 아직 정산 중입니다.</p>
            </template>
            <template v-else>
              <p>선택 금액 ${{ format(amount) }} · 베팅 구역 선택</p>
              <div class="options betting-options">
                <button v-for="[id, title] in selectedGame.choices" :key="id" :disabled="busy"
                  :class="state.game === 'CHUCK' ? 'number-die' : 'result-choice'" :aria-label="title"
                  :data-focus="focused === id" @click="focusOption(id)">
                  <span v-if="state.game === 'CHUCK'" class="die-face" aria-hidden="true">
                    <i v-for="pip in pips[id]" :key="pip" :style="{ gridArea: pip }"></i>
                  </span>
                  <span v-else>{{ title }}</span>
                </button>
              </div>
            </template>
          </template>
        </template>
        <template v-else-if="state.phase === 'SHOOT'">
          <h1>{{ state.point ? '목표 ' + state.point + ' · 7보다 먼저' : '첫 번째 주사위 굴림' }}</h1>
          <p v-if="state.tablePlayers < 2">친구가 들어오면 시작할 수 있어요.</p>
          <button v-else-if="state.myTurn" :data-focus="focused === 'throw'" :disabled="busy" @click="send('throw')">주사위 던지기</button>
          <p v-else>다른 참가자가 주사위를 던질 차례예요.</p>
        </template>
        <template v-else-if="state.phase === 'RESULT'">
          <div v-if="state.amount" class="settlement" :style="{ '--delay': revealDelay + state.dice.length * 490 + 'ms' }">
            <h1>{{ state.net > 0 ? '적중' : state.net < 0 ? '미적중' : '베팅 반환' }}</h1>
            <p>{{ outcome }}<template v-if="state.amount"> · 내 선택 {{ label(state.choice) }} · {{ signed(state.net) }}칩</template></p>
          </div>
        </template>
        <template v-else>
          <h1>{{ selectedGame.title }}</h1>
          <p>{{ state.game === 'CRAPS' ? '크랩스 참가자 ' + state.tablePlayers + '/2명 · 친구도 크랩스에 입장해야 시작합니다.' : '다음 판을 기다리는 중이에요.' }}</p>
        </template>
        <div v-if="!state.game || (state.phase === 'BETTING' && !state.amount)" class="dice-confirm-row">
          <button type="button" class="dice-confirm" :disabled="!canConfirm" @click="confirm">선택</button>
        </div>
      </section>
    </Transition>

    <p v-if="state.phase === 'SHUFFLE' || state.phase === 'ROLL'" class="show-caption">
      {{ state.game === 'CRAPS' ? '주사위가 준비되었습니다' : state.phase === 'ROLL' ? '주사위가 멈추는 중…' : '딜러가 주사위를 섞습니다' }}
    </p>
    <footer>{{ error || inputHint }}</footer>
  </main>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import api from '../../../api';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { DiceMenuGesture } from '../../../three/games/dice/diceMenuGesture.js';
import GameCameraOptions from '../common/GameCameraOptions.vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import '../common/chipVisual.css';
import { createDiceStage } from '../../../three/games/dice/diceStage.js';

const emit = defineEmits(['exit']);
const chips = [100, 500, 1000, 5000];
const pips = [
  [], ['m'], ['tl', 'br'], ['tl', 'm', 'br'], ['tl', 'tr', 'bl', 'br'],
  ['tl', 'tr', 'm', 'bl', 'br'], ['tl', 'tr', 'ml', 'mr', 'bl', 'br'],
];
const games = [
  { id: 'SIC_BO', title: '식보', english: 'Sic Bo', count: 3, question: '주사위 3개를 보고 작음·큼·같은 눈 중 하나를 맞혀요.',
    example: '2 + 3 + 4 = 9면 작음. 3·3·3처럼 눈이 모두 같으면 같은 눈 3개예요.',
    choices: [['SMALL','작음 4–10'], ['BIG','큼 11–17'], ['TRIPLE','같은 눈 3개']] },
  { id: 'CHUCK', title: '척어럭', english: 'Chuck-a-Luck', count: 3, question: '1부터 6까지 숫자 하나를 고르세요.',
    example: '예를 들어 4를 골랐다면, 4·4·2에서 두 개가 맞아요.', choices: [1,2,3,4,5,6].map(value => [String(value), String(value)]) },
  { id: 'CRAPS', title: '크랩스', english: 'Craps', count: 2, question: '한 사람이 주사위 2개를 던져요.',
    example: '첫 굴림은 7·11이면 성공, 2·3·12면 실패. 그 외 숫자는 목표가 돼요. 이후 7보다 목표가 먼저 나오면 성공입니다. 첫 굴림이 12일 때 실패에 건 칩은 돌려받아요.',
    choices: [['PASS','성공에 걸기'], ['DONT_PASS','실패에 걸기']] },
];
const state = ref({ connected: 0, dice: [] });
const selected = ref('SIC_BO');
const step = ref('chip');
const amount = ref(100), focused = ref('SIC_BO');
const busy = ref(false), error = ref(''), cameraStatus = ref('off');
const cameraOn = computed(() => cameraStatus.value === 'on');
const handPresent = ref(false), facePresent = ref(false), headCalibrated = ref(false);
const headEnabled = useGameCameraSetting('dice', 'headEnabled', true), headGain = useGameCameraSetting('dice', 'headGain', 2.6), headReverse = useGameCameraSetting('dice', 'headReverse', false);
const swapHand = useGameCameraSetting('dice', 'swapHand', false), preview = useGameCameraSetting('dice', 'preview', false), handSensitivity = useGameCameraSetting('dice', 'handSensitivity', 1);
const host = ref(), video = ref(), guide = ref(), stage = shallowRef();
const gesture = new DiceMenuGesture();
const abort = new AbortController();
let camera, pollTimer, dead = false;
watch([stage, headEnabled, headGain, headReverse], () => {
  if (!stage.value) return;
  Object.assign(stage.value.head, { enabled: headEnabled.value, gain: headGain.value, reverse: headReverse.value });
});
watch(handSensitivity, value => gesture.setSensitivity(value), { immediate: true });
watch(headEnabled, enabled => { if (camera) camera.trackHead = enabled; });
watch(swapHand, (value) => {
  if (camera) camera.swapHand = value;
  gesture.block();
});
function calibrate() {
  stage.value?.head.calibrate();
  stage.value?.lookSide(0);
  headCalibrated.value = false;
}

const selectedGame = computed(() => games.find(game => game.id === (state.value.game || selected.value)) || games[0]);
const showDice = computed(() => state.value.dice?.length > 0 && ['RESULT','SHOOT'].includes(state.value.phase));
const showLower = computed(() => !['SHUFFLE', 'ROLL'].includes(state.value.phase) && (state.value.phase !== 'RESULT' || Boolean(state.value.amount)));
const total = computed(() => state.value.dice?.reduce((sum, die) => sum + die, 0));
const revealDelay = computed(() => state.value.game === 'CRAPS' ? 120 : 850);
const verdict = computed(() => {
  if (state.value.phase !== 'RESULT' || !state.value.amount || !state.value.net) return '';
  return state.value.net > 0 ? 'success' : 'fail';
});
const canReturnByGesture = computed(() => state.value.phase === 'BETTING' && !state.value.amount);
const inputHint = computed(() => {
  if (!cameraOn.value) return '클릭 또는 방향키 · Enter로 선택';
  const controls = '검지 좌우 · 손바닥을 보인 뒤 주먹으로 선택';
  return canReturnByGesture.value ? controls + ' · 검지 아래로 게임 선택' : controls;
});
const verdictDelay = computed(() => revealDelay.value + Math.max(0, state.value.dice.length - 1) * 490 + 770 + 'ms');
const revealKey = computed(() => [state.value.game, state.value.round, state.value.started, step.value].join(':'));
const format = number => Number(number || 0).toLocaleString('ko-KR');
const signed = number => (number > 0 ? '+' : '') + format(number);
const label = id => selectedGame.value.choices.find(([key]) => id === key)?.[1] || id;
const outcome = computed(() => ({
  SMALL: '작음', BIG: '큼', TRIPLE: '세 눈이 같아요 · 작음과 큼 제외',
  NUMBER: '같은 숫자를 찾아보세요', POINT: '목표 ' + state.value.point,
  CONTINUE: '목표도 7도 아니어서 한 번 더', PASS: '성공', DONT_PASS: '실패',
  DONT_PUSH: '첫 굴림 12 · 실패 베팅은 반환', CANCELLED: '참가 인원 부족 · 베팅 반환',
})[state.value.outcome] || '');
const commands = computed(() => {
  if (!state.value.game) return games.map(game => [game.id, () => enterGame(game.id)]);
  if (state.value.phase === 'BETTING' && !state.value.amount) {
    if (step.value === 'chip') return chips.filter(value => value <= state.value.balance)
      .map(value => ['chip-' + value, () => chooseChip(value)]);
    return selectedGame.value.choices.map(([id]) => [id, () => chooseResult(id)]);
  }
  if (state.value.myTurn && state.value.tablePlayers >= 2) return [['throw', () => send('throw')]];
  return [];
});
watch(() => [state.value.game, state.value.round].join(':'), () => {
  step.value = 'chip';
  amount.value = chips[0];
});
watch(commands, entries => {
  if (!entries.some(([id]) => id === focused.value)) focused.value = entries[0]?.[0] || '';
});
function enterGame(game) {
  selected.value = game;
  if (game === 'CRAPS' && state.value.connected < 2 || !state.value.now) return;
  void send('select', { game });
}
function chooseChip(value) {
  amount.value = value;
  step.value = 'choice';
}
function chooseResult(value) {
  void send('bet', { amount: amount.value, choice: value });
}
function move(direction) {
  const options = commands.value;
  if (!options.length) return;
  const index = Math.max(0, options.findIndex(([id]) => id === focused.value));
  focused.value = options[(index + direction + options.length) % options.length][0];
  if (!state.value.game) selected.value = focused.value;
}
const canConfirm = computed(() => !busy.value
  && commands.value.some(([id]) => id === focused.value)
  && (state.value.game || (state.value.now && (focused.value !== 'CRAPS' || state.value.connected >= 2))));

function focusOption(id) {
  if (busy.value) return;
  focused.value = id;
  if (!state.value.game) selected.value = id;
}

function confirm() {
  if (!canConfirm.value) return;
  commands.value.find(([id]) => id === focused.value)?.[1]();
}
function key(event) {
  if (guide.value?.open || event.repeat || ['INPUT', 'BUTTON'].includes(event.target?.tagName) && event.key === 'Enter') return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  } else if (event.key === 'Enter') confirm();
}
function publish(next) {
  if (dead || !next || next.now < (state.value.now || 0)) return;
  state.value = { ...next, received: Date.now(), dice: next.dice || [] };
  stage.value?.sync(state.value);
}
async function poll() {
  try {
    const response = await api.get('/dice/state', { signal: abort.signal, timeout: 5000 });
    publish(response.data.data);
  } catch (e) {
    if (!dead) error.value = '주사위 서버에 연결하지 못했습니다.';
  } finally {
    if (!dead) pollTimer = setTimeout(poll, 550);
  }
}
async function send(action, fields = {}) {
  if (busy.value || dead) return;
  busy.value = true;
  error.value = '';
  try {
    const response = await api.post('/dice/actions', { action, round: state.value.round, stage: state.value.started, ...fields },
      { signal: abort.signal, timeout: 7000 });
    publish(response.data.data);
  } catch (e) {
    if (!dead) error.value = e.response?.data?.message || '요청을 처리하지 못했습니다.';
  } finally {
    busy.value = false;
  }
}
function onFrame(data) {
  const now = performance.now();
  if (data.faceSampled) {
    facePresent.value = Boolean(data.face);
    if (data.face) stage.value?.head.frame(data.face, now, data.headPose);
    headCalibrated.value = Boolean(data.face && stage.value?.head.calibrated);
  }
  if (data.points !== undefined) handPresent.value = Boolean(data.points);
  if (guide.value?.open) {
    gesture.block();
    return;
  }
  if (data.points === undefined) return;
  if (busy.value || !commands.value.length) {
    gesture.block();
    return;
  }
  const context = [state.value.game, state.value.phase, state.value.started, step.value].join(':');
  const result = gesture.update({ ...data, now, context, aspect: video.value.videoWidth / video.value.videoHeight || 4 / 3 });
  if (result.undo && canReturnByGesture.value) {
    gesture.block();
    void send('menu');
    return;
  }
  if (result.move) move(result.move);
  if (result.select) confirm();
}
function toggleCamera() {
  if (cameraOn.value) camera.stop();
  else {
    stage.value?.head.reset();
    camera.trackHead = headEnabled.value;
    camera.swapHand = swapHand.value;
    void camera.start();
  }
}
async function exit() {
  await send('leave');
  emit('exit');
}
onMounted(() => {
  camera = new HandCamera(video.value, {
    onState: status => {
      cameraStatus.value = status;
      if (status !== 'on') {
        handPresent.value = false;
        facePresent.value = false;
        headCalibrated.value = false;
      }
    },
    onResult: onFrame,
    onError: message => { error.value = message; },
  });
  try { stage.value = createDiceStage(host.value); }
  catch { error.value = '3D 장면을 열지 못했습니다. 버튼으로 계속 진행할 수 있어요.'; }
  window.addEventListener('keydown', key);
  toggleCamera();
  poll();
});
onBeforeUnmount(() => {
  dead = true;
  abort.abort();
  clearTimeout(pollTimer);
  window.removeEventListener('keydown', key);
  camera?.stop();
  stage.value?.dispose();
});
</script>

<style scoped>
.dice-game { position: fixed; inset: 60px 0 0; z-index: 30; isolation: isolate; overflow: hidden; color: #f2eedf; background: #0a1314; font-family: Arial, "Noto Sans KR", "Malgun Gothic", sans-serif; }
.stage { position: absolute; inset: 0; z-index: -1; }
.game-brand { position: absolute; top: 18px; left: 24px; display: grid; gap: .25rem; color: #ead7a9; }
.game-brand span { font-size: .72rem; font-weight: 800; letter-spacing: .14em; }
.game-brand strong { font-size: 1.08rem; letter-spacing: .045em; }
.game-brand small { font-size: .78rem; color: #bfb9a3; }
.hand-panel { position: absolute; top: 44px; right: 24px; z-index: 4; display: grid; gap: 6px; width: 218px; box-sizing: border-box; padding: 12px; background: #141821ef; border: 1px solid #d0ac664d; border-radius: 12px; color: #d8d3be; }
.hand-panel button { font-size: .79rem; padding: 9px 12px; background: #242c38; border-color: #d0ac664d; color: #e6d9bb; }
.hand-panel button:not(:disabled):hover { background: #303a49; }
.hand-panel label { display: flex; gap: 5px; align-items: center; font-size: 11px; }
.hand-panel input { accent-color: #1481ed; }
.hand-panel input[type="range"] { width: 82px; }
.hand-panel details { font-size: 11px; line-height: 1.8; }
.hand-panel summary { cursor: pointer; }
.hand-panel small { color: #d9a78f; font-size: 10px; }
.look-controls { display: flex; gap: 4px; }
.look-controls button { flex: 1; min-width: 0; padding: 5px; }
.hand-panel .help-button { border-color: #bfa777; color: #ead9b6; }
.hand-panel .tracking { font-size: .72rem; color: #b9c7bd; }
.hand-panel .tracking.live { color: #a1e0aa; }
.dice-guide { width: min(34rem, 88vw); max-height: 78vh; overflow: auto; box-sizing: border-box; padding: 1.3rem; background: #17151a; color: #ecdfbe; border: 1px solid #bfa777; border-radius: 12px; scrollbar-color: #8d764e #17151a; }
.dice-guide h2 { margin: 0 0 .7rem; }
.dice-guide h3 { margin: .9rem 0 .25rem; font-size: 1rem; }
.dice-guide p { line-height: 1.55; }
.dice-guide::backdrop { background: #080a0cba; }
@media (max-width: 800px) { .hand-panel { right: 12px; width: 175px; } .game-brand { left: 12px; } }
@media (max-width: 560px) { .hand-panel { top: 12px; width: min(9rem, 42vw); gap: 5px; padding: 8px; } .hand-panel button { padding: 6px 5px; font-size: .73rem; } }
.glass { position: absolute; left: 50%; transform: translateX(-50%); width: min(45rem, 92%); box-sizing: border-box; border: 1px solid #bba27477; border-radius: 12px; background: #11191dea; box-shadow: 0 12px 38px #060f0d6b; padding: .75rem 1rem; text-align: center; }
.upper { top: max(58px, 13%); }
.lower { bottom: 7%; width: min(58rem, 94%); min-height: 9rem; padding: 1.1rem 1.3rem; }
h1, p { margin: .3rem 0 .6rem; }
h1 { color: #ecdcb1; font-size: 1.22rem; font-weight: 700; }
h1 small { font-size: .85rem; margin-left: .5rem; }
button { font: inherit; font-weight: 600; color: #ecdfbe; background: #302a25; border: 1px solid #bfaa7370; border-radius: 7px; padding: 9px 14px; cursor: pointer; }
button:not(:disabled):hover { background: #493d2e; border-color: #d7b879; }
button[data-focus="true"], button:focus-visible { outline: 2px solid #e9c979; outline-offset: 2px; }
button[aria-pressed="true"] { color: #fff1c9; background: #473a27; border-color: #d0b477; }
.primary, .primary:not(:disabled):hover { color: #20190e; background: #e8c580; border-color: #f2d390; }
button:disabled { cursor: default; opacity: .55; }
.options { display: flex; flex-wrap: wrap; justify-content: center; gap: .42rem; margin: .25rem 0 .6rem; }
.example { color: #e1d7b6; }
.dice-row { display: flex; justify-content: center; gap: .7rem; margin: .35rem 0; }
.dice-row span { display: block; color: #fff2c4; font: 3.4rem/1 serif; animation: reveal .55s both; animation-delay: var(--delay); }
.reveal p, .settlement { animation: reveal .5s both; animation-delay: var(--delay); }
@keyframes reveal { from { opacity: 0; translate: 0 .3rem; } to { opacity: 1; translate: 0 0; } }
.v-enter-active, .v-leave-active { transition: opacity .28s ease, translate .28s ease; }
.v-enter-from, .v-leave-to { opacity: 0; translate: 0 .35rem; }
.show-caption { position: absolute; bottom: 14%; width: 100%; text-align: center; color: #f3dc9f; text-shadow: 0 2px 8px #000; }
footer { position: absolute; bottom: 0; width: 100%; text-align: center; padding: .4rem 0; background: #11191de8; font: .8rem/1.2 sans-serif; }
.tracking-video { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.tracking-video.preview { position: absolute; z-index: 3; top: auto; right: 24px; bottom: 8%; width: 156px; height: 110px; opacity: 1; object-fit: contain; background: #10171d; border: 1px solid #d0ac664d; border-radius: 8px; transform: scaleX(-1); }
@media (max-width: 560px) { .upper { top: max(94px, 21%); } .lower { bottom: 6%; } .glass { padding: .65rem; } }
@media (prefers-reduced-motion: reduce) { .dice-row span, .reveal p, .settlement { animation: none; } .v-enter-active, .v-leave-active { transition: none; } }
.reveal { top: max(86px, 18%); overflow: visible; border-color: #cfa968a3; background: #101918ef; }
.result-title { position: absolute; justify-content: center; display: flex; left: 50%; top: -.96em; translate: -50% 0; color: #f4cb74; font: italic 700 clamp(2.1rem, 6vw, 4.1rem)/1 "Segoe Script", "Brush Script MT", cursive; text-shadow: 0 2px #856134, 0 5px 12px #000, 0 0 15px #e7aa4a75; }
.result-title span { display: block; transform: translateY(var(--rise)) rotate(var(--angle)); }
.dice-row { gap: clamp(.6rem, 2.6vw, 1.4rem); padding: 1.5rem .2rem .4rem; perspective: 600px; }
.dice-impact { width: clamp(3.5rem, 12vw, 6.6rem); aspect-ratio: 1; opacity: 0; animation: die-land .77s both; animation-delay: var(--delay); }
.die-face { width: 100%; height: 100%; display: grid; box-sizing: border-box; padding: 18%; gap: 11%;
  grid-template-rows: repeat(3, 1fr); grid-template-columns: repeat(3, 1fr);
  grid-template-areas: "tl tc tr" "ml m mr" "bl bc br"; border-radius: 17%;
  background: linear-gradient(150deg, #fff9e5 17%, #ead4a5 78%, #b2854b);
  border: 1px solid #fff0c9; box-shadow: inset 0 0 0 2px #fff4d5, inset -4px -5px 9px #70491d53, 0 6px 10px #0008;
}
.die-face i { display: block; border-radius: 50%; background: radial-gradient(circle at 65% 70%, #535852, #20201b 62%); box-shadow: inset 1px 2px 2px #000b; }
.number-die { width: 3.15rem; height: 3.15rem; padding: .22rem; }
@keyframes die-land {
  0% { opacity: 0; transform: translate3d(0, 54px, 220px) scale(2.15) rotateX(54deg) rotateZ(-30deg); }
  25% { opacity: 1; }
  74% { opacity: 1; transform: translate3d(0, 3px, 0) scale(.94) rotate(3deg); }
  87% { opacity: 1; transform: translateY(-6px) scale(1.03); }
  100% { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) { .dice-impact { animation: none; opacity: 1; } }
.result-title.has-verdict { animation: result-title-out .18s both; animation-delay: var(--verdict-delay); }
.verdict {
  position: absolute; left: 50%; top: -1.5rem; translate: -50% 0;
  z-index: 2; isolation: isolate; pointer-events: none; white-space: nowrap; opacity: 0;
}
.verdict.success {
  color: #ffdf69; font: 700 clamp(2.2rem, 6vw, 4rem)/1 "Segoe Script", "Brush Script MT", cursive;
  text-shadow: 0 0 6px #f9c533, 0 0 22px #e3a82b, 0 4px #63451b;
  animation: success-light 1.25s ease-out both; animation-delay: var(--verdict-delay);
}
.verdict.fail {
  font: 900 clamp(2.2rem, 6vw, 3.8rem)/1 Arial, sans-serif; letter-spacing: .06em; color: #89caff;
  text-shadow: 0 3px #234f85, 0 0 20px #4c9cffad;
  animation: fail-fall .66s cubic-bezier(.18,.72,.26,1.05) both; animation-delay: var(--verdict-delay);
}
.tear-drop {
  position: absolute; left: calc(var(--drop) * 16%); top: 72%; width: .32rem; height: .65rem;
  border-radius: 55% 55% 65% 65%; background: linear-gradient(#aacfff, #397dc9);
  box-shadow: 0 0 8px #77b9ff99; opacity: 0;
  animation: tear-fall 1s ease-in 2 both; animation-delay: calc(var(--verdict-delay) + var(--drop) * 100ms);
}
@keyframes result-title-out { to { opacity: 0; } }
@keyframes success-light {
  0% { opacity: 0; transform: scale(.8); }
  35% { opacity: 1; transform: scale(1.1); filter: brightness(1.45); }
  100% { opacity: 1; transform: scale(1); filter: brightness(1); }
}
@keyframes fail-fall {
  0% { opacity: 0; transform: translateY(-36px) scale(.91); }
  60% { opacity: 1; }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes tear-fall {
  0% { opacity: 0; transform: translate(0, -4px) scale(.7); }
  26% { opacity: .95; }
  100% { opacity: 0; transform: translate(var(--drift), 42px) scale(.72); }
}
@media (prefers-reduced-motion: reduce) {
  .result-title.has-verdict { animation: none; opacity: 0; }
  .verdict.success, .verdict.fail { animation: none; opacity: 1; }
  .tear-drop { display: none; }
}
</style>

<style scoped src="./diceSelection.css"></style>
<style scoped>
.dice-confirm-row {
  display: flex;
  justify-content: flex-end;
  margin-top: .85rem;
}
.lower button.dice-confirm {
  min-width: 7rem;
  min-height: 2.55rem;
  border: 1px solid #e0c48b;
  border-radius: 8px;
  background: linear-gradient(#f5dfab, #c59b57);
  color: #22180a;
  font-weight: 800;
}
.lower button.dice-confirm:disabled { opacity: .5; cursor: default; }
</style>

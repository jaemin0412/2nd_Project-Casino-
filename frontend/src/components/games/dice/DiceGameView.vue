<template>
  <main class="dice-game">
    <div ref="host" class="stage" aria-hidden="true"></div>
    <header class="game-brand">
      <span>CASH-NO</span>
      <strong>EMERALD DICE CLUB</strong>
      <small>{{ state.accountWallet ? '보유 칩 ' + format(state.balance) : '계정 잔액 확인 중…' }}</small>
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
        <small>검지 좌우로 이동 · 주먹으로 선택</small>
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
      <button :disabled="leaving" @click="exit">방으로 돌아가기 (Esc)</button>
    </GameSidePanel>
    <dialog ref="guide" class="dice-guide" aria-label="주사위 게임 방법">
      <h2>게임 방법 · 모션 안내</h2>
      <p>검지를 좌우로 움직여 항목을 고른 뒤 주먹을 쥐면 선택됩니다. 다음 선택 전에는 검지나 손바닥을 다시 보여주세요.</p>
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
          <span v-else-if="verdict === 'push'">PUSH</span>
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
            <button v-for="game in games" :key="game.id"
              :aria-pressed="selected === game.id" :data-focus="focused === game.id" @focus="focusOption(game.id)" @mouseenter="focusOption(game.id)" @click="focusOption(game.id)">
              <span class="game-name">{{ game.title }} <small lang="en">{{ game.english }}</small></span>
              <span class="game-dice-mark" aria-hidden="true">
                <span v-for="(_, index) in game.count" :key="index" class="die-face">
                  <i v-for="pip in pips[index + 2]" :key="pip" :style="{ gridArea: pip }"></i>
                </span>
              </span>
              <small v-if="game.id === 'CRAPS' && state.connected < 2" class="lock-note">혼자라면 딜러가 굴려요</small>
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
          <h1 class="bet-title">BETTING</h1>
          <p v-if="state.amount">{{ label(state.choice) }} · {{ format(state.amount) }}칩 · 베팅 완료</p>
          <template v-else>
            <template v-if="step === 'chip'">
              <p>베팅 금액 · 보유 칩 {{ format(state.balance) }}</p>
              <div class="options amount-options">
                <button v-for="value in chips" :key="value" :disabled="busy || !canAfford(value)"
                  :title="canAfford(value) ? format(value) + '칩 선택' : format(value) + '칩을 선택하기에는 잔액이 부족합니다'"
                  :class="['shared-chip', 'chip-' + value]" :data-focus="focused === 'chip-' + value" @click="focusOption('chip-' + value)">${{ format(value) }}</button>
              </div>
              <p v-if="!canAfford(chips[0])">최소 베팅에 필요한 100칩이 부족합니다.</p>
              <p v-else-if="!canAfford(chips.at(-1))" class="chip-limit-note">보유한 칩보다 큰 금액은 선택할 수 없어요.</p>
            </template>
            <template v-else>
              <div class="dice-stake-heading"><span>베팅 금액</span><strong>${{ format(amount) }}</strong></div>
              <p v-if="state.game === 'CHUCK'" class="dice-choice-note">고른 숫자가 여러 번 나오면 지급액도 커져요.</p>
              <p v-else class="dice-choice-note">어느 결과에 걸지 선택하세요.</p>
              <div class="options betting-options" :class="{ 'chuck-grid': state.game === 'CHUCK' }">
                <button v-for="[id, title] in selectedGame.choices" :key="id" :disabled="busy"
                  class="dice-bet-card" :class="{ 'dice-number-card': state.game === 'CHUCK' }"
                  :aria-pressed="focused === id" :data-focus="focused === id" @click="focusOption(id)">
                  <span class="dice-card-art" aria-hidden="true">
                    <span v-for="(face, index) in (choiceArt[id]?.dice || [Number(id)])" :key="index" class="die-face">
                      <i v-for="pip in pips[face]" :key="pip" :style="{ gridArea: pip }"></i>
                    </span>
                  </span>
                  <strong>{{ state.game === 'CHUCK' ? title + '번' : title }}</strong>
                  <small v-if="choiceArt[id]">{{ choiceArt[id].hint }}</small>
                </button>
              </div>
            </template>
          </template>
        </template>
        <template v-else-if="state.phase === 'SHOOT'">
          <h1>{{ state.point ? '목표 ' + state.point + ' · 7보다 먼저' : '첫 번째 주사위 굴림' }}</h1>
          <p v-if="state.dealerShoots">딜러가 주사위를 던집니다.</p>
          <button v-else-if="state.myTurn" :data-focus="focused === 'throw'" :disabled="busy" @click="send('throw')">주사위 던지기</button>
          <p v-else>다른 참가자가 주사위를 던질 차례예요.</p>
        </template>
        <template v-else-if="state.phase === 'RESULT'">
          <div v-if="state.amount" class="settlement"
            :class="state.net > 0 ? 'settled-win' : state.net < 0 ? 'settled-loss' : 'settled-refund'"
            :style="{ '--delay': revealDelay + state.dice.length * 490 + 'ms' }">
            <div class="dice-result-heading">
              <div><small>내 베팅 결과</small><h1>{{ state.net > 0 ? '적중' : state.net < 0 ? '미적중' : '베팅 반환' }}</h1></div>
              <div class="dice-result-net"><small>순손익</small><strong>{{ signed(state.net) }}칩</strong></div>
            </div>
            <div class="dice-result-detail"><span>주사위 판정 <strong>{{ outcome }}</strong></span><span>내 선택 <strong>{{ label(state.choice) }}</strong></span></div>
            <dl class="dice-wallet-receipt">
              <div><dt>베팅 차감</dt><dd class="receipt-debit">−{{ format(state.amount) }}</dd></div>
              <div><dt>돌려받은 칩</dt><dd :class="{ 'receipt-credit': state.amount + state.net > 0 }">{{ state.amount + state.net > 0 ? '+' : '' }}{{ format(state.amount + state.net) }}</dd></div>
              <div><dt>정산 후 잔액</dt><dd>{{ format(state.balance) }}</dd></div>
            </dl>
          </div>
        </template>
        <template v-else>
          <h1>{{ selectedGame.title }}</h1>
          <p>다음 판을 기다리는 중이에요.</p>
        </template>
        <div v-if="!state.game || (state.phase === 'BETTING' && !state.amount)" class="dice-confirm-row">
          <button v-if="canReturnByGesture && step === 'chip'" type="button" class="dice-back"
            :disabled="busy || leaving" @click="backToGames">게임 다시 선택</button>
          <button type="button" class="dice-confirm" :disabled="!canConfirm" @click="confirm">선택</button>
        </div>
      </section>
    </Transition>

    <p v-if="state.phase === 'SHUFFLE' || state.phase === 'ROLL'" class="show-caption">
      {{ state.game === 'CRAPS' ? '주사위가 준비되었습니다' : state.phase === 'ROLL' ? '주사위가 멈추는 중…' : '딜러가 주사위를 섞습니다' }}
    </p>
    <footer>{{ error || (busy ? '선택을 처리하는 중…' : inputHint) }}</footer>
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
import { games, pips } from '../../../games/dice/guide.js';
import { createDiceStage } from '../../../three/games/dice/diceStage.js';

const emit = defineEmits(['exit', 'balance']);
const chips = [100, 500, 1000, 5000];
const choiceArt = {
  SMALL: { dice: [1, 2, 3], hint: '합계 4–10 · 예시' },
  BIG: { dice: [4, 5, 6], hint: '합계 11–17 · 예시' },
  TRIPLE: { dice: [3, 3, 3], hint: '세 주사위가 같은 눈' },
  PASS: { dice: [3, 4], hint: '첫 굴림 7 · 성공 예시' },
  DONT_PASS: { dice: [1, 2], hint: '첫 굴림 3 · 실패 예시' },
};
const state = ref({ connected: 0, dice: [] });
const selected = ref('SIC_BO');
const step = ref('chip');
const amount = ref(100), focused = ref('SIC_BO');
const busy = ref(false), leaving = ref(false), error = ref(''), cameraStatus = ref('off');
const cameraOn = computed(() => cameraStatus.value === 'on');
const handPresent = ref(false), facePresent = ref(false), headCalibrated = ref(false);
const headEnabled = useGameCameraSetting('dice', 'headEnabled', true), headGain = useGameCameraSetting('dice', 'headGain', 2.6), headReverse = useGameCameraSetting('dice', 'headReverse', false);
const swapHand = useGameCameraSetting('dice', 'swapHand', false), preview = useGameCameraSetting('dice', 'preview', false), handSensitivity = useGameCameraSetting('dice', 'handSensitivity', 1);
const host = ref(), video = ref(), guide = ref(), stage = shallowRef();
const gesture = new DiceMenuGesture();
const abort = new AbortController();
let camera, pollTimer, dead = false, consecutivePollErrors = 0;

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
const showDice = computed(() => state.value.dice?.length > 0 && ['RESULT', 'SHOOT'].includes(state.value.phase));
const showLower = computed(() => !['SHUFFLE', 'ROLL'].includes(state.value.phase) && (state.value.phase !== 'RESULT' || Boolean(state.value.amount)));
const total = computed(() => state.value.dice?.reduce((sum, die) => sum + die, 0));
const revealDelay = computed(() => state.value.game === 'CRAPS' ? 120 : 850);
const verdict = computed(() => {
  if (state.value.phase !== 'RESULT' || !state.value.amount || state.value.net == null) return '';
  return state.value.net > 0 ? 'success' : state.value.net < 0 ? 'fail' : 'push';
});
const canReturnByGesture = computed(() => state.value.phase === 'BETTING' && !state.value.amount);
const inputHint = computed(() => {
  if (!cameraOn.value) return '클릭 또는 방향키 · Enter로 선택';
  const controls = '검지 좌우로 이동 · 주먹으로 선택';
  return canReturnByGesture.value ? controls + (step.value === 'chip' ? ' · V 손짓으로 게임 선택' : ' · 검지 아래로 게임 선택') : controls;
});
const verdictDelay = computed(() => revealDelay.value + Math.max(0, state.value.dice.length - 1) * 490 + 770 + 'ms');
const revealKey = computed(() => [state.value.game, state.value.round, state.value.started, step.value].join(':'));
const format = number => Number(number || 0).toLocaleString('ko-KR');
const canAfford = value => Number(state.value.balance) >= value;
const diceErrors = {
  DICE_ROUND_CHANGED: '판이 바뀌었어요. 다시 선택해 주세요.',
  DICE_ACTION_UNAVAILABLE: '지금은 이 동작을 할 수 없어요.',
  DICE_BET_CLOSED: '베팅이 마감됐어요. 다음 판에 참여할 수 있어요.',
  DICE_INVALID_BET: '베팅 구역과 칩 금액을 다시 선택해 주세요.',
  DICE_INVALID_NUMBER: '베팅 금액을 다시 선택해 주세요.',
  DICE_INSUFFICIENT_CHIPS: '선택한 금액만큼 보유 칩이 없습니다.',
  DICE_SETTLEMENT_FAILED: '칩 정산을 완료하지 못했어요. 잠시 뒤 잔액을 다시 확인해 주세요.',
};
function diceError(err, action) {
  const status = err.response?.status;
  const message = err.response?.data?.message;
  if (diceErrors[message]) return diceErrors[message];
  if (status === 401 || status === 403) return '다이스에 접속할 수 없어요. 로그인 상태를 확인해 주세요.';
  return {
    bet: '베팅을 완료하지 못했어요. 남은 칩과 베팅 상태를 확인해 주세요.',
    select: '게임에 입장하지 못했어요. 다시 선택해 주세요.',
    throw: '주사위를 던지지 못했어요. 현재 차례를 확인해 주세요.',
  }[action] || '요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
}
const signed = number => (number > 0 ? '+' : '') + format(number);
const label = id => selectedGame.value.choices.find(([key]) => id === key)?.[1] || id;
const outcome = computed(() => ({
  SMALL: '작음', BIG: '큼', TRIPLE: '세 눈이 같아요 · 작음과 큼 제외',
  NUMBER: '같은 숫자를 찾아보세요', POINT: '목표 ' + state.value.point,
  CONTINUE: '목표도 7도 아니어서 한 번 더', PASS: '슈터 성공', DONT_PASS: '슈터 실패',
  DONT_PUSH: '첫 굴림 12 · 실패 베팅은 반환', CANCELLED: '참가 인원 부족 · 베팅 반환',
})[state.value.outcome] || '');
const commands = computed(() => {
  if (!state.value.game) return games.map(game => [game.id, () => enterGame(game.id)]);
  if (state.value.phase === 'BETTING' && !state.value.amount) {
    if (step.value === 'chip') return chips.filter(canAfford)
      .map(value => ['chip-' + value, () => chooseChip(value)]);
    return selectedGame.value.choices.map(([id]) => [id, () => chooseResult(id)]);
  }
  if (state.value.myTurn) return [['throw', () => send('throw')]];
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
  if (!state.value.accountWallet) return;
  void send('select', { game });
}
function chooseChip(value) {
  if (!canAfford(value)) return;
  amount.value = value;
  step.value = 'choice';
}
function backToGames() {
  if (!canReturnByGesture.value || busy.value || leaving.value) return;
  gesture.block();
  void send('menu');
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
const canConfirm = computed(() => !busy.value && !leaving.value
  && commands.value.some(([id]) => id === focused.value)
  && state.value.accountWallet);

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
  if (event.key === 'Escape') {
    if (document.querySelector('dialog[open]')) return;
    event.preventDefault();
    void exit();
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  } else if (event.key === 'Enter') confirm();
}
function publish(next) {
  if (dead || leaving.value || !next?.accountWallet || next.now < (state.value.now || 0)) return;
  state.value = { ...next, received: Date.now(), dice: next.dice || [] };
  if (next.accountWallet && Number.isFinite(next.balance)) emit('balance', next.balance);
  stage.value?.sync(state.value);
}
async function openGameSelection() {
  try {
    const response = await api.post('/dice/actions', { action: 'menu' }, { signal: abort.signal, timeout: 5000 });
    if (dead || leaving.value) return;
    const initial = response.data?.data;
    if (!initial?.accountWallet) {
      error.value = '계정 칩 서비스에 연결하는 중이에요.';
      clearTimeout(pollTimer);
      pollTimer = setTimeout(openGameSelection, 1500);
      return;
    }
    consecutivePollErrors = 0;
    error.value = '';
    publish(initial);
    void poll();
  } catch (e) {
    if (dead || leaving.value || abort.signal.aborted) return;
    const status = e.response?.status;
    error.value = status === 500
      ? '주사위 서버 오류(500) · 서버 로그 확인 필요'
      : diceError(e, 'select');
    clearTimeout(pollTimer);
    pollTimer = setTimeout(openGameSelection, 3000);
  }
}

async function poll() {
  if (dead || leaving.value || abort.signal.aborted) return;
  let nextDelay = 550;
  try {
    const response = await api.get('/dice/state', { signal: abort.signal, timeout: 5000 });
    const next = response.data?.data;
    if (!next?.accountWallet) {
      throw new Error('MISSING_WALLET');
    }
    consecutivePollErrors = 0;
    error.value = '';
    publish(next);
  } catch (e) {
    if (dead || leaving.value || abort.signal.aborted) return;
    consecutivePollErrors += 1;
    const status = e.response?.status;
    error.value = status === 500
      ? `주사위 서버 오류(500) · 재시도 ${consecutivePollErrors}회`
      : '주사위 서버에 연결하지 못했습니다.';
    nextDelay = Math.min(10000, 1000 * (2 ** Math.min(consecutivePollErrors - 1, 3)));
  } finally {
    if (!dead && !leaving.value && !abort.signal.aborted) {
      clearTimeout(pollTimer);
      pollTimer = setTimeout(poll, nextDelay);
    }
  }
}

async function send(action, fields = {}) {
  if (busy.value || leaving.value || dead) return;
  busy.value = true;
  error.value = '';
  try {
    const response = await api.post(
      '/dice/actions',
      { action, round: state.value.round, stage: state.value.started, ...fields },
      { signal: abort.signal, timeout: 7000 }
    );
    consecutivePollErrors = 0;
    publish(response.data?.data);
  } catch (e) {
    if (!dead && !leaving.value && !abort.signal.aborted) {
      error.value = diceError(e, action);
    }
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
  if (document.querySelector('dialog[open]')) {
    gesture.block();
    return;
  }
  if (data.points === undefined) return;
  if (busy.value || leaving.value || !commands.value.length) {
    gesture.block();
    return;
  }
  const context = [state.value.game, state.value.phase, state.value.started, step.value].join(':');
  const result = gesture.update({ ...data, now, context, allowBack: canReturnByGesture.value && step.value === 'chip', aspect: video.value.videoWidth / video.value.videoHeight || 4 / 3 });
  if ((result.back || result.undo) && canReturnByGesture.value) {
    backToGames();
    return;
  }
  if (result.move) move(result.move);
  else if (result.select) confirm();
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
  if (leaving.value || dead) return;
  leaving.value = true;
  clearTimeout(pollTimer);
  abort.abort();
  try {
    const response = await api.post('/dice/actions', { action: 'leave' }, { timeout: 2500 });
    const latest = response.data?.data;
    if (latest?.accountWallet && Number.isFinite(latest.balance)) emit('balance', latest.balance);
  } catch {
    // The server expires disconnected participants even if the leave request fails.
  } finally {
    if (!dead) emit('exit');
  }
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
  void openGameSelection();
});
onBeforeUnmount(() => {
  dead = true;
  clearTimeout(pollTimer);
  abort.abort();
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
.lower { bottom: 7%; width: min(64rem, 94%); min-height: min(15rem, 36dvh); max-height: 56dvh; overflow: auto; padding: 1.1rem 1.3rem; align-content: center; }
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
.dice-bet-card {
  min-width: clamp(80px, 15vw, 145px);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 5px;
  padding: 9px 10px;
  border: 1px solid #b89965a1;
  border-radius: 10px;
  background: radial-gradient(ellipse at 50% 0%, #345647, #162d28 78%);
  color: #fff0ce;
}
.dice-bet-card[data-focus="true"] { outline: 2px solid #efd18a; outline-offset: 2px; }
.dice-bet-card small { color: #e6d7b4; font-size: .71rem; }
.dice-card-art { display: flex; gap: 3px; }
.dice-card-art .die-face { width: clamp(16px, 2.6vw, 26px); height: clamp(16px, 2.6vw, 26px); }
.dice-stake-heading { display:flex; align-items:center; justify-content:center; gap:8px; color:#ded6bc; font-size:.86rem; }
.dice-stake-heading strong { color:#ffe2a0; border:1px solid #bc9c6066; background:#162b24; border-radius:20px; padding:3px 10px; font-variant-numeric:tabular-nums; }
.dice-choice-note { color:#e0e6da; font-size:.82rem; }
.chuck-grid { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); width:min(100%,590px); margin-inline:auto; gap:clamp(5px,1vw,12px); }
.chuck-grid .dice-number-card { min-width:0; min-height:clamp(63px,11dvh,88px); padding:8px 3px; background:radial-gradient(ellipse at 50% 0%, #3b5f4b, #132c24 82%); box-shadow: inset 0 1px #fff2c52b, 0 4px 10px #0005; }
.chuck-grid .dice-card-art .die-face { width:clamp(21px,3vw,34px); height:clamp(21px,3vw,34px); }
.chuck-grid .dice-number-card[data-focus="true"] { background:linear-gradient(#5a5132,#312920); border-color:#e5c380; }
@media (max-width: 530px) { .chuck-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }
.chip-limit-note { color: #e8d8b1; font-size: .82rem; }
.dice-result-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; text-align: left; }
.dice-result-heading h1 { font-size: clamp(1.4rem, 3vw, 2rem); margin: 0; }
.dice-result-heading small, .dice-result-detail span { color: #dbd6c4; }
.dice-result-net { text-align: right; display: grid; gap: 3px; }
.dice-result-net strong { color: #f1e5c9; font-size: clamp(1.1rem, 2.8vw, 1.55rem); font-variant-numeric: tabular-nums; }
.settled-win .dice-result-net strong { color: #ffdc83; }
.settled-loss .dice-result-net strong { color: #a8d5fe; }
.dice-result-detail { display: flex; gap: 6px 18px; flex-wrap: wrap; text-align: left; padding-block: 6px; font-size: .84rem; }
.dice-result-detail strong { margin-inline-start: 4px; color: #fff2ce; }
.dice-wallet-receipt { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px; margin: 5px 0 0; }
.dice-wallet-receipt div { padding: 6px 2px; border: 1px solid #bda57245; border-radius: 7px; background: #10271e; }
.dice-wallet-receipt div:last-child { border-color: #caac70; }
@media (max-width: 560px) { .lower { padding: .75rem; } .dice-wallet-receipt { gap: 4px; } }
.dice-wallet-receipt div { display: grid; justify-items: center; min-width: 0; }
.dice-wallet-receipt dt { color: #d9cba8; font-size: .75rem; }
.dice-wallet-receipt dd { margin: 0; color: #fff3d3; font-weight: 700; font-variant-numeric: tabular-nums; }
.verdict.push{color:#f7e1b6;font:900 clamp(2.2rem,6vw,3.8rem)/1 Arial,sans-serif;letter-spacing:.06em;text-shadow:0 3px #73582d,0 0 15px #e6c38470;animation:fail-fall .66s both;animation-delay:var(--verdict-delay)}
.receipt-debit{color:#a8d5fe!important}.receipt-credit,.settled-win .dice-result-net strong{color:#ff737d!important}
@media(prefers-reduced-motion:reduce){.verdict.push{animation:none;opacity:1}}
</style>

<style scoped src="./diceSelection.css"></style>
<style scoped>
.dice-confirm-row {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: .85rem;
}
.lower button.dice-back {
  margin-inline-end: auto;
  min-height: 2.55rem;
  padding-inline: 16px;
  border: 1px solid #bca16d88;
  background: #1b302a;
  color: #f0dfb7;
  border-radius: 8px;
}
.lower button.dice-back:hover:not(:disabled) { background: #2c493b; }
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
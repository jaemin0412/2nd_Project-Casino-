<template>
  <main class="bj-game">
    <div ref="host" class="bj-canvas"></div>
    <section v-if="!loaded" class="loading">
      <h1>공동 블랙잭 테이블 준비 중</h1>
      <p>{{ bootError || '테이블·딜러·오른손을 준비합니다.' }}</p>
      <div class="gauge"><i :style="{ width: progress + '%' }"></i></div>
      <b>{{ progress }}%</b><button @click="exit">방으로 돌아가기</button>
    </section>
    <template v-else>
      <header class="bj-brand">
        <strong>BLACKJACK</strong>
        <span>좌석 {{ state?.mySeat || '—' }} · 라운드 {{ state?.roundNo || '—' }}</span>
        <b>{{ phaseText }}<template v-if="state?.phase === 'BETTING'"> · {{ seconds }}초</template></b>
        <span v-if="state?.activeSeat">{{ turnText }}</span>
      </header>
      <aside class="players">
        <h3>참가자 <span>{{ state?.participants?.length || 0 }}/6</span></h3>
        <div
          v-for="p in state?.participants || []"
          :key="p.seatNo"
          :class="['person', { self: p.self, active: state.activeSeat === p.seatNo }]"
        >
          <b>{{ p.seatNo }} · {{ p.nickname }} {{ p.self ? '· 나' : '' }}</b
          ><span>{{
            !p.connected
              ? '연결 대기'
              : state.activeSeat === p.seatNo
                ? '진행 중'
                : p.confirmed
                  ? '베팅 완료'
                  : '대기'
          }}</span
          ><small v-for="h in p.hands" :key="h.id"
            >{{ h.split ? '분리 패 · ' : ''
            }}{{ h.score == null ? '카드 확인 중' : h.score + '점' }} ·
            {{ h.wager.toLocaleString() }} 칩 {{ h.status === 'BUST' ? '· 버스트' : '' }}</small
          >
        </div>
      </aside>
      <GameSidePanel class="camera-panel" fixed>
        <button @click="showHelp = true">게임 방법 · 모션 안내</button
        ><button
          :disabled="cameraState === 'loading' || cameraState === 'permission'"
          @click="toggleCamera"
        >
          {{
            cameraState === 'on'
              ? '카메라 끄기'
              : cameraState === 'off' || cameraState === 'error'
                ? '카메라 연결'
                : '카메라 준비 중…'
          }}</button
        ><span>{{ handPresent ? (swapHand ? '● 왼손 인식 중' : '● 오른손 인식 중') : swapHand ? '○ 왼손을 보여주세요' : '○ 오른손을 보여주세요' }}</span
        ><small class="input-feedback">{{ inputHint }}</small
        ><span>{{
          facePresent
            ? headCalibrated
              ? '● 시선 보정 완료'
              : '정면을 잠깐 유지하세요'
            : '○ 얼굴 인식 대기'
        }}</span
        ><label
          >시선 감도
          <input type="range" min="1" max="4" step=".2" v-model.number="headGain" /></label
        ><button @click="scene?.calibrate()">정면 보정</button>
        <div class="look">
          <button @click="scene?.lookSide(-1)">왼쪽</button
          ><button @click="scene?.lookSide(0)">정면</button
          ><button @click="scene?.lookSide(1)">오른쪽</button>
        </div>
      <GameCameraOptions v-model:preview="preview" v-model:left-hand="swapHand" v-model:head-look="headEnabled" :active="cameraState === 'on'">
        <video ref="video" autoplay muted playsinline aria-hidden="true"></video>

      </GameCameraOptions>
        <details>
          <summary>인식 설정</summary>
          <label><input type="checkbox" v-model="headReverse" /> 좌우 시선 반전</label
          ><small>{{ fps }}fps · 검지 좌우 이동 · 멈춘 뒤 주먹으로 선택</small>
        </details>
        <small v-if="cameraError">{{ cameraError }}</small>
      </GameSidePanel>
      <p v-if="mouseReveal" class="mouse-reveal-hint" role="status">
        {{ mouseFlipping ? '카드 확인 중…' : '테이블에서 뒷면 카드를 눌러 들춰보세요.' }}
      </p>
      <section v-else-if="openHand && state.phase === 'PLAYER_TURNS'" class="peek-panel">
        <strong>{{ openHand.peekIndex > 1 ? '추가 카드' : '내 두 번째 카드' }} · 직접 들춰보기</strong>
        <p>주먹으로 집기 → 엄지·검지로 천천히 들춰보기</p>
        <p class="instant-hint">바로 공개를 원하면 V를 하세요</p>
        <div class="peek-status">
          {{
            manualMode
              ? '슬라이더 조절 중 · 시선 고정'
              : gestureState.holding
                ? '카드 확인 중 · 시선 고정'
                : gestureState.present
                  ? '손모양 대기'
                  : '버튼과 슬라이더로도 확인할 수 있습니다.'
          }}
          · {{ Math.round(peekProgress * 100) }}%
        </div>
        <button @click="manualGrip">슬라이더로 조절</button>
        <button v-if="manualMode" @click="resumeMotion">손모션으로 전환</button>
        <input
          aria-label="카드 오픈 각도"
          type="range"
          min="0"
          max="100"
          :value="Math.round(peekProgress * 100)"
          @input="manualPeek"
        /><button :disabled="busy" @click="openCard">완전히 공개</button>
      </section>
      <section v-if="error || cameraError" class="notice" role="status">
        {{ error || cameraError
        }}<button v-if="pending && !busy" @click="retry">같은 요청 다시 확인</button>
      </section>
      <footer class="bj-controls">
        <div class="balance">
          보유 <b>{{ Number(state?.chipBalance || 0).toLocaleString() }}</b> 칩
          <span>딜러 {{ state?.dealerScore == null ? '?' : state.dealerScore }}점</span>
        </div>
        <section v-if="cameraState !== 'on' && state?.phase === 'BETTING' && state.eligible && !state.confirmed"
          class="mouse-bet" aria-label="마우스 베팅">
          <div class="mouse-bet-heading"><b>마우스 베팅</b><span>칩을 눌러 담고 베팅을 확정하세요.</span></div>
          <div class="chips">
            <button
              v-for="c in CHIP_DENOMS"
              :key="c.value"
              :class="['shared-chip', 'chip-' + c.value, { selected: betAmount === c.value }]"
              :disabled="busy || !!pending || state.chipBalance < c.value"
              @click="
                betAmount = c.value;
                bet(c.value);
              "
            >
              ${{ c.value.toLocaleString() }}
            </button>
          </div>
          <div class="mouse-bet-actions">
            <strong>{{ (state.myHands?.reduce((n, h) => n + h.wager, 0) || 0).toLocaleString() }} 칩</strong>
            <button :disabled="!canConfirm" @click="undo()">직전 칩 취소</button>
            <button class="primary" :disabled="!canConfirm" @click="confirmBet">베팅 확정</button>
          </div>
        </section>
        <small v-else-if="state?.phase === 'BETTING' && state.eligible && !state.confirmed">
          주먹으로 칩 놓기 · V 손짓으로 베팅 확정
        </small>
        <template v-else-if="state?.phase === 'PLAYER_TURNS'"
          ><div class="my-hands">
            <div
              v-for="h in state.myHands"
              :key="h.id"
              :class="{ active: h.id === state.activeHandId }"
            >
              <b
                >{{ h.split ? '분리 패' : '내 패' }} · {{ h.score == null ? '?' : h.score }}
                {{ h.soft ? 'SOFT' : '' }}</b
              ><span>{{ h.cards.map((c) => (c ? label(c) : '뒷면')).join(' · ') }}</span
              ><small>{{ h.wager.toLocaleString() }} 칩 {{ h.doubled ? '· DOUBLE' : '' }}</small>
            </div>
          </div>
          <div class="actions">
            <button
              v-for="a in ['HIT', 'STAND', 'DOUBLE', 'SPLIT']"
              :key="a"
              :class="{ primary: a === 'STAND' }"
              :disabled="busy || !allowed.includes(a) || showHelp"
              @click="act(a)"
            >
              {{ actionNames[a] }}
            </button>
          </div>
          <small>{{
            allowed.includes('HIT')
              ? '검지로 행동을 고르고 손바닥을 보인 뒤 주먹을 쥐세요.'
              : openHand
                ? '뒷면 카드를 먼저 확인하세요.'
                : '다른 플레이어의 차례입니다.'
          }}</small></template
        >
        <p v-else-if="state?.phase !== 'RESULT'">
          {{
            state?.confirmed
              ? '베팅을 확정했습니다. 공용 딜러의 진행을 기다려주세요.'
              : '현재 판을 관전합니다. 다음 베팅 시간에 참여할 수 있습니다.'
          }}
        </p>
        <div class="exit">
          <button :disabled="closing" @click="exit">
            {{ closing ? '복귀 중…' : '방으로 돌아가기' }}</button><small
            >진행 중 나가면 STAND로 처리하고 서버에서 정산합니다.</small
          >
        </div>
      </footer>
      <section
        v-if="state?.phase === 'RESULT' && state.result"
        :key="state.roundId"
        class="result-overlay"
      >
        <div class="result-card" :class="{ win: resultNet > 0, loss: resultNet < 0 }" role="status">
          <span class="result-round">라운드 {{ state.roundNo }}</span>
          <strong>{{ resultTitle }}</strong>
          <b v-if="state.myHands?.length" class="result-net">
            {{ resultNet > 0 ? '+' : '' }}{{ resultNet.toLocaleString() }} 칩
          </b>
          <div v-if="state.dealerScore != null" class="result-scores">
            <span>딜러 <b>{{ state.dealerScore }}점</b></span>
            <span v-for="(h, i) in state.myHands" :key="h.id">
              {{ h.split ? '내 패 ' + (i + 1) : '내 패' }} <b>{{ h.score }}점</b>
            </span>
          </div>
        </div>
      </section>
    </template>

    <dialog v-if="showHelp" open class="help">
      <button class="x" aria-label="게임 설명 닫기" @click="showHelp = false">×</button>
      <h2>함께 하는 블랙잭</h2>
      <p>
        최대 6명이 같은 딜러를 상대합니다. 점수는 21을 넘지 않고 딜러보다 높으면 승리합니다. A는 1
        또는 11, J·Q·K는 10점입니다.
      </p>
      <p>베팅은 최대 25초입니다. 모두 확정하면 바로 배분하고, 카드 공개와 행동 선택에는 제한시간이 없습니다.</p>
      <p>
        일반 승리 원금 포함 2배, 최초 두 장 블랙잭은 2.5배, 무승부는 원금을 돌려받습니다. 딜러는
        소프트 17에도 멈춥니다.
      </p>
      <p>
        DOUBLE은 추가 베팅 후 한 장만 받습니다. SPLIT은 같은 랭크 두 장을 두 패로 나누고 같은 금액을
        추가합니다. 재분리는 없으며 A 분리는 한 장씩만 받습니다. 분리 후 21은 일반 21입니다.
      </p>
      <h3>손모션 안내</h3>
      <p>
        검지 좌우 손짓으로 메뉴를 이동하고, 주먹을 짧게 쥐면 칩 한 개를 베팅합니다. 아래로 움직이면
        마지막 칩 한 개를 취소합니다. 주먹을 2초 유지하면 0.3초마다 연속 베팅하며 손을 펴면
        멈춥니다. 작은 좌우 이동으로 메뉴를 고르며 이동 뒤 0.2초간 다음 입력을 쉬어갑니다. 베팅은
        25초를 끝까지 유지합니다.
      </p>
      <p>
        뒷면 카드는 주먹으로 바로 집기 → 엄지·검지를 벌려 천천히 확인합니다. 모으면 닫히고
        손가락을 펴면 내려놓습니다. 바로 공개를 원하면 V를 하세요. 슬라이더로도 확인할 수 있습니다.
      </p>
      <p>
        내 차례에 검지로 HIT·STAND·DOUBLE·SPLIT을 골라 주먹으로 선택합니다. H·S·D·P 단축키도
        가능합니다.
      </p>
      <p>
        베팅 후 이탈해도 판은 서버에서 계속됩니다. 새로고침하면 진행 중인 테이블로 재접속할 수
        있습니다. 서버 재시작으로 중단된 미정산 베팅은 환불 복구합니다.
      </p>
    </dialog>
  </main>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue';
import { BlackjackScene } from '../../../three/games/blackjack/scene.js';
import { BLACKJACK_INDEX_NAVIGATION, MenuGesture } from '../../../three/games/blackjack/menuGesture.js';
import { CardGesture, fingers } from '../../../three/games/blackjack/cardGesture.js';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { useBlackjackTable } from '../../../composables/games/blackjack/useBlackjackTable.js';
import GameCameraOptions from '../common/GameCameraOptions.vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import '../common/chipVisual.css';
import { CHIP_DENOMS } from '../../../games/common/chips.js';
const props = defineProps({ roomId: { type: Number, required: true } }),
  emit = defineEmits(['exit', 'balance', 'settled']);
const host = ref(null),
  video = ref(null),
  loaded = ref(false),
  progress = ref(0),
  bootError = ref(''),
  closing = ref(false),
  showHelp = ref(false),
  betAmount = ref(500);
const cameraState = ref('off'),
  cameraError = ref(''),
  handPresent = ref(false),
  facePresent = ref(false),
  headCalibrated = ref(false),
  headEnabled = useGameCameraSetting('blackjack', 'headEnabled', true),
  headGain = useGameCameraSetting('blackjack', 'headGain', 2.6),
  headReverse = useGameCameraSetting('blackjack', 'headReverse', false),
  swapHand = useGameCameraSetting('blackjack', 'swapHand', false),
  preview = useGameCameraSetting('blackjack', 'preview', true),
  fps = ref(0),
  now = ref(performance.now()),
  gestureState = ref({}),
  peekProgress = ref(0);
let scene,
  camera,
  dead = false,
  clockTimer,
  lastHand = 0,
  settledRound = null;
const gesture = new CardGesture();
const menuGesture = new MenuGesture({ directFist: true, navigation: BLACKJACK_INDEX_NAVIGATION });
const inputHint = ref('검지 좌우로 선택 · 주먹으로 베팅');
const manualMode = ref(false);
let victorySince = null;
let victoryHeld = false;
const canEditBet = computed(() => state.value?.phase === 'BETTING'
  && state.value.eligible && !state.value.confirmed
  && !busy.value && !pending.value && !closing.value && !showHelp.value);
const canConfirm = computed(() => canEditBet.value && state.value.undoCount > 0);

function confirmBet() {
  if (canConfirm.value) void confirm();
}
const table = useBlackjackTable(props.roomId, {
  onBalance: (v) => emit('balance', v),
  onState: (s) => {
    scene?.sync(s);
    if (s.phase === 'RESULT' && settledRound !== s.roundId) {
      settledRound = s.roundId;
      emit('settled', s);
    }
  },
});
const { state, error, busy, pending, bet, confirm, undo, retry } = table;
watch(betAmount, (v) => scene?.setBetAmount(v));
watch([busy, showHelp], () => scene?.setInputBlocked(busy.value || showHelp.value));
const allowed = computed(() => state.value?.allowedActions || []),
  openHand = computed(() => state.value?.myHands?.find((h) => h.canOpen)),
  seconds = computed(() =>
    Math.max(
      0,
      Math.ceil(
        ((state.value?.deadline || 0) -
          (state.value?.serverTime || 0) -
          (now.value - (state.value?.receivedAt || now.value))) /
          1000,
      ),
    ),
  );
const phaseText = computed(
  () =>
    ({
      WAITING: '참가자 대기',
      SHUFFLING: '딜러 셔플',
      BETTING: '베팅 시간',
      DEALING: '카드 배분',
      PLAYER_TURNS: '플레이어 차례',
      DEALER: '딜러 카드 공개',
      RESULT: '라운드 결과',
    })[state.value?.phase] || '테이블 연결 중',
);
const turnText = computed(() =>
  state.value?.activeSeat
    ? state.value.activeSeat === state.value.mySeat
      ? '내 차례'
      : state.value.activeSeat + '번 좌석 차례'
    : '모두 같은 딜러와 플레이합니다',
);
const resultNet = computed(() => (state.value?.myHands || []).reduce((total, hand) => total + (hand.netProfit || 0), 0));
const resultTitle = computed(() => {
  if (state.value?.result?.cancelled) return '베팅 없이 종료';
  const hands = state.value?.myHands || [];
  if (!hands.length) return '관전 라운드 종료';
  if (resultNet.value > 0) return '승리';
  if (resultNet.value < 0) return hands.every(hand => hand.status === 'BUST') ? '버스트' : '패배';
  return hands.every(hand => !hand.netProfit) ? '무승부 · 원금 반환' : '정산 차액 없음';
});
watch(
  () => openHand.value ? [openHand.value.id, openHand.value.peekIndex ?? 1].join(':') : null,
  () => {
    manualMode.value = false;
    gesture.reset();
    updatePeek({ holding: false, progress: 0 });
  },
);
const mouseReveal = computed(() => cameraState.value !== 'on' && !!openHand.value);
const mouseFlipping = ref(false);
let mouseFlipFrame = 0;

watch(mouseReveal, enabled => {
  cancelAnimationFrame(mouseFlipFrame);
  mouseFlipping.value = false;
  scene?.setMouseReveal(enabled);
});

function flipClickedCard() {
  if (!mouseReveal.value || mouseFlipping.value || busy.value || pending.value || showHelp.value) return;
  const hand = openHand.value;
  const started = performance.now();
  mouseFlipping.value = true;
  function flip(now) {
    if (dead || closing.value || showHelp.value || !mouseReveal.value
      || openHand.value?.id !== hand.id || openHand.value?.peekIndex !== hand.peekIndex) {
      mouseFlipping.value = false;
      updatePeek({ holding: false, progress: 0 });
      return;
    }
    const progress = Math.min(1, (now - started) / 780);
    updatePeek({ holding: true, progress });
    if (progress < 1) mouseFlipFrame = requestAnimationFrame(flip);
    else void openCard().finally(() => { mouseFlipping.value = false; });
  }
  mouseFlipFrame = requestAnimationFrame(flip);
}

const actionNames = {
  HIT: 'HIT · 한 장 더',
  STAND: 'STAND · 멈추기',
  DOUBLE: 'DOUBLE · 두 배',
  SPLIT: 'SPLIT · 패 나누기',
};
const label = (c) => (({ S: '♠', H: '♥', D: '♦', C: '♣' })[c[0]] || '') + c.slice(1);
function updatePeek(value) {
  peekProgress.value = value.progress || 0;
  scene?.setPeek({ ...value, handId: openHand.value?.id, index: openHand.value ? openHand.value.peekIndex ?? 1 : null });
}
function resumeMotion() {
  manualMode.value = false;
  gesture.reset();
  updatePeek({ holding: false, progress: 0 });
}
function manualGrip() {
  if (!openHand.value) return;
  manualMode.value = true;
  gesture.finish();
  updatePeek({ holding: true, progress: peekProgress.value });
}
function manualPeek(e) {
  if (!openHand.value) return;
  manualMode.value = true;
  gesture.finish();
  const progress = Number(e.target.value) / 100;
  updatePeek({ holding: true, progress });
  if (progress >= 0.99) openCard();
}
async function openCard() {
  const h = openHand.value;
  if (!h || busy.value || showHelp.value) return;
  const ok = await table.action('OPEN', h.id);
  manualMode.value = false;
  gesture.finish();
  updatePeek({ holding: false, progress: ok ? 1 : 0 });
}
async function act(action) {
  if (!busy.value && !showHelp.value && allowed.value.includes(action)) await table.action(action);
}
function onFrame(data) {
  if (dead) return;
  scene?.faceFrame(data);
  if (data.faceSampled) facePresent.value = !!data.face;
  if (data.inputFps != null) fps.value = Math.round(data.inputFps);
  if (data.points === undefined) return;
  handPresent.value = !!data.points;
  if (data.points) lastHand = performance.now();
  if (!data.points) {
    victorySince = null;
    inputHint.value = data.wrongHand ? '선택한 손을 보여주거나 왼손 사용 설정을 확인하세요.' : '손 전체를 카메라 화면 안에 보여주세요.';
    if (!openHand.value) menuGesture.update({ points: null, now: performance.now(), context: scene?.menuContext() });
    return;
  }
  if (showHelp.value || busy.value || manualMode.value) return;
  const [index, middle, ring, pinky] = fingers(data.points, data.aspect || 4 / 3);
  const victory = index && middle && !ring && !pinky;
  if (!victory) {
    victorySince = null;
    victoryHeld = false;
  }
  if (openHand.value) {
    menuGesture.block();
    if (victory && victoryHeld) return;
    const value = gesture.update({ ...data, confidence: 1, now: performance.now(), canOpen: true, canHit: false });
    inputHint.value = value.holding
      ? '엄지·검지로 천천히 확인 · V 즉시 공개'
      : '주먹으로 카드 집기 · V 즉시 공개';
    gestureState.value = value;
    updatePeek(value);
    if (value.command === 'open') {
      victoryHeld = victory;
      openCard();
    }
    return;
  }
  if (state.value?.phase === 'BETTING' && victory) {
    menuGesture.block();
    const now = performance.now();
    victorySince ??= now;
    inputHint.value = 'V 손짓 · 담은 칩 베팅 확정';
    if (canConfirm.value && !victoryHeld && now - victorySince >= 220) {
      victoryHeld = true;
      confirmBet();
    }
    return;
  }
  const command = menuGesture.update({
    ...data,
    confidence: 1,
    now: performance.now(),
    context: scene?.menuContext(),
    repeatable: scene?.menuRepeatable(),
  });
  inputHint.value =
    menuGesture.pose === 'fist'
      ? '주먹 선택 · 유지하면 연속 베팅'
      : menuGesture.pose === 'index'
        ? '검지 좌우 이동 · 주먹으로 칩 놓기 · V로 베팅 확정'
        : '검지를 펴거나 주먹을 쥐어주세요';
  if (command.move) scene?.menuMove(command.move);
  if (
    command.undo &&
    canConfirm.value
  )
    table.undo();
  if (command.select && !busy.value && !pending.value) scene?.menuSelect();
}
async function toggleCamera() {
  if (!camera || closing.value || ['permission', 'loading'].includes(cameraState.value)) return;
  if (cameraState.value === 'on') {
    camera.stop();
    gesture.reset();
    updatePeek({ holding: false, progress: 0 });
    return;
  }
  cameraError.value = '';
  camera.trackHead = headEnabled.value;
  camera.swapHand = swapHand.value;
  await camera.start();
  if (!dead && !closing.value && camera.faceError)
    cameraError.value =
      '시선 인식을 준비하지 못했습니다. 버튼과 손 입력은 계속 사용할 수 있습니다.';
}
function exit() {
  if (closing.value) return;
  closing.value = true;
  camera?.stop();
  void table.leave();
  emit('exit');
}
function keydown(e) {
  if (e.repeat) return;
  if (e.code === 'Escape') {
    const dialog = document.querySelector('dialog[open]');
    if (dialog && !showHelp.value) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (showHelp.value) showHelp.value = false;
    else exit();
    return;
  }
  if (showHelp.value || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
  const key = { KeyH: 'HIT', KeyS: 'STAND', KeyD: 'DOUBLE', KeyP: 'SPLIT' }[e.code];
  if (key) {
    e.preventDefault();
    act(key);
  }
}
watch([headEnabled, headGain, headReverse], () => {
  scene?.setHead({ enabled: headEnabled.value, gain: headGain.value, reverse: headReverse.value });
  if (camera) camera.trackHead = headEnabled.value;
});
watch(swapHand, (v) => {
  if (camera) camera.swapHand = v;
  menuGesture.block();
  gesture.reset();
  updatePeek({ holding: false, progress: 0 });
});
watch([showHelp, manualMode, () => state.value?.phase], () => {
  if (camera)
    camera.paused =
      showHelp.value ||
      manualMode.value ||
      !['BETTING', 'PLAYER_TURNS'].includes(state.value?.phase);
  if (showHelp.value) {
    manualMode.value = false;
    gesture.reset();
    gesture.vLatched = true;
    menuGesture.block();
    updatePeek({ holding: false, progress: 0 });
  }
});
onMounted(async () => {
  window.addEventListener('keydown', keydown, true);
  try {
    scene = new BlackjackScene(host.value, {
      onProgress: (p) => (progress.value = Math.round(p)),
      onHeadState: (s) => (headCalibrated.value = s.calibrated),
      onSelectChip: (v) => (betAmount.value = v),
      onBet: (amount) => {
        if (canEditBet.value) table.bet(amount);
      },
      onUndo: () => {
        if (canConfirm.value)
          table.undo();
      },
      onConfirm: () => {
        confirmBet();
      },
      onAction: act,
      onGrip: manualGrip,
      onOpen: openCard,
      onCardClick: flipClickedCard,
    });
    scene.setMouseReveal(mouseReveal.value);
    await scene.start();
    if (dead) return;
    loaded.value = true;
    await nextTick();
    if (dead || closing.value) return;
    table.start();
    camera = new HandCamera(video.value, {
      onState: (s) => {
        if (!dead) {
          cameraState.value = s;
          if (s !== 'on') {
            handPresent.value = false;
            facePresent.value = false;
            headCalibrated.value = false;
            scene?.head.reset();
          }
        }
      },
      onResult: onFrame,
      onError: (m) => {
        if (!dead) cameraError.value = m;
      },
      preferGPU: () => false,
    });
    camera.paused = !['BETTING', 'PLAYER_TURNS'].includes(state.value?.phase);
    scene?.setHead({ enabled: headEnabled.value, gain: headGain.value, reverse: headReverse.value });
    void toggleCamera();
  } catch (e) {
    if (!dead) bootError.value = e.message;
  }
  if (dead) return;
  clockTimer = setInterval(() => {
    now.value = performance.now();
    if (performance.now() - lastHand > 1500) {
      handPresent.value = false;
      if (gesture.mode !== 'IDLE') {
        gesture.finish();
        updatePeek({ holding: false, progress: 0 });
      }
    }
  }, 100);
});
onBeforeUnmount(() => {
  dead = true;
  clearInterval(clockTimer);
  cancelAnimationFrame(mouseFlipFrame);
  window.removeEventListener('keydown', keydown, true);
  camera?.stop();
  scene?.dispose();
});
</script>

<style scoped>
.bj-game {
  position: fixed;
  inset: 0;
  background: #10131b;
  color: #eee3c9;
  z-index: 12;
  font-family: Arial, sans-serif;
}
.bj-canvas {
  position: absolute;
  inset: 60px 0 100px;
}
.bj-canvas :deep(canvas) {
  display: block;
}
.bj-brand {
  position: absolute;
  top: 76px;
  left: 25px;
  display: grid;
  gap: 6px;
  max-width: 230px;
}
.bj-brand strong {
  font: 19px Georgia;
  color: #e4c485;
}
.bj-brand span {
  font-size: 12px;
  color: #c0c9c9;
}
.bj-brand b {
  color: #8addbb;
  font-size: 14px;
}
.players {
  position: absolute;
  left: 25px;
  top: 190px;
  width: 205px;
  padding: 12px;
  background: #101a23e8;
  border: 1px solid #ad93564d;
  border-radius: 12px;
}
.players h3 {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin: 0 0 10px;
}
.person {
  padding: 9px 6px;
  border-top: 1px solid #ffffff16;
  display: grid;
  gap: 4px;
}
.person b {
  font-size: 12px;
}
.person span,
.person small {
  font-size: 11px;
  color: #bdc5c6;
}
.person.active {
  background: #b18a3633;
  border-left: 3px solid #e6c56d;
}
.person.self b {
  color: #92e1c0;
}
.camera-panel {
  position: absolute;
  right: 22px;
  top: 77px;
  width: 195px;
  display: grid;
  gap: 6px;
  padding: 12px;
  background: #141821ef;
  border: 1px solid #d0ac664d;
  border-radius: 12px;
  font-size: 11px;
}
.camera-panel label {
  display: flex;
  align-items: center;
  gap: 5px;
}
.camera-panel input[type='range'] {
  width: 82px;
}
.camera-panel details {
  line-height: 1.8;
}
.camera-panel small {
  color: #d9a78f;
}
.look {
  display: flex;
  gap: 4px;
}
.look button {
  flex: 1;
  padding: 5px;
}
.mouse-reveal-hint {
  position: absolute;
  inset: auto 50% 110px auto;
  transform: translateX(50%);
  max-width: calc(100% - 28px);
  margin: 0;
  padding: 8px 14px;
  border: 1px solid #ba9c62;
  border-radius: 8px;
  color: #ffe6ad;
  background: #151b23eb;
  text-align: center;
  pointer-events: none;
}
.peek-panel {
  position: absolute;
  right: 22px;
  bottom: 115px;
  width: 250px;
  padding: 12px;
  background: #151b23e8;
  border: 1px solid #ceb37466;
  border-radius: 12px;
  font-size: 12px;
}
.peek-panel strong {
  color: #e8cb86;
}
.peek-panel p {
  line-height: 1.6;
  color: #bac7c7;
}
.peek-panel input {
  width: 100%;
  accent-color: #dfbf79;
}
.peek-status {
  font-size: 11px;
  margin: 8px 0;
  color: #99dabb;
}
.notice {
  position: absolute;
  left: 50%;
  bottom: 115px;
  transform: translateX(-50%);
  max-width: 45vw;
  background: #6a2730ed;
  border: 1px solid #d69577;
  padding: 10px;
  border-radius: 8px;
  font-size: 12px;
}
.bj-controls {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  min-height: 90px;
  max-height: 110px;
  overflow: auto;
  box-sizing: border-box;
  padding: 8px 220px 8px 200px;
  background: #0d151cf5;
  border-top: 1px solid #b59a5e66;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}
.balance {
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: #bac9c6;
}
.balance b {
  font-size: 20px;
  color: #ead39e;
}
.balance span {
  margin-left: 25px;
}
.chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.chips button {
  border: 5px dashed #eee0b8;
  border-radius: 50%;
  width: 60px;
  height: 60px;
  min-width: 60px;
  padding: 0;
  background: var(--chip);
  color: white;
  text-shadow: 0 1px 3px black;
  box-shadow: 0 8px 8px #0007;
  animation: chip-float 3s ease-in-out infinite;
}
.chips button:hover {
  filter: brightness(1.35);
  box-shadow: 0 0 18px #efce83;
}
@keyframes chip-float {
  50% {
    transform: translateY(-5px) rotate(8deg);
  }
}
.selected {
  box-shadow: 0 0 0 2px #f1dba7;
}
.actions {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}
.my-hands {
  display: flex;
  gap: 8px;
}
.my-hands > div {
  display: grid;
  gap: 5px;
  padding: 9px 12px;
  border: 1px solid #d5c19844;
  border-radius: 8px;
  font-size: 12px;
}
.my-hands .active {
  border-color: #e7c874;
  background: #99752d27;
}
.my-hands span,
.my-hands small {
  font-size: 11px;
  color: #bdccc9;
}
.exit {
  position: absolute;
  right: 20px;
  top: 22px;
  width: 190px;
  display: grid;
  gap: 8px;
}
.exit small {
  font-size: 10px;
  line-height: 1.5;
  color: #a7b6bb;
}
button {
  background: #252d37;
  border: 1px solid #b7a26b66;
  border-radius: 7px;
  color: #eadebc;
  padding: 9px 12px;
  cursor: pointer;
}
button:disabled {
  opacity: 0.35;
  cursor: default;
}
.primary {
  background: #a18045;
  color: #fff5d6;
  border-color: #e3c47d;
}
.loading {
  position: absolute;
  inset: 60px 0 0;
  background: #101923;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 15px;
  z-index: 30;
}
.loading h1 {
  font-size: 22px;
}
.loading p {
  font-size: 13px;
  color: #b8c4c4;
}
.gauge {
  width: 320px;
  height: 7px;
  border-radius: 5px;
  background: #293b39;
  overflow: hidden;
}
.gauge i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #3bac72, #b2e9aa);
}
.loading b {
  color: #9ae2ae;
}
.result-overlay {
  position: absolute;
  inset: clamp(74px, 12vh, 104px) 12px auto;
  pointer-events: none;
  z-index: 2;
  display: flex;
  justify-content: center;
  animation: result-fade .35s ease-out both;
}
.result-card {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: baseline;
  gap: 6px 14px;
  max-width: min(100%, 540px);
  padding: 9px 17px;
  border: 1px solid #c0a16d;
  border-radius: 12px;
  color: #f5edda;
  background: #14282bf5;
  box-shadow: 0 8px 30px #07111165;
}
.result-card strong { color: #ffe0a1; font-size: 1.08rem; }
.result-round, .result-scores { color: #cfdfdc; font-size: .78rem; }
.result-net { font-size: 1rem; font-variant-numeric: tabular-nums; }
.result-card.win .result-net { color: #ffdb82; }
.result-card.loss .result-net { color: #b1d5ff; }
.result-scores {
  flex-basis: 100%;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 16px;
}
.result-scores b { color: #fff4d9; }
@keyframes result-fade {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .result-overlay { animation: none; }
}
.help {
  position: fixed;
  inset: 100px 0 auto;
  max-height: 70vh;
  overflow: auto;
  width: min(680px, 85vw);
  padding: 28px;
  color: #e5dfcf;
  background: #151e28;
  border: 1px solid #c8a766;
  border-radius: 12px;
  z-index: 80;
  box-shadow: 0 0 0 100vmax #0009;
}
.help p {
  font-size: 14px;
  line-height: 1.8;
}
.help h2,
.help h3 {
  color: #e4c780;
}
.x {
  float: right;
  font-size: 22px;
}
.preview {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.preview.shown {
  width: 195px;
  height: 90px;
  right: 22px;
  top: 400px;
  opacity: 1;
  transform: scaleX(-1);
  border: 1px solid #a99466;
  border-radius: 8px;
}
.mouse-bet {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 20px;
  padding: 10px 14px;
  border: 1px solid #9e7f48;
  border-radius: 12px;
  background: linear-gradient(145deg, #19382e, #101c1b);
}
.mouse-bet-heading, .mouse-bet-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.mouse-bet-heading span { color: #d1dcd4; font-size: .78rem; }
.mouse-bet-actions strong { color: #ffde9a; }
.bj-controls > small {
  font-size: 11px;
  color: #a8c9c1;
}
@media (max-width: 1050px) {
  .players {
    width: 155px;
    left: 10px;
  }
  .camera-panel {
    width: 160px;
    right: 10px;
  }
  .bj-controls {
    padding: 10px 180px 10px 175px;
  }
  .exit {
    width: 155px;
    right: 10px;
  }
  .peek-panel {
    width: 205px;
  }
  .bj-brand {
    left: 12px;
  }
  .actions button {
    padding: 8px;
    font-size: 11px;
  }
}
@media (max-height: 740px) {
  .players {
    top: 170px;
  }
  .person {
    padding: 5px;
  }
  .camera-panel {
    font-size: 10px;
    padding: 8px;
  }
  .peek-panel {
    bottom: 115px;
  }
  .bj-brand {
    font-size: 12px;
  }
  .bj-controls {
    min-height: 90px;
  }
}
@media (max-width: 1050px) {
  .bj-controls {
    height: 100px;
    min-height: 100px;
    max-height: 100px;
    padding: 8px 12px;
    flex-wrap: nowrap;
    gap: 8px;
    overflow-x: auto;
    overflow-y: hidden;
    justify-content: space-between;
  }
  .bj-controls .balance,
  .bj-controls .my-hands,
  .bj-controls > small {
    display: none;
  }
  .bj-controls .exit {
    position: static;
    width: 120px;
    flex-shrink: 0;
  }
  .bj-controls .exit small {
    display: none;
  }
  .bj-controls .actions {
    flex-wrap: nowrap;
  }
  .bj-controls .actions button {
    padding: 10px 8px;
    white-space: nowrap;
  }
  .chips {
    flex-wrap: nowrap;
  }
  .chips button {
    width: 46px;
    height: 46px;
    min-width: 46px;
    font-size: 11px;
  }
  .bj-controls .primary {
    white-space: nowrap;
  }
}
.instant-hint {
  opacity: 0.65;
  background: transparent;
  color: #f0dfb1;
  font-size: 12px;
  pointer-events: none;
}
</style>

<template>
  <GameSidePanel class="slot-hand-controls" fixed label="슬롯 조작 메뉴"
    :help="lever ? '검지를 좌우로 움직여 칩을 바꾸세요. 주먹을 쥐면 레버가 당겨집니다.' : '검지를 좌우로 움직여 칩을 고르고, 주먹을 쥐었다 펴면 스핀합니다.'">
    <button type="button" @click="toggleCamera" @keydown="onCameraKeyDown">
      {{ running ? '카메라 끄기' : '카메라 연결' }}
    </button>
    <p v-if="message" role="status">{{ message }}</p>

        <GameCameraOptions v-model:preview="preview" v-model:left-hand="swapHand" v-model:head-look="headEnabled" :active="state === 'on'" :can-look="headLook">
        <video ref="video" muted playsinline aria-hidden="true"></video>

      </GameCameraOptions>
</GameSidePanel>

</template>

<script setup>
import { activeMenu } from '../../../settings/inputProtection.js';
import { classifyRouletteFist } from '../../../games/roulette/betGesture.js';
import GameCameraOptions from '../common/GameCameraOptions.vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { MenuGesture } from '../../../three/games/blackjack/menuGesture.js';
import { FistReleaseGesture } from '../../../three/games/slot/fistReleaseGesture.js';

const props = defineProps({
  lever: Boolean,
  playing: Boolean,
  headLook: Boolean,
  machineId: String,
});
const emit = defineEmits(['look', 'lever-pull', 'move-chip', 'spin', 'camera-active']);
const video = ref(null);
const state = ref('off');
const feedback = ref('idle');
const handPresent = ref(false);
const preferenceKey = 'cash-no.slot.camera.' + props.machineId;
let saved = {};
try { saved = JSON.parse(localStorage.getItem(preferenceKey) || '{}') ?? {}; } catch {}
const preview = ref(saved.preview === true);
const swapHand = ref(saved.leftHand === true);
const headEnabled = ref(saved.headEnabled !== false);
const chipGesture = new MenuGesture();
watch([preview, swapHand, headEnabled], () => {
  try {
    localStorage.setItem(preferenceKey, JSON.stringify({
      preview: preview.value, leftHand: swapHand.value, headEnabled: headEnabled.value,
    }));
  } catch {}
});
const error = ref('');
const releaseGesture = new FistReleaseGesture({ fireOnClose: props.lever });
const running = computed(() => ['permission', 'loading', 'on'].includes(state.value));
watch(running, (active) => emit('camera-active', active), { immediate: true, flush: 'sync' });
const message = computed(() => {
  if (error.value) return error.value;
  if (state.value === 'permission') return '브라우저에서 카메라를 허용해주세요.';
  if (state.value === 'loading') return '손 인식 모델을 불러오는 중…';
  if (state.value !== 'on') return '';
  if (props.playing) return '스핀 중 · 다음 조작을 기다려주세요.';
  if (feedback.value === 'held' && props.lever) return '손을 펴서 레버를 놓아주세요.';
  if (!handPresent.value) return swapHand.value ? '왼손을 카메라에 보여주세요.' : '오른손을 카메라에 보여주세요.';
  if (feedback.value === 'held') return '손을 펴면 스핀이 시작됩니다.';
  return props.lever
    ? '검지 좌우로 칩 선택 · 주먹을 쥐어 레버 당기기'
    : '검지 좌우로 칩 선택 · 주먹을 쥐었다 펴서 스핀';
});

let camera;
function sendLever(progress = 0, gripping = false, fire = false) {
  emit('lever-pull', { progress, gripping, fire, side: swapHand.value ? 'left' : 'right' });
}

function clearInput() {
  handPresent.value = false;
  feedback.value = 'idle';
  releaseGesture.reset();
  chipGesture.reset();
  if (props.lever) sendLever();
}

function onHandFrame(frame) {
  if (state.value !== 'on') return;
  const blocked = props.playing || document.hidden || !document.hasFocus() || Boolean(activeMenu.value);
  const now = frame.timestamp ?? performance.now();
  const points = frame.confidence >= .26 ? frame.points : null;
  const pose = classifyRouletteFist(points, frame.aspect);
  handPresent.value = Boolean(pose);
  const movingChips = !blocked && pose !== 'closed' && !releaseGesture.holding;
  const direction = chipGesture.update({
    points: movingChips ? points : null,
    now, context: 'slot-chips', confidence: frame.confidence, aspect: frame.aspect,
  }).move;
  if (direction) emit('move-chip', direction);

  const fire = releaseGesture.update(blocked ? null : pose, now);
  feedback.value = releaseGesture.holding ? 'held' : 'idle';
  if (fire) {
    chipGesture.block();
    if (props.lever) sendLever(1, true, true);
    emit('spin');
  } else if (props.lever && !props.playing && !releaseGesture.holding) {
    sendLever();
  }
}

function toggleCamera() {
  if (running.value) {
    camera.stop();
    return;
  }
  error.value = '';
  camera ??= new HandCamera(video.value, {
    handsOnly: !props.headLook,
    onState(next) {
      state.value = next;
      if (next !== 'on') { clearInput(); emit('look', null); }
    },
    onResult(frame) {
      if (frame.faceSampled) emit('look', frame.face || frame.headPose ? frame : null);
      else onHandFrame(frame);
    },
    onError: (message) => { error.value = message; },
  });
  camera.trackHead = props.headLook && headEnabled.value;
  camera.swapHand = swapHand.value;
  void camera.start();
}

function onCameraKeyDown(event) {
  if (event.code !== 'Space') return;
  event.preventDefault();
  event.stopPropagation();
  if (!event.repeat) toggleCamera();
}

watch(headEnabled, (enabled) => {
  if (camera) camera.trackHead = props.headLook && enabled;
  if (!enabled) emit('look', null);
});
watch(swapHand, (left) => {
  if (camera) camera.swapHand = left;
  clearInput();
});
watch(() => props.playing, (playing) => {
  if (playing) { releaseGesture.reset(); chipGesture.block(); }
});
onMounted(toggleCamera);

onBeforeUnmount(() => camera?.stop());
</script>

<style scoped>
aside.game-side-panel.slot-hand-controls {
  position: fixed;
  inset: max(64px, 8vh) 14px auto auto;
  width: min(190px, calc(100vw - 28px));
  max-height: min(58dvh, 365px);
  overflow: auto;
  box-sizing: border-box;
  gap: 5px;
  padding: 8px;
}
.slot-hand-controls p { margin: 0; line-height: 1.35; }
.slot-hand-controls .preview-visible {
  display: block;
  max-width: 100%;
  width: 100%;
  max-height: 105px;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 5px;
  transform: scaleX(-1);
}
</style>

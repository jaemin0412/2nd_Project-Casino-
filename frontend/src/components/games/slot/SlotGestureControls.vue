<template>
  <GameSidePanel class="slot-hand-controls" fixed label="슬롯 조작 메뉴"
    :help="lever ? '칩을 고른 뒤 레버를 내려 스핀합니다. 카메라를 켜면 레버를 집고 손을 아래로 당길 수 있습니다.' : '칩을 고른 뒤 스핀을 누르세요. 카메라를 켜면 검지로 스핀을 가리키고 손을 앞으로 밀어 누를 수 있습니다.'">
    <button type="button" @click="toggleCamera" @keydown="onCameraKeyDown">
      {{ running ? '카메라 끄기' : '카메라 연결' }}
    </button>
    <p v-if="message" role="status">{{ message }}</p>
    <label v-if="state === 'on'">
      <input v-model="preview" type="checkbox"> 카메라 미리보기
    </label>
    <label v-if="state === 'on'">
      <input v-model="swapHand" type="checkbox"> 왼손 사용
    </label>
    <video ref="video" :class="{ 'preview-visible': state === 'on' && preview }"
      muted playsinline aria-hidden="true"></video>
  </GameSidePanel>
  <span v-if="cursor" class="slot-hand-cursor" :class="{ 'is-aiming': feedback === 'aim', 'is-grabbing': feedback === 'pull' }"
    :style="{ left: cursor.x + 'px', top: cursor.y + 'px' }" aria-hidden="true"></span>
</template>

<script setup>
import { activeMenu } from '../../../settings/inputProtection.js';
import GameSidePanel from '../common/GameSidePanel.vue';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { readSlotHand, SlotGesture } from '../../../three/games/slot/slotGesture.js';

const props = defineProps({
  surface: { type: Object, default: null },
  lever: Boolean,
  playing: Boolean,
});
const video = ref(null);
const state = ref('off');
const feedback = ref('idle');
const cursor = shallowRef(null);
const preview = ref(false);
const swapHand = ref(false);
const error = ref('');
const gesture = new SlotGesture();
const running = computed(() => ['permission', 'loading', 'on'].includes(state.value));
const message = computed(() => {
  if (error.value) return error.value;
  if (state.value === 'permission') return '브라우저에서 카메라를 허용해주세요.';
  if (state.value === 'loading') return '손 인식 모델을 불러오는 중…';
  if (state.value !== 'on') return '';
  if (props.playing) return '스핀 중 · 다음 조작을 기다려주세요.';
  if (feedback.value === 'release') return props.lever ? '레버에서 손을 떼주세요.' : '커서를 버튼 밖으로 옮겨주세요.';
  if (!cursor.value) return swapHand.value ? '왼손을 카메라에 보여주세요.' : '오른손을 카메라에 보여주세요.';
  if (feedback.value === 'pull') return '잡은 채 손을 아래로 당기세요.';
  return props.lever
    ? '레버에 맞춘 뒤 엄지와 검지로 집고 아래로 당기세요.'
    : '검지로 버튼을 가리킨 뒤 손을 카메라 쪽으로 밀어 누르세요.';
});

let camera;
let lastTarget;

function clearInput() {
  cursor.value = null;
  feedback.value = 'idle';
  gesture.reset();
  lastTarget = null;
}

function getHitArea(button) {
  if (!button || button.disabled) return null;
  const rect = button.getBoundingClientRect();
  if (!rect.width || !rect.height ||
      !button.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))) return null;
  return rect;
}

function inside(area, point, padding) {
  return point.x >= area.left - padding && point.x <= area.right + padding &&
    point.y >= area.top - padding && point.y <= area.bottom + padding;
}

function onHandFrame(frame) {
  if (state.value !== 'on') return;
  const target = props.surface?.querySelector('button[data-slot-gesture-target]');
  if (target !== lastTarget) {
    gesture.clearAim();
    lastTarget = target;
  }
  const area = getHitArea(target);
  const sample = readSlotHand(frame, props.lever);
  const blocked = props.playing || document.hidden || !document.hasFocus() || !area || Boolean(activeMenu.value);
  if (!sample || blocked) {
    cursor.value = null;
    feedback.value = gesture.update(null, { blocked: true });
    return;
  }

  const toScreen = (value, extent) => Math.min(1, Math.max(0, (value - 0.15) / 0.70)) * extent;
  const point = { x: toScreen(sample.x, innerWidth), y: toScreen(sample.y, innerHeight) };
  if (cursor.value) {
    point.x = cursor.value.x * 0.27 + point.x * 0.73;
    point.y = cursor.value.y * 0.27 + point.y * 0.73;
  }
  cursor.value = point;
  const command = gesture.update(sample, {
    lever: props.lever,
    over: inside(area, point, 9),
    near: inside(area, point, 33),
    now: frame.timestamp ?? performance.now(),
  });
  feedback.value = command === 'fire' ? 'release' : command;
  if (command === 'fire') target.click();
}

function toggleCamera() {
  if (running.value) {
    camera.stop();
    return;
  }
  error.value = '';
  camera ??= new HandCamera(video.value, {
    handsOnly: true,
    onState(next) {
      state.value = next;
      if (next !== 'on') clearInput();
    },
    onResult: onHandFrame,
    onError: (message) => { error.value = message; },
  });
  camera.trackHead = false;
  camera.swapHand = swapHand.value;
  void camera.start();
}

function onCameraKeyDown(event) {
  if (event.code !== 'Space') return;
  event.preventDefault();
  event.stopPropagation();
  if (!event.repeat) toggleCamera();
}

watch(swapHand, (left) => {
  if (camera) camera.swapHand = left;
  clearInput();
});
watch(() => props.playing, (playing) => {
  if (playing) gesture.clearAim();
});
onMounted(toggleCamera);

onBeforeUnmount(() => camera?.stop());
</script>

<style scoped>
.slot-hand-controls {
  position: fixed;
  left: clamp(8px, 1.5vw, 28px);
  bottom: clamp(118px, 18vh, 172px);
  z-index: 34;
  width: min(210px, 36vw);
  display: grid;
  gap: 7px;
  padding: 9px;
  border: 1px solid #cfa55e59;
  border-radius: 10px;
  background: #100f17ee;
  color: #f8e2bb;
  font-size: 12px;
}
.slot-hand-controls button {
  padding: 7px 9px;
  color: #ffe2a8;
  background: linear-gradient(#352a21, #201915);
  border: 1px solid #b48e50;
  border-radius: 6px;
  cursor: pointer;
}
.slot-hand-controls p { margin: 0; line-height: 1.4; }
.slot-hand-controls input { accent-color: #deb066; }
.slot-hand-controls video { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.slot-hand-controls .preview-visible {
  position: static;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: contain;
  border-radius: 6px;
  opacity: 1;
  transform: scaleX(-1);
}
.slot-hand-cursor {
  position: fixed;
  z-index: 36;
  transform: translate(-50%, -50%);
  box-sizing: border-box;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  border: 2px solid #fff1ca;
  box-shadow: 0 0 8px #000, inset 0 0 6px #000;
  pointer-events: none;
}
.slot-hand-cursor.is-aiming { border-color: #a3efff; background: #60c5e83d; }
.slot-hand-cursor.is-grabbing { border-color: #ffc567; background: #f4af57a3; }
@media (max-width: 540px) {
  .slot-hand-controls { bottom: 22vh; width: min(170px, 42vw); }
}
</style>

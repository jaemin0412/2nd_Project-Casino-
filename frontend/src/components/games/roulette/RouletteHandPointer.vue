<template>
  <Teleport defer :to="cameraTarget">
    <GameSidePanel
      embedded
      label="룰렛 카메라 및 모션 안내"
      help="검지로 칸을 가리키고, 칩은 2초 동안 가리켜 선택하세요. 주먹을 쥐면 칩 한 개를 놓고, 2초 이상 유지하면 반복합니다. BAT!를 잠깐 가리키면 베팅을 확정합니다."
    >
      <button type="button" @click="toggleCamera" @keydown.space.stop.prevent="toggleCamera">
        {{ running ? '카메라 끄기' : '카메라 연결' }}
      </button>


      <span v-if="message" role="status">{{ message }}</span>
          <GameCameraOptions v-model:preview="preview" v-model:left-hand="swapHand" v-model:head-look="headEnabled" :active="state === 'on'">
        <video ref="video" muted playsinline aria-hidden="true"></video>

      </GameCameraOptions>
</GameSidePanel>
  </Teleport>


  <Teleport to="body" :disabled="embedded">
    <span v-show="cursor" class="roulette-hand-cursor" :class="{ aimed: target }"
      :style="{ transform: cursorTransform }" aria-hidden="true"><RouletteHandCursor v-if="state === 'on'" /></span>
  </Teleport>
</template>

<script setup>
import { activeMenu } from '../../../settings/inputProtection.js';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import RouletteHandCursor from './RouletteHandCursor.vue';
import GameCameraOptions from '../common/GameCameraOptions.vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { classifyRouletteFist, findRouletteControl, moveRouletteCursor, RouletteBetGesture, ROULETTE_GESTURE, RouletteTipFilter, rouletteUnlockSample } from '../../../games/roulette/betGesture.js';

const props = defineProps({ board: Object, betPanel: Object, panelReady: Boolean, cameraTarget: String, embedded: Boolean, enabled: Boolean, action: Object, revision: Number, lockedControl: String });
const emit = defineEmits(['dwell', 'hover', 'command', 'lost', 'look', 'unlock']);
const video = ref(null);
const state = ref('off');
const preview = useGameCameraSetting('roulette', 'preview', false);
const headEnabled = useGameCameraSetting('roulette', 'headEnabled', true);
const swapHand = useGameCameraSetting('roulette', 'swapHand', false);
watch(headEnabled, enabled => {
  if (camera) camera.trackHead = enabled;
  if (!enabled) emit('look', null);
});
watch(swapHand, enabled => { if (camera) camera.swapHand = enabled; });
const error = ref('');
const cursor = shallowRef(null);
const visibleCursor = shallowRef(null);
const cursorTransform = computed(() => {
  const position = visibleCursor.value ?? cursor.value;
  return position ? 'translate3d(' + position.x + 'px,' + position.y + 'px,0) translate(-50%, -12%)' : '';
});
let animationFrame;
let lastPaint;
function paintCursor(now) {
  animationFrame = undefined;
  const goal = cursor.value;
  if (!goal) return;
  const position = visibleCursor.value;
  const dt = lastPaint === undefined ? 16 : Math.min(50, now - lastPaint);
  lastPaint = now;
  const blend = 1 - Math.exp(-dt / 42);
  if (!position || Math.hypot(goal.x - position.x, goal.y - position.y) < .25) {
    visibleCursor.value = goal;
    lastPaint = undefined;
    return;
  }
  visibleCursor.value = { x: position.x + (goal.x - position.x) * blend, y: position.y + (goal.y - position.y) * blend };
  animationFrame = requestAnimationFrame(paintCursor);
}
const target = ref(null);
const running = computed(() => ['permission', 'loading', 'on'].includes(state.value));
const message = computed(() => error.value || ({
  permission: '브라우저에서 카메라를 허용하세요.',
  loading: '손 인식 준비 중…',
  on: '검지로 잠깐 가리켜 선택 · 주먹으로 칩 놓기',
}[state.value] ?? ''));

const gesture = new RouletteBetGesture();
const tipFilter = new RouletteTipFilter();
let camera;
let trackingTimeout;
let lastFrame = 0;
let previousTip = null;
let downStart = null;
let releasedChip = null;
let cursorArea = null;
let enteringPanel = false;
let missedSince = null;

function clearPointer() {
  clearTimeout(trackingTimeout);
  cursor.value = null;
  visibleCursor.value = null;
  cancelAnimationFrame(animationFrame);
  animationFrame = lastPaint = undefined;
  target.value = null;
  lastFrame = 0;
  previousTip = null;
  downStart = null;
  cursorArea = null;
  releasedChip = null;
  enteringPanel = false;
  missedSince = null;
  tipFilter.reset();
  gesture.reset();
  emit('hover', {});
  emit('lost');
}

function onHandFrame({ points, confidence = 1, aspect = 4 / 3, timestamp }) {
  const now = timestamp ?? performance.now();
  const tip = points?.[8];
  if (!props.enabled || !props.board || document.hidden || activeMenu.value) {
    clearPointer();
    return;
  }
  if (confidence < .30 || !tip || !Number.isFinite(tip.x + tip.y)) {
    missedSince ??= now;
    downStart = null;
    gesture.cancelFist();
    return;
  }
  const missingSince = missedSince;
  missedSince = null;
  clearTimeout(trackingTimeout);
  trackingTimeout = setTimeout(clearPointer, ROULETTE_GESTURE.cursorGraceMs);
  const area = props.betPanel ?? props.board;
  const rect = area.getBoundingClientRect();
  if (!rect.width || !rect.height || (props.betPanel && !props.panelReady)) return;
  const fist = classifyRouletteFist(points, aspect);
  const areaChanged = cursorArea !== area;
  if (areaChanged) {
    cursorArea = area;
    releasedChip = null;
    enteringPanel = Boolean(props.betPanel && cursor.value);
    if (enteringPanel) {
      const chip = area.querySelector('.roulette-chip.focused')?.getBoundingClientRect();
      const entry = chip ?? rect;
      cursor.value = { x: entry.left + entry.width / 2, y: entry.top + entry.height / 2 };
      gesture.invalidate();
    }
  }
  const elapsed = lastFrame ? now - lastFrame : 33;
  const rebase = areaChanged || missingSince !== null || elapsed > ROULETTE_GESTURE.sampleGapMs;
  if (rebase) tipFilter.reset();
  const filteredTip = tipFilter.update(tip, elapsed);
  if (!enteringPanel) {
    cursor.value = moveRouletteCursor(
      rect, cursor.value, rebase ? filteredTip : previousTip, filteredTip,
      Boolean(props.lockedControl || fist === 'closed'), elapsed,
    );
  }
  previousTip = filteredTip;
  lastFrame = now;
  if (enteringPanel) {
    if (animationFrame === undefined) animationFrame = requestAnimationFrame(paintCursor);
    const visible = visibleCursor.value;
    if (!visible || Math.hypot(visible.x - cursor.value.x, visible.y - cursor.value.y) > 3) return;
    enteringPanel = false;
    gesture.invalidate();
  }

  let hit;
  if (props.lockedControl) {
    const control = area.querySelector(`[data-dwell="${props.lockedControl}"]`);
    if (control) {
      const bounds = control.getBoundingClientRect();
      cursor.value = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
      hit = props.lockedControl;
    }
    const unlock = rouletteUnlockSample(points, now, downStart);
    downStart = unlock.origin;
    if (unlock.unlocked) {
      releasedChip = props.lockedControl;
      downStart = null;
      gesture.invalidate();
      emit('unlock');
      return;
    }
  } else {
    downStart = null;
    hit = findRouletteControl(area, cursor.value, gesture.hit);
    if (hit === releasedChip) hit = null;
    else releasedChip = null;
  }
  const selected = props.action;
  const action = selected && props.lockedControl && hit === 'chip:' + selected.chip ? selected : null;
  const event = gesture.update({
    x: tip.x, y: tip.y, now, hit, action,
    fist, missingSince,
  });
  if (areaChanged) visibleCursor.value = cursor.value;
  if (animationFrame === undefined) animationFrame = requestAnimationFrame(paintCursor);
  target.value = event.hit ?? null;
  emit('hover', props.lockedControl ? {} : event);
  if (event.dwell && !props.lockedControl) emit('dwell', event.dwell);
  if (event.command) emit('command', event.command);
}

function toggleCamera() {
  if (running.value) {
    camera.stop();
    return;
  }
  error.value = '';
  camera ??= new HandCamera(video.value, {
    onState(next) {
      state.value = next;
      if (next !== 'on') {
        clearPointer();
        emit('look', null);
      }
    },
    onResult(sample) {
      if (sample.faceSampled) {
        if (sample.face || sample.headPose) emit('look', sample);
        return;
      }
      onHandFrame(sample);
    },
    onError(message) { error.value = message; },
  });
  camera.trackHead = headEnabled.value;
  camera.swapHand = swapHand.value;
  void camera.start();
}

watch(() => props.revision, () => { downStart = null; gesture.invalidate(); }, { flush: 'sync' });
watch(() => props.enabled, (enabled) => { if (!enabled) clearPointer(); });
onMounted(toggleCamera);

onBeforeUnmount(() => {
  clearPointer();
  camera?.stop();
});
</script>

<style scoped>
.tracking-video {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.roulette-hand-cursor {
  position: fixed;
  z-index: 65;
  top: 0;
  left: 0;
  pointer-events: none;
  width: 52px;
  height: 62px;
  filter: drop-shadow(0 2px 6px #000a);
}
.roulette-hand-cursor.aimed { filter: drop-shadow(0 0 7px #50ffac); }
</style>

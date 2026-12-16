<template>
  <Teleport defer to="#roulette-camera-controls">
    <GameSidePanel
      embedded
      label="룰렛 카메라 및 모션 안내"
      help="검지로 칸을 가리키고, 칩은 2초 동안 가리켜 선택하세요. 주먹을 쥐면 칩 한 개를 놓고, 2초 이상 유지하면 반복합니다. BAT!를 고른 뒤 주먹을 쥐면 한 번만 확정합니다."
    >
      <button type="button" @click="toggleCamera" @keydown.space.stop.prevent="toggleCamera">
        {{ running ? '카메라 끄기' : '카메라 연결' }}
      </button>
      <span v-if="message" role="status">{{ message }}</span>
    </GameSidePanel>
  </Teleport>
  <video ref="video" class="tracking-video" muted playsinline aria-hidden="true"></video>

  <Teleport to="body">
    <span v-show="cursor" class="roulette-hand-cursor" :class="{ aimed: target }"
      :style="{ left: (cursor?.x ?? 0) + 'px', top: (cursor?.y ?? 0) + 'px' }" aria-hidden="true"><RouletteHandCursor v-if="state === 'on'" /></span>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import RouletteHandCursor from './RouletteHandCursor.vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { classifyRouletteFist, moveRouletteCursor, RouletteBetGesture, ROULETTE_GESTURE } from '../../../games/roulette/betGesture.js';

const props = defineProps({ board: Object, betPanel: Object, enabled: Boolean, action: Object, revision: Number, lockedControl: String });
const emit = defineEmits(['dwell', 'hover', 'command', 'lost', 'look', 'unlock']);
const video = ref(null);
const state = ref('off');
const error = ref('');
const cursor = shallowRef(null);
const target = ref(null);
const running = computed(() => ['permission', 'loading', 'on'].includes(state.value));
const message = computed(() => error.value || ({
  permission: '브라우저에서 카메라를 허용하세요.',
  loading: '손 인식 준비 중…',
  on: '검지로 잠깐 가리켜 선택 · 주먹으로 칩 놓기',
}[state.value] ?? ''));

const gesture = new RouletteBetGesture();
let camera;
let trackingTimeout;
let lastFrame = 0;
let previousTip = null;
let downStart = null;
let cursorArea = null;

function clearPointer() {
  clearTimeout(trackingTimeout);
  cursor.value = null;
  target.value = null;
  lastFrame = 0;
  previousTip = null;
  downStart = null;
  cursorArea = null;
  gesture.reset();
  emit('hover', {});
  emit('lost');
}

function lowerIndex(points, now) {
  const wrist = points[0];
  const extended = (base) => {
    const distance = (p) => Math.hypot(p.x - wrist.x, p.y - wrist.y);
    return distance(points[base + 3]) > distance(points[base + 1]) * 1.07;
  };
  if (!extended(5) || [9, 13, 17].filter(extended).length >= 2) {
    downStart = null;
    return false;
  }
  const { x, y } = points[8];
  if (!downStart || y < downStart.y - .018 || Math.abs(x - downStart.x) > .07 || now - downStart.now > 460) {
    downStart = { x, y, now };
    return false;
  }
  return y - downStart.y >= .105 && (y - downStart.y) * 1000 / Math.max(1, now - downStart.now) >= .28;
}

function onHandFrame({ points, confidence = 1, aspect = 4 / 3, timestamp }) {
  const now = timestamp ?? performance.now();
  const tip = points?.[8];
  if (!props.enabled || !props.board || document.hidden || confidence < .30 ||
      !tip || !Number.isFinite(tip.x + tip.y)) {
    clearPointer();
    return;
  }
  if (lastFrame && now - lastFrame > ROULETTE_GESTURE.trackingGapMs) clearPointer();
  clearTimeout(trackingTimeout);
  trackingTimeout = setTimeout(clearPointer, ROULETTE_GESTURE.trackingGapMs);
  const area = props.betPanel ?? props.board;
  const rect = area.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const fist = classifyRouletteFist(points, aspect);
  const areaChanged = cursorArea !== area;
  if (areaChanged) {
    cursorArea = area;
    if (props.betPanel && cursor.value) {
      const chip = area.querySelector('.roulette-chip.focused')?.getBoundingClientRect();
      const entry = chip ?? rect;
      cursor.value = { x: entry.left + entry.width / 2, y: entry.top + entry.height / 2 };
      gesture.invalidate();
    }
  }
  cursor.value = moveRouletteCursor(
    rect, cursor.value, areaChanged ? tip : previousTip, tip,
    Boolean(props.lockedControl), lastFrame ? now - lastFrame : 33,
  );
  previousTip = { x: tip.x, y: tip.y };
  lastFrame = now;

  let hit;
  if (props.lockedControl) {
    const control = area.querySelector(`[data-dwell="${props.lockedControl}"]`);
    if (control) {
      const bounds = control.getBoundingClientRect();
      cursor.value = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
      hit = props.lockedControl;
    }
    if (points.length === 21 && lowerIndex(points, now)) {
      downStart = null;
      gesture.invalidate();
      emit('unlock');
      return;
    }
  } else {
    downStart = null;
    const control = document.elementFromPoint(cursor.value.x, cursor.value.y)?.closest('[data-dwell]');
    hit = control && !control.disabled && area.contains(control) ? control.dataset.dwell : null;
  }
  target.value = hit;
  const selected = props.action;
  const action = selected && props.lockedControl && (selected.confirm
    ? hit === 'confirm'
    : hit === 'chip:' + selected.chip)
    ? selected : null;
  const event = gesture.update({
    x: tip.x, y: tip.y, now, hit, action,
    fist,
  });
  emit('hover', event);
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
        emit('look', sample.face || sample.headPose ? sample : null);
        return;
      }
      onHandFrame(sample);
    },
    onError(message) { error.value = message; },
  });
  camera.trackHead = true;
  void camera.start();
}

watch(() => props.revision, () => { downStart = null; gesture.invalidate(); }, { flush: 'sync' });
watch(() => props.enabled, (enabled) => { if (!enabled) clearPointer(); });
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
  transform: translate(-50%, -12%);
  pointer-events: none;
  width: 52px;
  height: 62px;
  filter: drop-shadow(0 2px 6px #000a);
}
.roulette-hand-cursor.aimed { filter: drop-shadow(0 0 7px #50ffac); }
</style>

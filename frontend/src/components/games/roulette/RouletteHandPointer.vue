<template>
  <Teleport defer to="#roulette-camera-controls">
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


  <Teleport to="body">
    <span v-show="cursor" class="roulette-hand-cursor" :class="{ aimed: target }"
      :style="{ left: (cursor?.x ?? 0) + 'px', top: (cursor?.y ?? 0) + 'px' }" aria-hidden="true"><RouletteHandCursor v-if="state === 'on'" /></span>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import RouletteHandCursor from './RouletteHandCursor.vue';
import GameCameraOptions from '../common/GameCameraOptions.vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { classifyRouletteFist, moveRouletteCursor, RouletteBetGesture, ROULETTE_GESTURE } from '../../../games/roulette/betGesture.js';

const props = defineProps({ board: Object, betPanel: Object, enabled: Boolean, action: Object, revision: Number, lockedControl: String });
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
let missedSince = null;
let chipAim = null;

function clearPointer() {
  clearTimeout(trackingTimeout);
  cursor.value = null;
  target.value = null;
  lastFrame = 0;
  previousTip = null;
  downStart = null;
  cursorArea = null;
  missedSince = null;
  chipAim = null;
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
  if (!props.enabled || !props.board || document.hidden) {
    clearPointer();
    return;
  }
  if (confidence < .30 || !tip || !Number.isFinite(tip.x + tip.y)) {
    missedSince ??= now;
    gesture.cancelFist();
    return;
  }
  if (lastFrame && now - lastFrame > ROULETTE_GESTURE.trackingGapMs) {
    previousTip = { x: tip.x, y: tip.y };
  }
  const missingSince = missedSince;
  missedSince = null;
  clearTimeout(trackingTimeout);
  trackingTimeout = setTimeout(clearPointer, ROULETTE_GESTURE.cursorGraceMs);
  const area = props.betPanel ?? props.board;
  const rect = area.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const fist = classifyRouletteFist(points, aspect);
  const areaChanged = cursorArea !== area;
  if (areaChanged) {
    cursorArea = area;
    chipAim = null;
    if (props.betPanel && cursor.value) {
      const chip = area.querySelector('.roulette-chip.focused')?.getBoundingClientRect();
      const entry = chip ?? rect;
      cursor.value = { x: entry.left + entry.width / 2, y: entry.top + entry.height / 2 };
      gesture.invalidate();
    }
  }
  const holdingChipAim = chipAim && Math.hypot(
    tip.x - chipAim.x, tip.y - chipAim.y,
  ) <= ROULETTE_GESTURE.chipAimRadius;
  if (chipAim && !holdingChipAim) {
    previousTip = chipAim;
    chipAim = null;
  }
  cursor.value = moveRouletteCursor(
    rect, cursor.value, areaChanged ? tip : previousTip, tip,
    Boolean(props.lockedControl || holdingChipAim), lastFrame ? now - lastFrame : 33,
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
    if (control && area.contains(control)) {
      hit = control.disabled ? null : control.dataset.dwell;
    } else if (props.betPanel) {
      let nearestDistance = Infinity;
      for (const chip of area.querySelectorAll('.roulette-chip')) {
        const bounds = chip.getBoundingClientRect();
        const dx = cursor.value.x - (bounds.left + bounds.width / 2);
        const dy = cursor.value.y - (bounds.top + bounds.height / 2);
        const distance = Math.hypot(dx, dy);
        if (distance <= Math.min(bounds.width, bounds.height) / 2 + (gesture.hit === chip.dataset.dwell ? 17 : 8) && distance < nearestDistance) {
          hit = chip.dataset.dwell;
          nearestDistance = distance;
        }
      }
    }
  }
  if (hit?.startsWith('chip:') && !props.lockedControl) {
    chipAim ??= { x: tip.x, y: tip.y };
  } else chipAim = null;
  target.value = hit;
  const selected = props.action;
  const action = selected && props.lockedControl && hit === 'chip:' + selected.chip ? selected : null;
  const event = gesture.update({
    x: tip.x, y: tip.y, now, hit, action,
    fist, missingSince,
  });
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
        emit('look', sample.face || sample.headPose ? sample : null);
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

watch(() => props.revision, () => { downStart = null; chipAim = null; gesture.invalidate(); }, { flush: 'sync' });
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
  transform: translate(-50%, -12%);
  pointer-events: none;
  transition: left 55ms linear, top 55ms linear;
  width: 52px;
  height: 62px;
  filter: drop-shadow(0 2px 6px #000a);
}
.roulette-hand-cursor.aimed { filter: drop-shadow(0 0 7px #50ffac); }
</style>

<template>
  <div class="hand-panel">
    <button type="button" @click="toggleCamera" @keydown="onCameraKeyDown">
      {{ running ? '카메라 끄기' : '손 커서 켜기' }}
    </button>
    <span v-if="message" role="status">{{ message }}</span>
    <video ref="video" muted playsinline aria-hidden="true"></video>
  </div>

  <Teleport to="body">
    <span v-if="cursor" class="roulette-hand-cursor" :class="{ carrying: carriedChip }"
      :style="{
        left: cursor.x + 'px',
        top: cursor.y + 'px',
        backgroundColor: carriedChip?.color,
        color: carriedChip?.text,
      }"
      aria-hidden="true">{{ carriedChip ? formatChipText(carriedChip.value) : '' }}</span>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { CHIP_DENOMS, formatChipText } from '../../../games/common/chips.js';

const props = defineProps({
  board: { type: Object, default: null },
  playing: Boolean,
});
const emit = defineEmits(['hover-number', 'drop-chip']);

const video = ref(null);
const state = ref('off');
const error = ref('');
const cursor = shallowRef(null);
const hovered = ref(null);
const carriedChip = shallowRef(null);
const hoveredChip = shallowRef(null);
const running = computed(() => ['permission', 'loading', 'on'].includes(state.value));
const message = computed(() => {
  if (error.value) return error.value;
  if (state.value === 'permission') return '브라우저에서 카메라를 허용하세요.';
  if (state.value === 'loading') return '손 인식 준비 중…';
  if (state.value !== 'on') return '';
  if (props.playing) return '스핀 중에는 칩을 놓을 수 없어요.';
  if (carriedChip.value) {
    return hovered.value === null
      ? '칩을 숫자 칸으로 옮기세요.'
      : `${hovered.value}번 · 손가락을 벌려 놓으세요.`;
  }
  if (hoveredChip.value) return `${hoveredChip.value.value.toLocaleString()}칩 · 엄지와 검지로 집으세요.`;
  if (hovered.value !== null) return `${hovered.value}번을 가리키는 중`;
  return '오른손 검지를 칩 위에 올리고 집어보세요.';
});

let camera;
let lostTimer;
let gripReady = false;
let releaseSince = null;

function setHovered(number) {
  if (hovered.value === number) return;
  hovered.value = number;
  emit('hover-number', number);
}

function clearPointer() {
  clearTimeout(lostTimer);
  cursor.value = null;
  setHovered(null);
  hoveredChip.value = null;
  carriedChip.value = null;
  gripReady = false;
  releaseSince = null;
}

function updateGrip(points, aspect, time, chip, number) {
  const [thumb, indexTip, indexBase, pinkyBase] = [points[4], points[8], points[5], points[17]];
  const distance = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
  const palmWidth = distance(indexBase, pinkyBase);
  if (!palmWidth || !Number.isFinite(palmWidth)) {
    clearPointer();
    return;
  }
  const gap = distance(thumb, indexTip) / palmWidth;
  if (gap >= 0.49) {
    if (carriedChip.value) {
      releaseSince ??= time;
      if (time - releaseSince < 70) return;
      const amount = carriedChip.value.value;
      carriedChip.value = null;
      if (number !== null) emit('drop-chip', { number, amount });
    }
    gripReady = true;
    return;
  }
  releaseSince = null;
  if (gap <= 0.30 && gripReady) {
    gripReady = false;
    if (chip) carriedChip.value = chip;
  }
}

function onHandFrame({ points, confidence, aspect = 4 / 3, timestamp }) {
  const board = props.board;
  const tip = points?.[8];
  if (state.value !== 'on' || props.playing || !board || !tip || confidence < 0.4 ||
      !Number.isFinite(tip.x) || !Number.isFinite(tip.y) ||
      document.hidden || getComputedStyle(board).visibility !== 'visible') {
    clearPointer();
    return;
  }

  const table = board.closest('.table-hud');
  const rack = table?.querySelector('.chip-rack');
  if (!rack) {
    clearPointer();
    return;
  }
  const boardRect = board.getBoundingClientRect();
  const rackRect = rack.getBoundingClientRect();
  const height = Math.max(boardRect.bottom, rackRect.bottom) - boardRect.top;
  // 카메라 화면 중앙 64%를 숫자판과 칩 랙 전체에 대응시킵니다.
  const x = (1 - tip.x - 0.18) / 0.64;
  const y = (tip.y - 0.18) / 0.64;
  if (!boardRect.width || !height || x < 0 || x > 1 || y < 0 || y > 1) {
    clearPointer();
    return;
  }

  const targetX = boardRect.left + x * boardRect.width;
  const targetY = boardRect.top + y * height;
  const point = {
    x: cursor.value ? cursor.value.x * 0.30 + targetX * 0.70 : targetX,
    y: cursor.value ? cursor.value.y * 0.30 + targetY * 0.70 : targetY,
  };

  const hit = document.elementFromPoint(point.x, point.y);
  if (!hit || !table.contains(hit)) {
    clearPointer();
    return;
  }
  const cell = board.contains(hit) ? hit.closest('button[data-roulette-number]') : null;
  const chipButton = rack.contains(hit) ? hit.closest('button[data-roulette-chip]') : null;
  const number = cell ? Number(cell.dataset.rouletteNumber) : null;
  const chip = chipButton
    ? CHIP_DENOMS.find(({ value }) => value === Number(chipButton.dataset.rouletteChip))
    : null;
  cursor.value = point;
  setHovered(number);
  hoveredChip.value = chip ?? null;
  if (points[4] && points[5] && points[17]) {
    updateGrip(points, aspect, timestamp ?? performance.now(), chip, number);
  }
  clearTimeout(lostTimer);
  lostTimer = setTimeout(clearPointer, 350);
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
      if (next !== 'on') clearPointer();
    },
    onResult: onHandFrame,
    onError(message) { error.value = message; },
  });
  camera.trackHead = false;
  void camera.start();
}

function onCameraKeyDown(event) {
  if (event.code !== 'Space') return;
  event.preventDefault();
  event.stopPropagation();
  if (!event.repeat) toggleCamera();
}

watch(() => props.playing, (playing) => {
  if (playing) clearPointer();
});

onBeforeUnmount(() => {
  clearPointer();
  camera?.stop();
});
</script>

<style scoped>
.hand-panel {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 6px;
  color: #f4e5bc;
  font-size: 12px;
}

.hand-panel button {
  flex-shrink: 0;
  border: 1px solid #b79049;
  border-radius: 7px;
  padding: 5px 10px;
  background: #172b24;
  color: #ffe7a8;
  cursor: pointer;
}

.hand-panel video {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

.roulette-hand-cursor {
  position: fixed;
  z-index: 48;
  width: 19px;
  height: 19px;
  border: 2px solid #9df7ff;
  border-radius: 50%;
  background: #45caff32;
  box-shadow: 0 0 8px #54ddffb0;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.roulette-hand-cursor.carrying {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 3px dashed #fff9;
  font: 800 11px system-ui, sans-serif;
}
</style>

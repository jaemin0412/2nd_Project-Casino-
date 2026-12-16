<template>
  <Teleport defer to="#roulette-camera-controls">
    <GameSidePanel
      embedded
      label="룰렛 카메라 및 모션 안내"
      help="검지로 구역을 가리키고 엄지를 모아 선택하세요. 검지 좌우로 칩을 고르고, 손바닥을 보인 뒤 주먹을 쥐면 칩을 담습니다. 검지를 아래로 내려 확인한 뒤, 손바닥을 한 번 펴고 주먹을 쥐면 최종 베팅됩니다."
    >
      <button type="button" @click="toggleCamera" @keydown.space.stop.prevent="toggleCamera">
        {{ running ? '카메라 끄기' : '카메라 연결' }}
      </button>
      <span v-if="message" role="status">{{ message }}</span>
    </GameSidePanel>
  </Teleport>
  <video ref="video" class="tracking-video" muted playsinline aria-hidden="true"></video>

  <Teleport to="body">
    <span v-if="cursor" class="roulette-hand-cursor" :class="{ aimed: target }"
      :style="{ left: cursor.x + 'px', top: cursor.y + 'px' }" aria-hidden="true">☝</span>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import GameSidePanel from '../common/GameSidePanel.vue';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { MenuGesture } from '../../../three/games/blackjack/menuGesture.js';
import { followIndex } from '../../../three/common/tracking/indexNavigation.js';

const props = defineProps({ board: Object, phase: String });
const emit = defineEmits(['choose-zone', 'move-chip', 'add-chip', 'review', 'submit', 'look']);
const video = ref(null);
const state = ref('off');
const error = ref('');
const cursor = shallowRef(null);
const target = ref(null);
const running = computed(() => ['permission', 'loading', 'on'].includes(state.value));
const message = computed(() => error.value || ({
  permission: '브라우저에서 카메라를 허용하세요.',
  loading: '손 인식 준비 중…',
  on: {
    zones: '검지로 이동 · 엄지와 검지로 선택',
    chips: '검지 좌우 · 주먹으로 칩 담기',
    review: '손바닥을 펴고 주먹으로 확정',
  }[props.phase] ?? '오른손을 보여주세요.',
}[state.value] ?? ''));

const menu = new MenuGesture();
let camera;
let trackingTimeout;
let pinchReady = false;
let pinchSince = null;
let lastFrame = 0;
let lastTarget = null;

function clearPointer() {
  clearTimeout(trackingTimeout);
  cursor.value = null;
  target.value = null;
  pinchReady = false;
  pinchSince = null;
  lastTarget = null;
  lastFrame = 0;
}

function findZone(points, aspect, now) {
  const tip = points[8];
  const board = props.board;
  if (!board?.getClientRects().length || getComputedStyle(board).visibility !== 'visible') return;
  const rect = board.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (1 - tip.x - .17) / .66));
  const y = Math.min(1, Math.max(0, (tip.y - .18) / .64));
  cursor.value = followIndex(cursor.value, {
    x: rect.left + 3 + x * (rect.width - 6),
    y: rect.top + 3 + y * (rect.height - 6),
  }, (now - (lastFrame || now - 33)) / 1000);
  lastFrame = now;
  const cell = document.elementFromPoint(cursor.value.x, cursor.value.y)?.closest('button[data-zone]');
  target.value = cell && board.contains(cell) ? cell.dataset.zone : null;

  const dist = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);
  const palmWidth = dist(points[5], points[17]);
  if (palmWidth < .025) return;
  const gap = dist(points[4], tip) / palmWidth;
  if (gap > .53) pinchReady = true;
  if (gap > .34 || !target.value || lastTarget !== target.value) pinchSince = null;
  lastTarget = target.value;
  const extendedIndex = dist(tip, points[0]) > dist(points[6], points[0]) * 1.1;
  if (!extendedIndex || gap > .34 || !pinchReady || !target.value) return;
  pinchSince ??= now;
  if (now - pinchSince < 90) return;
  pinchReady = false;
  emit('choose-zone', target.value);
}

function onHandFrame({ points, confidence = 1, aspect = 4 / 3, timestamp }) {
  const now = timestamp ?? performance.now();
  if (state.value !== 'on' || document.hidden || !['zones', 'chips', 'review'].includes(props.phase) ||
      points?.length !== 21 || confidence < .30 || points.some((point) => !Number.isFinite(point.x + point.y))) {
    clearPointer();
    menu.update({ now, context: props.phase });
    return;
  }
  clearTimeout(trackingTimeout);
  trackingTimeout = setTimeout(() => { clearPointer(); menu.block(); }, 420);
  if (props.phase === 'zones') {
    findZone(points, aspect, now);
    return;
  }
  const result = menu.update({ points, confidence, aspect, now, context: props.phase, repeatable: props.phase === 'chips' });
  if (props.phase === 'chips') {
    if (result.undo) emit('review');
    else if (result.move) emit('move-chip', result.move);
    else if (result.select) emit('add-chip');
  } else if (result.select) {
    emit('submit');
  }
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
        menu.block();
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

watch(() => props.phase, () => {
  clearPointer();
  menu.block();
});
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
  transform: translate(-50%, -20%);
  pointer-events: none;
  font-size: 29px;
  filter: drop-shadow(0 2px 6px #000a);
}
.roulette-hand-cursor.aimed { filter: drop-shadow(0 0 7px #50ffac); }
</style>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="test-drive" aria-label="G클래스 시승" @cancel.prevent="$emit('close')" @keydown.stop>
      <div ref="view" class="drive-view" @pointermove="look" @pointerleave="centerLook"></div>
      <video ref="video" class="drive-video" :class="{ fallback }" preload="metadata" playsinline
        :muted="muted" :src="source" @ended="playing = false" @error="status = '주행 영상을 불러오지 못했습니다.'"></video>
      <header>
        <h2>G클래스 시승</h2>
        <button autofocus type="button" @click="$emit('close')">내리기 (Esc)</button>
      </header>
      <p v-if="status" class="drive-status" role="status">{{ status }}</p>
      <footer aria-label="주행 영상 조작">
        <button type="button" @click="togglePlayback">{{ playing ? '일시정지' : '영상 재생' }}</button>
        <button type="button" @click="replay">다시 보기</button>
        <button type="button" @click="toggleMute">{{ muted ? '소리 켜기' : '음소거' }}</button>
      </footer>
    </dialog>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { createGClassCockpit } from '../../three/rooms/entrance/gClassCockpit.js';

defineEmits(['close']);
const dialog = ref(null), view = ref(null), video = ref(null);
const muted = ref(true), playing = ref(false), fallback = ref(false), status = ref('');
const source = import.meta.env.BASE_URL + 'models/g-class/test-drive.mp4';
let cockpit, previousFocus, active = true;

async function play() {
  const player = video.value;
  if (!player) return;
  status.value = '';
  try {
    await player.play();
    if (active) playing.value = true;
  } catch {
    if (active) status.value = '영상 재생 버튼을 눌러 주행을 시작하세요.';
  }
}

function togglePlayback() {
  if (!playing.value) { void play(); return; }
  video.value.pause();
  playing.value = false;
}
function replay() {
  video.value.currentTime = 0;
  void play();
}
function toggleMute() {
  muted.value = !muted.value;
  video.value.muted = muted.value;
}
function look(event) {
  const bounds = view.value.getBoundingClientRect();
  if (bounds.width && bounds.height) cockpit?.look(
    (event.clientX - bounds.left) / bounds.width - .5,
    (event.clientY - bounds.top) / bounds.height - .5,
  );
}
function centerLook() { cockpit?.look(0, 0); }

onMounted(() => {
  previousFocus = document.activeElement;
  dialog.value.showModal();
  try { cockpit = createGClassCockpit(view.value, video.value); }
  catch { fallback.value = true; }
  void play();
});
onBeforeUnmount(() => {
  active = false;
  video.value?.pause();
  cockpit?.dispose();
  dialog.value?.close();
  previousFocus?.focus?.();
});
</script>

<style scoped>
.test-drive[open] { position: fixed; inset: 0; margin: 0; width: 100%; height: 100dvh; max-width: none; max-height: none; box-sizing: border-box; border: 0; padding: 0; background: #0b100f; color: #f0e5cd; }
.test-drive::backdrop { background: #0b100f; }
.drive-view { position: absolute; inset: 0; animation: seat-in .52s ease both; }
.drive-view :deep(canvas) { display: block; width: 100%; height: 100%; }
.drive-video { position: absolute; inset: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.drive-video.fallback { width: 100%; height: 100%; opacity: 1; object-fit: contain; }
header, footer { position: absolute; display: flex; gap: 8px; align-items: center; z-index: 1; }
header { inset: 12px 16px auto; justify-content: space-between; }
h2 { margin: 0; padding: 7px 11px; background: #101613e0; border-radius: 8px; font-size: 1rem; }
footer { inset: auto 12px 14px; justify-content: center; flex-wrap: wrap; }
button { cursor: pointer; padding: 9px 13px; border: 1px solid #c5a87588; border-radius: 7px; color: #f4e2b8; background: #151c18ee; font: 600 .85rem system-ui, sans-serif; }
button:focus-visible { outline: 2px solid #e4c183; outline-offset: 2px; }
.drive-status { position: absolute; z-index: 1; bottom: 60px; width: 100%; text-align: center; color: #fff0cb; text-shadow: 0 2px 6px #000; }
@keyframes seat-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .drive-view { animation: none; } }
</style>

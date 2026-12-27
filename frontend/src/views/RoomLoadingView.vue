<template>
  <Teleport to="body">
    <div class="room-loading-ad">
      <div v-if="clip" class="media" :style="{ width: '75vw' }">
        <video
          :key="sequence"
          :data-sequence="sequence"
          :src="source"
          muted autoplay playsinline preload="auto"
          @playing="onPlaying"
          @timeupdate="onTimeUpdate"
          @ended="onEnded"
          @error="onError"
        />
        <button
          type="button"
          class="ad-skip"
          :disabled="!ready"
          @click="skip"
        >SKIP &raquo;</button>
      </div>
      <p v-else role="status">{{ label }} · {{ progress }}%</p>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import api from '../api';
import { roomTransitionAds } from '../config/roomTransitionAds.js';

const props = defineProps({
  roomId: { type: String, required: true },
  label: { type: String, required: true },
  progress: { type: Number, default: 0 },
  ready: Boolean,
});
const emit = defineEmits(['complete']);
const clip = ref(null);
const sequence = ref(0);
const source = computed(() => clip.value && import.meta.env.BASE_URL + 'ads/room-transitions/' + encodeURIComponent(clip.value.file));
const failed = new Set();
let previous;
let playbackId;
let started = false;
let impressionRecorded = false;
let completed = false;
let clipTimer;
let overallTimer;

function complete() {
  if (completed) return;
  completed = true;
  clearTimeout(clipTimer);
  clearTimeout(overallTimer);
  emit('complete');
}

function skip() {
  clearTimeout(clipTimer);
  clearTimeout(overallTimer);
  clip.value = null;
  if (props.ready) complete();
}

function select() {
  clearTimeout(clipTimer);
  if (props.ready) { complete(); return; }
  const candidates = roomTransitionAds.filter(({ id }) => !failed.has(id));
  if (!candidates.length) { skip(); return; }
  const alternatives = candidates.filter(({ id }) => id !== previous);
  const pool = alternatives.length ? alternatives : candidates;
  clip.value = pool[Math.floor(Math.random() * pool.length)];
  previous = clip.value.id;
  playbackId = globalThis.crypto?.randomUUID?.();
  started = false;
  sequence.value++;
  clipTimer = setTimeout(failClip, 5000);
}

function failClip() {
  if (!clip.value) return;
  failed.add(clip.value.id);
  skip();
}

function isCurrent(event) {
  return !completed && clip.value && Number(event.currentTarget.dataset.sequence) === sequence.value;
}

function onError(event) {
  if (isCurrent(event)) failClip();
}

function onEnded(event) {
  if (!isCurrent(event)) return;

  onTimeUpdate(event);
  skip();
}

function onPlaying(event) {
  if (!isCurrent(event) || started) return;

  started = true;

  clearTimeout(clipTimer);

  clipTimer = setTimeout(
    failClip,
    clip.value.durationMs + 3000
  );
}

function onTimeUpdate(event) {
  if (!isCurrent(event) || impressionRecorded) return;

  const video = event.currentTarget;

  const duration =
    Number.isFinite(video.duration) && video.duration > 0
      ? video.duration
      : clip.value.durationMs / 1000;

  let watchedSeconds = 0;

  for (let i = 0; i < video.played.length; i++) {
    watchedSeconds +=
      video.played.end(i) - video.played.start(i);
  }

  if (watchedSeconds < duration * 0.5) return;
  if (!playbackId) return;

  impressionRecorded = true;

  api.post('/room-transition-ads/impressions', {
    playbackId,
    adCode: clip.value.id,
    roomId: props.roomId,
  }, { timeout: 3000 }).catch(() => {});
}

watch(() => props.ready, (ready) => {
  if (ready && !clip.value) complete();
});
onMounted(() => {
  select();
  if (!completed && clip.value) overallTimer = setTimeout(() => {
    if (!props.ready) skip();
  }, 45000);
});
onBeforeUnmount(() => {
  clearTimeout(clipTimer);
  clearTimeout(overallTimer);
});
</script>

<style scoped>
.room-loading-ad {
  position: fixed;
  inset: 0;
  z-index: 2147482000;
  display: grid;
  place-items: center;
  background: #000;
  color: #fff;
}
.media { position: relative; max-width: min(75vw, 142vh); }
video { display: block; width: 100%; max-height: 80vh; object-fit: contain; }
.ad-skip {
  position: fixed;
  top: 24px;
  right: 28px;
  z-index: 2;
  padding: 10px 22px;
  border: 1px solid rgba(255,255,255,.3);
  border-radius: 999px;
  background: #fff;
  color: #191919;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1px;
  cursor: pointer;
  transition: transform .2s, opacity .2s;
}

.ad-skip:not(:disabled):hover {
  transform: scale(1.06);
}

.ad-skip:disabled {
  opacity: .3;
  cursor: default;
}
</style>

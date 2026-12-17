<template>
  <section class="site-intro" aria-label="CASH-NO 인트로" @keydown.esc.stop.prevent="finish">
    <video ref="video" :src="source" autoplay muted playsinline preload="auto"
      @playing="clearStartupTimer" @waiting="armStartupTimer" @ended="finish" @error="finish"></video>
    <div class="intro-actions">
      <button type="button" @click="toggleSound">{{ muted ? '소리 켜기' : '음소거' }}</button>
      <button type="button" autofocus @click="finish">건너뛰기</button>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

const emit = defineEmits(['complete']);
const source = import.meta.env.BASE_URL + 'intro/cash-no-intro.mp4';
const video = ref(null);
const muted = ref(true);
let startupTimer;
let completed = false;

function clearStartupTimer() {
  clearTimeout(startupTimer);
}

function finish() {
  if (completed) return;
  completed = true;
  clearStartupTimer();
  video.value?.pause();
  emit('complete');
}

function toggleSound() {
  if (!video.value) return;
  muted.value = !muted.value;
  video.value.muted = muted.value;
}

function armStartupTimer() {
  clearStartupTimer();
  startupTimer = setTimeout(finish, 8000);
}

onMounted(() => {
  armStartupTimer();
  video.value.play().catch(finish);
});
onBeforeUnmount(clearStartupTimer);
</script>

<style scoped>
.site-intro {
  position: fixed;
  inset: 0;
  background: #000;
  display: grid;
  place-items: center;
  z-index: 1000;
}

video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.intro-actions {
  position: absolute;
  top: max(14px, env(safe-area-inset-top));
  right: max(14px, env(safe-area-inset-right));
  display: flex;
  gap: 8px;
}

button {
  border: 1px solid #dec89186;
  border-radius: 999px;
  padding: 8px 14px;
  background: #15130de8;
  color: #fff4dc;
  font: 600 .85rem/1.3 system-ui, sans-serif;
  cursor: pointer;
}

button:focus-visible {
  outline: 2px solid #f8d486;
  outline-offset: 3px;
}
</style>

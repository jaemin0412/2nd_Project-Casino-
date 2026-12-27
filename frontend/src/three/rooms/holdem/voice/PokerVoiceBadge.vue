<script setup>
import { computed, inject, nextTick, ref, watch } from 'vue';
import { pokerVoiceKey } from './usePokerVoice.js';

const props = defineProps({ seat: Object });
const voice = inject(pokerVoiceKey);
const anchor = ref(null);
const panel = ref(null);
const position = ref({});
const peer = computed(() => {
  const seat = props.seat;
  if (!seat || seat.isBot || seat.isEmpty || seat.disconnected || seat.queuedForNextHand) return null;
  return voice.roster.value.find(item => item.seatIndex === seat.seatIndex) || null;
});
const self = computed(() => peer.value && voice.isSelf(peer.value.socketId));
const opened = computed(() => peer.value && voice.openPeer.value === peer.value.socketId);
const effective = computed(() => voice.effectiveVolume(peer.value?.userId));
const label = computed(() => (self.value ? '내 마이크' : props.seat.name + ' 마이크 · 음량 조절'));

function place() {
  if (!anchor.value || !panel.value) return;
  const rect = anchor.value.getBoundingClientRect();
  const width = panel.value.offsetWidth;
  const height = panel.value.offsetHeight;
  const left = rect.right + width + 16 <= window.innerWidth ? rect.right + 8 : rect.left - width - 8;
  position.value = {
    left: Math.max(8, Math.min(left, window.innerWidth - width - 8)) + 'px',
    top: Math.max(8, Math.min(rect.top - 8, window.innerHeight - height - 8)) + 'px',
  };
}

function dismiss(restore = false) {
  voice.openPeer.value = null;
  if (restore) anchor.value?.focus({ preventScroll: true });
}
function toggle() {
  if (opened.value) return dismiss();
  voice.openPeer.value = peer.value.socketId;
  void voice.resumeAudio();
}
function outside(event) {
  if (!panel.value?.contains(event.target) && !anchor.value?.contains(event.target)) dismiss();
}
function onEscape(event) {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  event.stopPropagation();
  dismiss(true);
}

watch(opened, async (isOpen, _, cleanup) => {
  if (!isOpen) return;
  let active = true;
  cleanup(() => {
    active = false;
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onEscape, true);
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
  });
  await nextTick();
  if (!active) return;
  place();
  panel.value?.querySelector('input')?.focus({ preventScroll: true });
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', onEscape, true);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
});
</script>

<template>
  <component
    :is="self ? 'span' : 'button'" v-if="peer?.mic || opened" ref="anchor"
    class="poker-voice-badge" :class="{ speaking: peer.speaking, 'mic-off': !peer.mic && opened }"
    :type="self ? undefined : 'button'" :role="self ? 'img' : undefined" :title="label"
    :aria-label="label" :aria-expanded="self ? undefined : Boolean(opened)"
    :aria-haspopup="self ? undefined : 'dialog'" @click.stop="!self && toggle()"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <rect x="9" y="2" width="6" height="13" rx="3" />
      <path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-4 0h8" />
    </svg>
  </component>

  <Teleport to="body">
    <div v-if="opened" ref="panel" class="poker-voice-volume" role="dialog" :aria-label="label" :style="position">
      <div class="poker-voice-volume-title">
        <strong>{{ seat.name }}</strong>
        <button type="button" aria-label="닫기" @click="dismiss(true)">×</button>
      </div>
      <div class="poker-voice-volume-controls">
        <button
          type="button" :aria-pressed="effective === 0" :aria-label="effective === 0 ? '음소거 해제' : '음소거'"
          @click="voice.toggleMute(peer.userId)"
        >{{ effective === 0 ? '🔇' : '🔊' }}</button>
        <input type="range" min="0" max="100" aria-label="상대 음량" :value="effective"
          @input="voice.setVolume(peer.userId, Number($event.target.value))" />
        <output>{{ effective }}%</output>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.poker-voice-badge {
  position: absolute; inset: -4px -5px auto auto; z-index: 2;
  display: grid; place-items: center; width: 20px; height: 20px; padding: 2px;
  border: 1px solid #d3ac62; border-radius: 50%; background: #131819; color: #ffde99; opacity: .35;
}
button.poker-voice-badge { cursor: pointer; }
.poker-voice-badge svg { width: 13px; height: 13px; }
.poker-voice-badge.speaking { color: #74f5a8; border-color: #74f5a8; opacity: 1; }
.poker-voice-badge.mic-off { opacity: 0; pointer-events: none; }
.poker-voice-badge:focus-visible { outline: 2px solid #fff2ca; outline-offset: 2px; }
.poker-voice-volume {
  position: fixed; z-index: 10000; width: min(210px, calc(100vw - 16px)); box-sizing: border-box;
  padding: 9px; border: 1px solid #a98139; border-radius: 9px; background: #171715; color: #fae0a3;
  box-shadow: 0 5px 22px #000a; font: 13px system-ui, sans-serif;
}
.poker-voice-volume-title, .poker-voice-volume-controls { display: flex; align-items: center; gap: 6px; }
.poker-voice-volume-title { justify-content: space-between; overflow-wrap: anywhere; }
.poker-voice-volume button { border: 1px solid #786137; border-radius: 4px; background: #292217; color: inherit; cursor: pointer; }
.poker-voice-volume input { min-width: 0; flex: 1; accent-color: #ddb35c; }
.poker-voice-volume output { min-width: 35px; text-align: right; }
</style>

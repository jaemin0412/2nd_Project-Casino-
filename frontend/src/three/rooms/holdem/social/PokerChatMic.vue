<script setup>
import { inject } from 'vue';
import { pokerVoiceKey } from '../voice/usePokerVoice.js';
const voice = inject(pokerVoiceKey);
</script>

<template>
  <button v-if="voice" type="button" class="poker-chat-icon poker-chat-mic"
    :class="{ active: voice.micOn.value, speaking: voice.speakingNow.value }"
    :aria-pressed="voice.micOn.value" :disabled="!voice.joined.value"
    :aria-label="voice.micOn.value ? '마이크 끄기' : '마이크 켜기'"
    :title="voice.joined.value ? '마이크 켜기 또는 끄기 (~)' : '음성채팅 연결 대기 중'"
    @click="voice.toggleMic">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M6 11v1a6 6 0 0 0 12 0v-1m-6 7v3m-4 0h8" stroke-linecap="round"/>
      <path v-if="!voice.micOn.value" d="M4 4l16 16" stroke-linecap="round"/>
    </svg>
  </button>
</template>

<style scoped>
.poker-chat-mic { color: #b9b9bb; }
.poker-chat-mic.active { color: #9af1b0; }
.poker-chat-mic.speaking { border-color: #71e69b; box-shadow: 0 0 9px #71e69b66; }
</style>

<script setup>
import { inject } from 'vue';
import PokerVoiceBadge from './PokerVoiceBadge.vue';
import { pokerVoiceKey } from './usePokerVoice.js';

defineProps({ seat: Object });
const { eligible, joined, status, hasPeers, audioReady, resumeAudio, connectVoice } = inject(pokerVoiceKey);
</script>

<template>
  <span v-if="eligible" class="poker-voice-status">
    <span class="poker-voice-own" title="백틱(~)으로 마이크 켜기 또는 끄기">
      <kbd v-if="joined">~</kbd><PokerVoiceBadge :seat="seat" />
    </span>
    <button v-if="joined && hasPeers && !audioReady" type="button" @click="resumeAudio">음성 듣기</button>
    <button v-else-if="!joined && status" type="button" @click="connectVoice()">음성 다시 연결</button>
    <span v-if="status" class="poker-voice-message" role="status">{{ status }}</span>
  </span>
</template>

<style scoped>
.poker-voice-status { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; color: #f1d38f; font: 11px/1.3 system-ui, sans-serif; }
.poker-voice-own { position: relative; display: inline-block; min-width: 20px; padding-right: 12px; }
.poker-voice-own kbd, .poker-voice-status button { padding: 1px 5px; border: 1px solid #786137; border-radius: 4px; background: #292217; color: inherit; }
.poker-voice-status button { cursor: pointer; }
.poker-voice-message { color: #f5c988; overflow-wrap: anywhere; }
</style>

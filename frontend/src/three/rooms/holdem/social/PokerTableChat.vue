<script setup>
import { inject, nextTick, ref, watch } from 'vue';
import PokerChatMic from './PokerChatMic.vue';
import PokerEmotePicker from './PokerEmotePicker.vue';
import { pokerSocialKey } from './usePokerSocial.js';

defineProps({ firstPack: String });

const { emoteBlockedSeconds, seated, connected, ready, canSend, messages, roomId, sync, sendChat } = inject(pokerSocialKey);
const draft = ref('');
const status = ref('');
const sending = ref(false);
const composing = ref(false);
const list = ref(null);

watch(messages, async (next, previous) => {
  const panel = list.value;
  const nearLatest = !panel || panel.scrollHeight - panel.scrollTop - panel.clientHeight < 24;
  if (nearLatest || !previous.length) {
    await nextTick();
    if (list.value) list.value.scrollTop = list.value.scrollHeight;
  }
}, { flush: 'pre' });

watch(roomId, () => { draft.value = ''; status.value = ''; sending.value = false; });
watch(seated, value => { if (!value) { draft.value = ''; status.value = ''; } });

function handleEnter(event) {
  if (composing.value || event.isComposing || event.keyCode === 229) event.preventDefault();
}

async function submit() {
  const message = draft.value.trim();
  if (!canSend.value || !message || sending.value || composing.value) return;
  const currentRoom = roomId();
  sending.value = true;
  status.value = '';
  const error = await sendChat(message);
  if (currentRoom !== roomId()) return;
  status.value = error;
  if (!error) {
    if (draft.value.trim() === message) draft.value = '';
  }
  sending.value = false;
}
</script>

<template>
  <section class="poker-chat" aria-label="테이블 채팅">
    <div class="poker-chat-heading">
      <strong>테이블 채팅</strong>
      <button v-if="seated && connected && !ready" type="button" @click="sync">다시 연결</button>
    </div>
    <div ref="list" class="poker-chat-messages" role="log">
      <p v-for="message in messages" :key="message.id">
        <strong>{{ message.name }}</strong> {{ message.text }}
      </p>
      <p v-if="!messages.length" class="poker-chat-empty">
        {{ !seated ? '착석 후 채팅할 수 있어요.' : !ready ? '채팅 연결 대기 중' : '첫 메시지를 보내 보세요.' }}
      </p>
    </div>
    <p v-if="emoteBlockedSeconds" class="poker-chat-error" role="status">[시스템] 도배방지를 위해 10초간 이모티콘이 금지됩니다.</p>
    <p v-if="status" class="poker-chat-error" role="status">{{ status }}</p>
    <form class="poker-chat-form" @submit.prevent="submit" @keydown.stop>
      <input
        v-model="draft" aria-label="채팅 메시지" placeholder="메시지 입력" maxlength="160"
        autocomplete="off" :disabled="!canSend" @keydown.enter="handleEnter"
        @compositionstart="composing = true" @compositionend="composing = false"
      />
      <PokerEmotePicker :first-pack="firstPack" />
      <PokerChatMic />
      <button type="submit" :disabled="!canSend || !draft.trim() || sending">전송</button>
    </form>
  </section>
</template>

<style scoped>
.poker-chat {
  min-width: 0; min-height: 0; align-self: stretch; display: flex; flex-direction: column;
  gap: 5px; padding: 8px; border: 1px solid #a7814345; border-radius: 8px;
  color: #f5e2bf; background: #100f13c9; font: 12px/1.35 system-ui, sans-serif;
}
.poker-chat-heading { display: flex; align-items: center; justify-content: space-between; gap: 4px; color: #e8c77d; }
.poker-chat-messages { flex: 1 1 70px; min-height: 44px; max-height: 132px; overflow: auto; overflow-wrap: anywhere; }
.poker-chat-messages p, .poker-chat-error { margin: 0 0 3px; }
.poker-chat-messages strong { color: #e8c77d; margin-right: .25em; }
.poker-chat-empty { color: #c0b3a0; }
.poker-chat-error { color: #ffbc98; }
.poker-chat-form { display: flex; gap: 4px; }
.poker-chat input, .poker-chat :deep(button) { padding: 4px 6px; border: 1px solid #997e51; border-radius: 4px; font: inherit; }
.poker-chat input { flex: 1; min-width: 0; color: #fff0d5; background: #16151c; }
.poker-chat button { color: #221609; background: #dfbc72; white-space: nowrap; cursor: pointer; }
.poker-chat :disabled { opacity: .5; cursor: default; }
.poker-chat-form { align-items: stretch; }
.poker-chat-form :deep(.poker-chat-icon) {
  display: grid; place-items: center; min-width: 30px; min-height: 28px;
  background: #2d2117; color: #e5c77d; padding: 3px 5px;
}
.poker-chat-form :deep(.poker-chat-icon svg) { width: 17px; height: 17px; }
.poker-chat-form :deep(.poker-chat-mic:not(.active)) { color: #b9b9bb; }
.poker-chat-form :deep(.poker-chat-mic.active) { color: #9af1b0; }
.poker-chat-error { color: #ff9f98; }
</style>

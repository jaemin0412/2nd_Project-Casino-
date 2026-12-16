<template>
  <div class="chat-box" :class="{ active: isFocused }">
    <!-- 메시지 목록 -->
    <div ref="listRef" class="chat-list">
      <div v-if="messages.length === 0" class="chat-empty">
        채팅 기록이 여기에 표시됩니다.
      </div>
      <div v-for="msg in messages" :key="msg.id" class="chat-item">
        <span class="time">[{{ msg.timestamp }}]</span>
        <span class="scope" :class="msg.scope">
          {{ msg.scope === 'room' ? '방' : '전체' }}
        </span>
        <span class="nick">{{ msg.nickname }}:</span>
        <span class="text">{{ msg.message }}</span>
      </div>
    </div>

    <!-- 입력창 -->
    <div class="chat-input-row">
      <button type="button" class="scope-btn" @click="toggleScope">
        {{ scope === 'all' ? '전체' : '현재방' }}
      </button>
      <input
        ref="inputRef"
        v-model="draft"
        type="text"
        maxlength="150"
        placeholder="Enter 키로 채팅 입력..."
        @focus="onFocus"
        @blur="onBlur"
        @keydown.enter.stop="onEnterKey"
        @keydown.esc.stop.prevent="closeInput"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  socket: { type: Object, required: true },
  nickname: { type: String, default: 'Guest' },
  roomId: { type: String, default: 'lobby' },
});

const emit = defineEmits(['typing-change']);

const messages = ref([]);
const draft = ref('');
const scope = ref('all'); // 'all' | 'room'
const isFocused = ref(false);
const inputRef = ref(null);
const listRef = ref(null);

const toggleScope = () => {
  scope.value = scope.value === 'all' ? 'room' : 'all';
};

const onFocus = () => {
  isFocused.value = true;
  document.exitPointerLock?.(); // 1인칭/3인칭 마우스 잠금 해제
  emit('typing-change', true);
};

const onBlur = () => {
  isFocused.value = false;
  emit('typing-change', false);
};

const closeInput = () => {
  draft.value = '';
  inputRef.value?.blur();
};

const sendMessage = () => {
  const text = draft.value.trim();
  if (text && props.socket) {
    props.socket.emit('chat:send', {
      message: text,
      nickname: props.nickname,
      roomId: props.roomId,
      scope: scope.value,
    });
  }
  draft.value = '';
  inputRef.value?.blur(); // 전송 후 바로 게임 조작으로 복귀
};

const onEnterKey = (e) => {
  if (e.isComposing || e.keyCode === 229) return; // 한글 조합 중 중복 입력 방지
  e.preventDefault();
  sendMessage();
};

const handleGlobalEnter = (e) => {
  if (e.key === 'Enter' && !isFocused.value) {
    e.preventDefault();
    inputRef.value?.focus();
  }
};

const handleIncoming = async (data) => {
  // '현재방' 채팅은 같은 방 유저에게만 표시
  if (data.scope === 'room' && data.roomId !== props.roomId) return;
  messages.value.push(data);
  if (messages.value.length > 60) messages.value.shift();
  await nextTick();
  if (listRef.value) {
    listRef.value.scrollTop = listRef.value.scrollHeight;
  }
};

onMounted(() => {
  props.socket?.on('chat:message', handleIncoming);
  window.addEventListener('keydown', handleGlobalEnter);
});

onUnmounted(() => {
  props.socket?.off('chat:message', handleIncoming);
  window.removeEventListener('keydown', handleGlobalEnter);
});
</script>

<style scoped>
.chat-box {
  position: fixed;
  left: 20px;
  bottom: 20px;
  width: 340px;
  background: rgba(12, 12, 18, 0.55);
  border: 1px solid rgba(212, 175, 55, 0.35);
  border-radius: 10px;
  padding: 10px;
  color: #f4f1ea;
  font-size: 13px;
  z-index: 50;
  backdrop-filter: blur(4px);
  transition: background 0.2s;
}
.chat-box.active {
  background: rgba(12, 12, 18, 0.85);
  border-color: rgba(212, 175, 55, 0.85);
}
.chat-list {
  min-height: 110px;
  max-height: 180px;
  overflow-y: auto;
  margin-bottom: 8px;
  line-height: 1.45;
  word-break: break-word;
}
.chat-empty {
  color: rgba(244, 241, 234, 0.45);
  font-size: 12px;
  padding: 6px 2px;
}
.chat-item { margin-bottom: 4px; }
.time { color: #8c8c9a; margin-right: 4px; font-size: 11px; }
.scope {
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 11px;
  margin-right: 5px;
}
.scope.all { background: rgba(212, 175, 55, 0.25); color: #f5d376; }
.scope.room { background: rgba(80, 180, 255, 0.25); color: #8fd3ff; }
.nick { font-weight: 700; color: #f5d376; margin-right: 5px; }
.chat-input-row { display: flex; gap: 6px; }
.scope-btn {
  background: rgba(212, 175, 55, 0.2);
  color: #f5d376;
  border: 1px solid rgba(212, 175, 55, 0.4);
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.chat-input-row input {
  flex: 1;
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 6px;
  padding: 6px 8px;
  color: #fff;
  outline: none;
}
</style>
import { computed, onBeforeUnmount, provide, ref, shallowRef, watch } from 'vue';

export const pokerSocialKey = Symbol('pokerSocial');
const MAX_MESSAGES = 40;
const REACTION_DURATION = 2600;
const errors = {
  NOT_SEATED: '테이블에 착석한 뒤 전송할 수 있어요.',
  TOO_FAST: '잠깐 기다린 뒤 다시 보내세요.',
  INVALID_MESSAGE: '메시지는 160자까지 보낼 수 있어요.',
  INVALID_REACTION: '사용할 수 없는 감정표현이에요.',
};

export function usePokerSocial({ socket, roomId, seat, enabled }) {
  const connected = ref(false);
  const ready = ref(false);
  const messages = shallowRef([]);
  const choices = shallowRef([]);
  const reactions = shallowRef(new Map());
  const timers = new Map();
  const seated = computed(() => {
    const current = seat();
    return Boolean(enabled() && current && !current.disconnected && !current.queuedForNextHand);
  });
  const canSend = computed(() => seated.value && connected.value && ready.value);
  let activeSocket;
  let version = 0;
  let syncing = false;

  function reset() {
    version++;
    ready.value = false;
    syncing = false;
    messages.value = [];
    choices.value = [];
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    reactions.value = new Map();
  }

  function mergeMessages(incoming) {
    const byId = new Map(messages.value.map(message => [message.id, message]));
    for (const message of incoming) if (message.roomId === roomId()) byId.set(message.id, message);
    messages.value = [...byId.values()].sort((a, b) => a.id - b.id).slice(-MAX_MESSAGES);
  }

  async function sync() {
    if (!seated.value || !activeSocket?.connected || ready.value || syncing) return;
    const currentVersion = version;
    syncing = true;
    try {
      const reply = await activeSocket.timeout(3500).emitWithAck('poker:social:sync', { roomId: roomId() });
      if (version !== currentVersion || !reply?.ok) return;
      mergeMessages(reply.messages);
      choices.value = reply.reactions;
      ready.value = true;
    } catch {
      // 게임 연결과 채팅 연결은 독립적으로 동작합니다. 다시 연결 버튼으로 재시도할 수 있습니다.
    } finally {
      if (version === currentVersion) syncing = false;
    }
  }

  function onMessage(message) {
    if (seated.value && message?.roomId === roomId()) mergeMessages([message]);
  }

  function onReaction(reaction) {
    if (!seated.value || reaction?.roomId !== roomId()) return;
    const { userId, emoji } = reaction;
    clearTimeout(timers.get(userId));
    reactions.value = new Map(reactions.value).set(userId, emoji);
    timers.set(userId, setTimeout(() => {
      const next = new Map(reactions.value);
      next.delete(userId);
      reactions.value = next;
      timers.delete(userId);
    }, REACTION_DURATION));
  }

  function onTableState(state) {
    if (state?.roomId === roomId()) void sync();
  }

  const events = {
    connect: () => { connected.value = true; },
    disconnect: () => { connected.value = false; reset(); },
    'table:state': onTableState,
    'poker:social:message': onMessage,
    'poker:social:reaction': onReaction,
  };

  function detach() {
    if (activeSocket) {
      for (const [event, listener] of Object.entries(events)) activeSocket.off(event, listener);
    }
    activeSocket = undefined;
    connected.value = false;
    reset();
  }

  watch(socket, next => {
    detach();
    if (!next) return;
    activeSocket = next;
    for (const [event, listener] of Object.entries(events)) next.on(event, listener);
    connected.value = next.connected;
  }, { immediate: true });

  watch([seated, connected, roomId, socket], ([hasSeat, isConnected, nextRoom], [, , previousRoom]) => {
    if (!hasSeat || !isConnected || (previousRoom && previousRoom !== nextRoom)) reset();
    if (hasSeat && isConnected) void sync();
  }, { immediate: true });

  async function send(event, content) {
    if (!canSend.value) return '채팅 연결을 확인해 주세요.';
    try {
      const reply = await activeSocket.timeout(3500).emitWithAck(event, { roomId: roomId(), ...content });
      if (reply?.ok) return '';
      return errors[reply?.reason] ?? '전송하지 못했어요. 다시 시도해 주세요.';
    } catch {
      return '전송 결과를 확인하지 못했어요.';
    }
  }

  onBeforeUnmount(detach);
  provide(pokerSocialKey, {
    seated, connected, ready, canSend, messages, choices, reactions, roomId, sync,
    sendChat: message => send('poker:social:chat', { message }),
    sendReaction: emoji => send('poker:social:react', { emoji }),
  });
}

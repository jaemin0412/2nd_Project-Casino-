import { computed, onBeforeUnmount, provide, ref, shallowRef, watch } from 'vue';

import { setMediaVolume } from '../../../../settings/audioMixer.js';
import { findEmote } from './pokerEmotes.js';

export const pokerSocialKey = Symbol('pokerSocial');
const MAX_MESSAGES = 40;
const REACTION_DURATION = 2000;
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
  const emoteBlockedSeconds = ref(0);
  const emoteVolume = ref(.4);
  try {
    const saved = localStorage.getItem('cashno.poker.emoteVolume');
    if (saved !== null && Number.isFinite(Number(saved))) emoteVolume.value = Math.max(0, Math.min(1, Number(saved)));
  } catch { /* Storage is optional. */ }
  let restrictionTimer;
  let voiceTimer;
  let emoteAudio;
  const clips = import.meta.glob('./audio/*.wav', { eager: true, query: '?url', import: 'default' });
  let nextReactionId = 0;

  function setEmoteVolume(value) {
    emoteVolume.value = value;
    if (!value) stopEmoteVoice();
    else if (emoteAudio) setMediaVolume(emoteAudio, value * .8);
    try { localStorage.setItem('cashno.poker.emoteVolume', String(value)); } catch { /* Storage is optional. */ }
  }

  function stopEmoteVoice() {
    clearTimeout(voiceTimer);
    voiceTimer = undefined;
    emoteAudio?.pause();
    emoteAudio = undefined;
  }

  function scheduleEmoteVoice(emoji) {
    const emote = findEmote(emoji);
    const url = emote && clips['./audio/' + emote.motion + '.wav'];
    if (!url || !emoteVolume.value || voiceTimer || emoteAudio) return;
    voiceTimer = setTimeout(() => {
      voiceTimer = undefined;
      if (!emoteVolume.value) return;
      const clip = new Audio(url);
      emoteAudio = clip;
      setMediaVolume(clip, emoteVolume.value * .8);
      const clear = () => { if (emoteAudio === clip) emoteAudio = undefined; };
      clip.addEventListener('ended', clear, { once: true });
      clip.addEventListener('error', clear, { once: true });
      clip.play().catch(clear);
    }, 250);
  }

  function blockEmotes(retryAfterMs) {
    clearInterval(restrictionTimer);
    const until = Date.now() + Math.min(10000, retryAfterMs);
    function tick() {
      emoteBlockedSeconds.value = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      if (!emoteBlockedSeconds.value) clearInterval(restrictionTimer);
    }
    restrictionTimer = setInterval(tick, 200);
    tick();
  }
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
    stopEmoteVoice();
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
    if (reaction.userId == null || reaction.userId === '') return;
    const userId = String(reaction.userId);
    const pack = /(?:^|:)SEOTDA$/i.test(roomId()) ? 'hwatu' : 'trump';
    const emoji = findEmote(reaction.emoji, pack)?.id ?? reaction.emoji;
    scheduleEmoteVoice(emoji);
    clearTimeout(timers.get(userId));
    reactions.value = new Map(reactions.value).set(userId, { emoji, id: ++nextReactionId });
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
      if (event === 'poker:social:react' && reply?.reason === 'REACTION_BLOCKED') {
        blockEmotes(reply.retryAfterMs || 10000);
        return '이모티콘을 잠시 사용할 수 없어요.';
      }
      return errors[reply?.reason] ?? '전송하지 못했어요. 다시 시도해 주세요.';
    } catch {
      return '전송 결과를 확인하지 못했어요.';
    }
  }

  onBeforeUnmount(() => { clearInterval(restrictionTimer); detach(); });
  provide(pokerSocialKey, {
    seated, connected, ready, canSend, messages, choices, reactions, roomId, sync,
    emoteBlockedSeconds, emoteVolume, setEmoteVolume,
    sendChat: message => send('poker:social:chat', { message }),
    sendReaction: emoji => send('poker:social:react', { emoji }),
  });
}

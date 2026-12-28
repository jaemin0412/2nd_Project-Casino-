import { computed, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch } from 'vue';
import { activeMenu } from '../../../../settings/inputProtection.js';
import { createVoiceAudio } from './voiceAudio.js';
import { createVoicePeers } from './voicePeers.js';

export const pokerVoiceKey = Symbol('pokerVoice');
const DEFAULT_VOLUME = { volume: 100, previous: 100, muted: false };

export function usePokerVoice({ socket, roomId, seat, enabled, blocked }) {
  const connected = ref(false);
  const joined = ref(false);
  const audioReady = ref(false);
  const micOn = ref(false);
  const speakingNow = ref(false);
  const roster = shallowRef([]);
  const preferences = shallowRef(new Map());
  const openPeer = ref(null);
  const status = ref('');
  const eligible = computed(() => enabled() && seat() && !seat().disconnected && !seat().queuedForNextHand);
  const hasPeers = computed(() => roster.value.some(peer => peer.socketId !== socket()?.id));

  let transport;
  let peers;
  let track;
  let pendingPermission = false;
  let version = 0;
  let request;
  let retryTimer;
  const audio = createVoiceAudio(ready => { audioReady.value = ready; });

  function announce(speaking = false) {
    micOn.value = Boolean(track);
    speakingNow.value = micOn.value && speaking;
    if (joined.value && transport?.connected) {
      transport.emit('voice:state', { mic: !!track, speaking });
    }
  }

  function stopMic() {
    if (!track) return;
    audio.stopMeter();
    // OFF 즉시 브라우저의 마이크 캡처를 종료하고 송신기에서도 트랙을 제거합니다.
    track.stop();
    track = undefined;
    peers?.replaceTrack(null);
    announce();
  }

  function reset() {
    version++;
    clearTimeout(retryTimer);
    request?.abort();
    request = undefined;
    pendingPermission = false;
    joined.value = false;
    stopMic();
    peers?.close();
    peers = undefined;
    audio.close();
    roster.value = [];
    openPeer.value = null;
    status.value = '';
  }

  async function connectVoice(attempt = 0) {
    const current = transport;
    const currentVersion = version;
    if (!current?.connected || !eligible.value || request || joined.value) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia
        || !window.RTCPeerConnection || !(window.AudioContext || window.webkitAudioContext)) {
      status.value = '음성채팅은 HTTPS 또는 localhost와 지원 브라우저에서 사용할 수 있어요.';
      return;
    }

    const controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch('/casino/voice/session', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ socketId: current.id, roomId: roomId() }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Voice session unavailable');
      const { ticket, iceServers } = await response.json();
      if (currentVersion !== version) return;
      peers = createVoicePeers({
        iceServers,
        localId: current.id,
        getTrack: () => track || null,
        send: (to, message) => current.emit('voice:signal', { to, ...message }),
        onTrack(id, remoteTrack) {
          const peer = roster.value.find(item => item.socketId === id);
          if (!peer) return;
          try {
            audio.add(id, remoteTrack, effectiveVolume(peer.userId));
          } catch {
            status.value = '일부 음성을 재생하지 못했어요.';
          }
        },
        onRemove: audio.remove,
        onFailure() { status.value = '일부 음성 연결을 사용할 수 없어요. 게임은 계속할 수 있어요.'; },
      });
      const reply = await current.timeout(5000).emitWithAck('voice:join', { ticket });
      if (currentVersion !== version) return;
      if (!reply?.ok) throw new Error('Voice admission denied');
      joined.value = true;
      status.value = '';
    } catch {
      if (currentVersion !== version) return;
      if (current.connected) current.emit('voice:leave');
      peers?.close();
      peers = undefined;
      status.value = '음성채팅에 연결하지 못했어요.';
      if (attempt < 2) retryTimer = setTimeout(() => connectVoice(attempt + 1), 3200);
    } finally {
      clearTimeout(timeout);
      if (request === controller) request = undefined;
    }
  }

  function onRoster(list) {
    if (!peers || !Array.isArray(list)) return;
    roster.value = list;
    const others = new Set(list.filter(peer => peer.socketId !== transport.id).map(peer => peer.socketId));
    if (openPeer.value && !others.has(openPeer.value)) openPeer.value = null;
    try {
      peers.update(others);
    } catch {
      status.value = '음성 연결 설정을 확인해 주세요.';
    }
  }

  function onSignal(message) { if (message) peers?.receive(message); }
  function onClosed() {
    reset();
    if (eligible.value) {
      status.value = '음성 연결이 종료됐어요. 다시 연결하려면 음성 버튼을 누르세요.';
    }
  }
  function onConnect() { connected.value = true; }
  function onDisconnect() {
    connected.value = false;
    reset();
  }

  async function resumeAudio() {
    if (!joined.value) return;
    await audio.resume().catch(() => { status.value = '브라우저에서 음성 재생을 시작하지 못했어요.'; });
  }

  async function toggleMic() {
    if (!joined.value || pendingPermission) return;
    if (track) {
      stopMic();
      return;
    }
    const currentVersion = version;
    pendingPermission = true;
    status.value = '';
    void resumeAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (currentVersion !== version || !joined.value) {
        stream.getTracks().forEach(item => item.stop());
        return;
      }
      track = stream.getAudioTracks()[0];
      if (!track) throw new DOMException('No microphone', 'NotFoundError');
      const captured = track;
      captured.addEventListener('ended', () => { if (track === captured) stopMic(); }, { once: true });
      peers?.replaceTrack(track);
      announce();
      audio.monitor(track, announce);
    } catch (error) {
      if (currentVersion !== version) return;
      stopMic();
      status.value = error.name === 'NotAllowedError' ? '마이크 사용 권한을 허용해 주세요.'
        : error.name === 'NotFoundError' ? '연결된 마이크를 찾지 못했어요.'
        : '마이크를 사용할 수 없어요. 게임은 계속할 수 있어요.';
    } finally {
      if (currentVersion === version) pendingPermission = false;
    }
  }

  function onKey(event) {
    if (event.code !== 'Backquote' || !joined.value || activeMenu.value || blocked?.()
        || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey
        || event.target?.isContentEditable
        || event.target?.closest?.('input, textarea, select, [role="textbox"], [role="dialog"], dialog[open]')) return;
    event.preventDefault();
    void toggleMic();
  }

  function preference(userId) { return preferences.value.get(userId) ?? DEFAULT_VOLUME; }
  function effectiveVolume(userId) {
    const value = preference(userId);
    return value.muted ? 0 : value.volume;
  }
  function saveVolume(userId, next) {
    preferences.value = new Map(preferences.value).set(userId, next);
    for (const peer of roster.value) {
      if (peer.userId === userId) audio.setVolume(peer.socketId, effectiveVolume(userId));
    }
  }
  function setVolume(userId, value) {
    const volume = Math.max(0, Math.min(100, Number(value) || 0));
    saveVolume(userId, { volume, previous: volume || preference(userId).previous, muted: false });
  }
  function toggleMute(userId) {
    const current = preference(userId);
    if (current.muted || current.volume === 0) {
      saveVolume(userId, { ...current, volume: current.previous, muted: false });
    } else saveVolume(userId, { ...current, muted: true });
  }

  const events = {
    'voice:roster': onRoster, 'voice:signal': onSignal, 'voice:closed': onClosed,
    connect: onConnect, disconnect: onDisconnect,
  };

  function detach() {
    if (transport) {
      if (transport.connected && (joined.value || request || peers)) transport.emit('voice:leave');
      for (const [event, handler] of Object.entries(events)) transport.off(event, handler);
    }
    reset();
    transport = undefined;
    connected.value = false;
  }

  const stopSocketWatch = watch(socket, next => {
    detach();
    transport = next;
    if (!next) return;
    for (const [event, handler] of Object.entries(events)) next.on(event, handler);
    connected.value = next.connected;
  }, { immediate: true });

  watch([eligible, connected, roomId, socket], ([isEligible, isConnected, nextRoom], [, , previousRoom]) => {
    if (previousRoom && previousRoom !== nextRoom) preferences.value = new Map();
    if (!isEligible || !isConnected || (previousRoom && previousRoom !== nextRoom)) {
      if (transport?.connected && (joined.value || request || peers)) transport.emit('voice:leave');
      reset();
    }
    if (isEligible && isConnected) void connectVoice();
  }, { immediate: true });

  watch(enabled, isEnabled => {
    if (!isEnabled) preferences.value = new Map();
  });

  function onPageHide() {
    if (transport?.connected && (joined.value || request || peers)) transport.emit('voice:leave');
    reset();
  }
  function onPageShow() { if (eligible.value && connected.value) void connectVoice(); }
  onMounted(() => {
    window.addEventListener('keydown', onKey);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
  });
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    stopSocketWatch();
    detach();
  });

  provide(pokerVoiceKey, {
    openPeer, roster, isSelf: id => id === transport?.id,
    effectiveVolume, setVolume, toggleMute, resumeAudio, joined, micOn, speakingNow, toggleMic,
  });
  return { eligible, joined, status, audioReady, hasPeers, resumeAudio, connectVoice };
}

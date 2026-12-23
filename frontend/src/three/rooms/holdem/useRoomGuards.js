// src/three/rooms/holdem/useRoomGuards.js
import { onBeforeUnmount, ref } from 'vue';

export function useRoomGuards(getSocket) {
  const roomNotice = ref('');
  const waitingPlayers = ref([]);
  const viewerWaiting = ref(null);
  const handLocked = ref(false);

  let noticeTimer = null;
  let boundSocket = null;

  function notifyRoomLock(message) {
    if (!message) return;
    console.warn('[TABLE LOCK]', message);
    roomNotice.value = message;
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      roomNotice.value = '';
    }, 2600);
  }

  function syncQueueAndLock(state = {}) {
    handLocked.value = Boolean(state.handLocked);
    waitingPlayers.value = Array.isArray(state.waitingPlayers) ? state.waitingPlayers : [];
    viewerWaiting.value = state.viewerWaiting || null;
  }

  function onTableError(err = {}) {
    notifyRoomLock(err.message || '라운드 진행 중에는 해당 작업을 할 수 없습니다.');
  }

  function bindGuardSocket() {
    const sock = typeof getSocket === 'function' ? getSocket() : getSocket;
    if (boundSocket && boundSocket !== sock) {
      boundSocket.off('table:error', onTableError);
    }
    boundSocket = sock || null;
    if (!boundSocket) return;
    boundSocket.off('table:error', onTableError);
    boundSocket.on('table:error', onTableError);
  }

  onBeforeUnmount(() => {
    if (noticeTimer) clearTimeout(noticeTimer);
    if (boundSocket) boundSocket.off('table:error', onTableError);
  });

  return {
    roomNotice,
    waitingPlayers,
    viewerWaiting,
    handLocked,
    notifyRoomLock,
    syncQueueAndLock,
    bindGuardSocket,
  };
}
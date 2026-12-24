import { computed, onScopeDispose, ref, watch } from 'vue';

export function usePokerExit({ socket, roomId, request, onExit, onError }) {
  const queued = ref(false);
  const busy = ref(false);
  const leaving = computed(() => queued.value || busy.value);
  let disposed = false;
  let exiting = false;
  onScopeDispose(() => { disposed = true; });

  function finishExit() {
    if (disposed || exiting) return;
    exiting = true;
    busy.value = true;
    onExit();
  }

  async function toggleExit() {
    if (busy.value) return;
    if (!socket()?.connected) {
      finishExit();
      return;
    }
    busy.value = true;
    try {
      const result = await request('table:requestExit', { roomId: roomId.value, cancel: queued.value });
      if (disposed || exiting) return;
      if (result?.exited) {
        finishExit();
        return;
      }
      busy.value = false;
      if (result?.ok) queued.value = result.queued === true;
      else onError('나가기 요청을 확인하지 못했어요. 다시 시도해 주세요.');
    } catch {
      if (disposed || exiting) return;
      busy.value = false;
      onError('나가기 요청을 확인하지 못했어요. 다시 시도해 주세요.');
    }
  }

  watch(socket, (connection, _previous, onCleanup) => {
    if (!connection) return;
    function onReady(state) {
      if (state?.roomId === roomId.value) finishExit();
    }
    function onState(state) {
      if (state?.roomId !== roomId.value || !Array.isArray(state.seats)) return;
      queued.value = state.seats.some(seat => seat.socketId === connection.id && seat.exitAfterHand);
    }
    connection.on('table:exitReady', onReady);
    connection.on('table:state', onState);
    onCleanup(() => {
      connection.off('table:exitReady', onReady);
      connection.off('table:state', onState);
    });
  }, { immediate: true });

  return { busy, queued, leaving, toggleExit };
}

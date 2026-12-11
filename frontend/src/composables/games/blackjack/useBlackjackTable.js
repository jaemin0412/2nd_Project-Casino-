import { ref, onBeforeUnmount } from 'vue';
import api from '../../../api';

export function useBlackjackTable(roomId, { onBalance, onState } = {}) {
  const state = ref(null),
    error = ref(''),
    busy = ref(false),
    pending = ref(null);
  const abort = new AbortController();
  let timer,
    dead = false,
    lastBalance = null,
    leaveTask;
  const path = '/blackjack/rooms/' + roomId;
  function publish(value) {
    if (dead || (state.value && value.serverTime < state.value.serverTime)) return;
    if (pending.value && (value.acknowledgedRequests || []).includes(pending.value.body.requestId))
      pending.value = null;
    state.value = { ...value, receivedAt: performance.now() };
    onState?.(state.value);
    if (value.chipBalance !== lastBalance) {
      lastBalance = value.chipBalance;
      onBalance?.(value.chipBalance);
    }
    if (!pending.value) error.value = '';
  }
  async function poll() {
    if (dead) return;
    try {
      const r = await api.get(path + '/state', { signal: abort.signal, timeout: 8000 });
      publish(r.data.data);
    } catch (e) {
      if (!dead) error.value = e.response?.data?.message || '테이블 연결을 확인하고 있습니다.';
    } finally {
      if (!dead)
        timer = setTimeout(
          poll,
          document.hidden ? 2500 : state.value?.phase === 'DEALING' ? 240 : 650,
        );
    }
  }
  async function send(operation) {
    if (busy.value || dead) return false;
    busy.value = true;
    pending.value = operation;
    try {
      const r = await api.post(path + operation.endpoint, operation.body, {
        signal: abort.signal,
        timeout: 10000,
      });
      publish(r.data.data);
      pending.value = null;
      return true;
    } catch (e) {
      if (
        !dead &&
        operation &&
        (state.value?.acknowledgedRequests || []).includes(operation.body.requestId)
      )
        return true;
      if (!dead) {
        error.value =
          e.response?.data?.message ||
          '응답을 확인하지 못했습니다. 같은 요청으로 다시 확인할 수 있습니다.';
        if (e.response) pending.value = null;
      }
      return false;
    } finally {
      busy.value = false;
    }
  }
  const id = () =>
    crypto.randomUUID?.() ||
    Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2) +
      '-' +
      Math.random().toString(36).slice(2);
  function bet(amount) {
    if (pending.value) return send(pending.value);
    return send({
      endpoint: '/bets',
      body: { roundId: state.value?.roundId, betAmount: amount, requestId: id() },
    });
  }
  function undo() {
    if (pending.value) return send(pending.value);
    return send({ endpoint: '/undo', body: { roundId: state.value?.roundId, requestId: id() } });
  }
  function confirm() {
    if (pending.value) return send(pending.value);
    return send({ endpoint: '/confirm', body: { roundId: state.value?.roundId, requestId: id() } });
  }
  function action(action, handId = state.value?.activeHandId) {
    if (pending.value) return send(pending.value);
    return send({
      endpoint: '/actions',
      body: {
        roundId: state.value?.roundId,
        handId,
        action,
        turnVersion: state.value?.turnVersion,
        requestId: id(),
      },
    });
  }
  function leave() {
    if (leaveTask) return leaveTask;
    dead = true;
    clearTimeout(timer);
    abort.abort();
    leaveTask = (async () => {
      try {
        await api.post(path + '/leave', {}, { timeout: 5000 });
      } catch {}
    })();
    return leaveTask;
  }
  onBeforeUnmount(() => {
    leave();
  });
  return {
    state,
    error,
    busy,
    pending,
    start: poll,
    bet,
    confirm,
    undo,
    action,
    retry: () => pending.value && send(pending.value),
    leave,
  };
}

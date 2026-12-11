import { ref, onBeforeUnmount } from 'vue';
import api from '../../../api';
export function usePokerTable(roomId, { onBalance, onState } = {}) {
  const state = ref(null),
    busy = ref(false),
    pending = ref(null),
    error = ref('');
  const abort = new AbortController();
  let dead = false,
    timer,
    leaveTask;
  const path = '/poker/rooms/' + roomId;
  function publish(s) {
    if (dead || (state.value && s.serverTime < state.value.serverTime)) return;
    state.value = { ...s, receivedAt: performance.now() };
    if (
      pending.value?.body.requestId &&
      s.acknowledgedRequests?.includes(pending.value.body.requestId)
    )
      pending.value = null;
    onState?.(state.value);
    onBalance?.(s.balance);
    if (!pending.value) error.value = '';
  }
  async function poll() {
    try {
      const r = await api.get(path + '/state', { signal: abort.signal, timeout: 8000 });
      publish(r.data.data);
    } catch (e) {
      if (!dead) error.value = e.response?.data?.message || '테이블에 다시 연결하고 있습니다.';
    } finally {
      if (!dead) timer = setTimeout(poll, document.hidden ? 2000 : 650);
    }
  }
  async function send(op) {
    if (dead || busy.value) return false;
    busy.value = true;
    pending.value = op;
    try {
      const r = await api.post(path + op.endpoint, op.body, {
        signal: abort.signal,
        timeout: 10000,
      });
      publish(r.data.data);
      pending.value = null;
      return true;
    } catch (e) {
      if (!dead) {
        if (op.body.requestId && state.value?.acknowledgedRequests?.includes(op.body.requestId)) {
          pending.value = null;
          return true;
        }
        error.value =
          e.response?.data?.message || '응답을 확인하지 못했습니다. 같은 요청으로 다시 확인하세요.';
        if (e.response) pending.value = null;
      }
      return false;
    } finally {
      busy.value = false;
    }
  }
  function action(action, amount = 0) {
    if (pending.value) return send(pending.value);
    return send({
      endpoint: '/actions',
      body: {
        action,
        amount,
        roundId: state.value?.roundId,
        version: state.value?.version,
        requestId:
          crypto.randomUUID?.() ||
          Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
      },
    });
  }
  function setReady(ready) {
    if (pending.value) return send(pending.value);
    return send({ endpoint: '/ready', body: { ready } });
  }
  function leave() {
    if (leaveTask) return leaveTask;
    dead = true;
    clearTimeout(timer);
    abort.abort();
    leaveTask = api.post(path + '/leave', {}, { timeout: 5000 }).catch(() => {});
    return leaveTask;
  }
  onBeforeUnmount(leave);
  return {
    state,
    busy,
    pending,
    error,
    start: poll,
    action,
    setReady,
    leave,
    retry: () => pending.value && send(pending.value),
  };
}

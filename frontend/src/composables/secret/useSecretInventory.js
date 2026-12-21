import { ref, onBeforeUnmount } from 'vue';
import api from '../../api';

export function useSecretInventory() {
  const state = ref(null), busy = ref(false), error = ref('');
  let epoch = 0, timer = null;
  async function request(path) {
    if (busy.value) return false;
    const id = epoch;
    busy.value = true;
    error.value = '';
    try {
      const { data } = await api.post('/secret-keys/' + path);
      if (id !== epoch) return false;
      if (!data?.success) throw new Error(data?.message || '열쇠 정보를 확인할 수 없습니다.');
      state.value = data.data;
      return true;
    } catch (err) {
      if (id === epoch) error.value = err.response?.data?.message || err.message || '열쇠 서버에 연결할 수 없습니다.';
      return false;
    } finally {
      if (id === epoch) busy.value = false;
    }
  }
  function reset() {
    epoch++;
    clearInterval(timer);
    timer = null;
    state.value = null;
    busy.value = false;
    error.value = '';
  }
  function start() {
    reset();
    void request('progress');
    timer = setInterval(() => void request('progress'), 20000);
  }
  async function authorize(keyCode) {
    try {
      const { data } = await api.get('/secret-keys/access/' + encodeURIComponent(keyCode));
      return data?.success === true && data.data === true;
    } catch { return false; }
  }
  onBeforeUnmount(reset);
  return { state, busy, error, start, reset, authorize, refresh: () => request('progress'), craft: () => request('craft') };
}

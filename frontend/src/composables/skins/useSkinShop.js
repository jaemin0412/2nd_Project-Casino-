import { computed, ref } from 'vue';
import api from '../../api';

export function useSkinShop(onBalance) {
  const items = ref([]);
  const balance = ref(null);
  const busy = ref(false);
  const error = ref('');
  let epoch = 0;

  const equippedCode = computed(() => items.value.find(item => item.equipped)?.itemCode || null);

  function apply(data) {
    items.value = Array.isArray(data?.items) ? data.items : [];
    balance.value = data?.chipBalance ?? null;
    if (balance.value !== null) onBalance?.(Number(balance.value));
  }

  async function request(path = '', itemCode, mutate = false) {
    if (busy.value) return false;
    const current = epoch;
    busy.value = true;
    error.value = '';
    try {
      const response = mutate
        ? await api.post('/skins' + path, itemCode ? { itemCode } : {})
        : await api.get('/skins');
      if (current !== epoch) return false;
      if (!response.data?.success) throw new Error(response.data?.message || '스킨 정보를 확인할 수 없습니다.');
      apply(response.data.data);
      return true;
    } catch (err) {
      if (current === epoch) error.value = err.response?.data?.message || err.message || '스킨 서버에 연결할 수 없습니다.';
      return false;
    } finally {
      if (current === epoch) busy.value = false;
    }
  }

  function reset() {
    epoch++;
    items.value = [];
    balance.value = null;
    error.value = '';
    busy.value = false;
  }

  return {
    items, balance, busy, error, equippedCode, reset,
    refresh: () => request(),
    purchase: code => request('/purchase', code, true),
    claimSecret: code => request('/secret-claim', code, true),
    equip: code => request('/equip', code, true),
    unequip: () => request('/unequip', null, true),
  };
}
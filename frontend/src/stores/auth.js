import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../api';

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null);
  const initialized = ref(false);
  const equippedItems = ref({}); // { HAND_SKIN: item, WATCH: item, RING: item, CHIP_SKIN: item }

  const isLoggedIn = computed(() => !!user.value);

  async function fetchEquippedItems() {
    if (!user.value?.userId) {
      equippedItems.value = {};
      return;
    }
    try {
      const res = await api.get(`/items/inventory/${user.value.userId}`);
      const list = res.data.data || [];
      const map = {};
      list.forEach((item) => {
        if (item.isEquipped) {
          map[item.slotType] = item;
        }
      });
      equippedItems.value = map;
    } catch {
      equippedItems.value = {};
    }
  }

  async function fetchMe() {
    try {
      const res = await api.get('/auth/me');
      user.value = res.data.data;
      await fetchEquippedItems();
    } catch {
      user.value = null;
      equippedItems.value = {};
    } finally {
      initialized.value = true;
    }
  }

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    user.value = res.data.data;
    await fetchEquippedItems();
    return res.data;
  }

  async function register(email, password, nickname) {
    const res = await api.post('/auth/register', { email, password, nickname });
    user.value = res.data.data;
    await fetchEquippedItems();
    return res.data;
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      user.value = null;
      equippedItems.value = {};
    }
  }

  async function chargeChips(amount, memo = '웹 환전소 충전') {
    const res = await api.post('/chips/charge', { amount, memo });
    await fetchMe();
    return res.data;
  }

  async function withdrawChips(amount, memo = '웹 환전소 환전') {
    const res = await api.post('/chips/withdraw', { amount, memo });
    await fetchMe();
    return res.data;
  }

  async function claimDailyBonus() {
    const res = await api.post('/chips/daily-bonus', {});
    await fetchMe();
    return res.data;
  }

  return {
    user,
    initialized,
    equippedItems,
    isLoggedIn,
    fetchMe,
    fetchEquippedItems,
    login,
    register,
    logout,
    chargeChips,
    withdrawChips,
    claimDailyBonus,
  };
});
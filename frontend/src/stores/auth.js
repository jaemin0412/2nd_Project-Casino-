import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '../api';

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null);
  const initialized = ref(false);

  const isLoggedIn = computed(() => !!user.value);

  async function fetchMe() {
    try {
      const res = await api.get('/auth/me');
      user.value = res.data.data;
    } catch {
      user.value = null;
    } finally {
      initialized.value = true;
    }
  }

  async function login(identifier, password) {
    const account = identifier.trim();
    const credentials = account.includes('@') ? { email: account } : { loginName: account };
    const res = await api.post('/auth/login', { ...credentials, password });
    user.value = res.data.data;
    return res.data;
  }

  async function register(email, password, nickname, birthDate, loginName) {
    const res = await api.post('/auth/register', {
      email,
      password,
      nickname,
      birthDate,
      loginName,
    });
    user.value = res.data.data;
    return res.data;
  }

  async function verifyAdult(email, password, birthDate) {
    const res = await api.post('/auth/verify-adult', {
      email,
      password,
      birthDate,
    });
    user.value = res.data.data;
    return res.data;
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      user.value = null;
    }
  }

  async function fetchChipPolicy() {
    const res = await api.get('/chips/policy');
    return res.data?.data ?? null;
  }

  async function claimBankruptcyRelief(memo = '파산 구제 칩 지급') {
    const res = await api.post('/chips/charge', { memo });
    await fetchMe();
    return res.data;
  }

  async function withdrawChips(amount, memo = '환전소 칩 환전') {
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
    isLoggedIn,
    fetchMe,
    login,
    register,
    verifyAdult,
    logout,
    fetchChipPolicy,
    claimBankruptcyRelief,
    withdrawChips,
    claimDailyBonus,
  };
});
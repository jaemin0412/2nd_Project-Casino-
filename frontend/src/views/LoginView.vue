<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();

const mode = ref('login'); // 'login' | 'register'
const email = ref('');
const password = ref('');
const nickname = ref('');
const errorMsg = ref('');
const loading = ref(false);

async function handleSubmit() {
  errorMsg.value = '';
  loading.value = true;
  try {
    if (mode.value === 'login') {
      await auth.login(email.value, password.value);
    } else {
      await auth.register(email.value, password.value, nickname.value);
    }
    router.push('/lobby');
  } catch (err) {
    errorMsg.value = err.response?.data?.message || '요청 처리 중 오류가 발생했습니다.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="brand">
        <span class="brand-sub">ROYAL 3D LOUNGE</span>
        <h1>AUREUM CASINO</h1>
      </div>

      <div class="tabs">
        <button :class="{ active: mode === 'login' }" @click="mode = 'login'; errorMsg = ''">
          로그인
        </button>
        <button :class="{ active: mode === 'register' }" @click="mode = 'register'; errorMsg = ''">
          회원가입
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="auth-form">
        <label>
          <span>이메일</span>
          <input v-model="email" type="email" placeholder="user@example.com" required />
        </label>

        <label>
          <span>비밀번호</span>
          <input v-model="password" type="password" placeholder="6자 이상 입력" required />
        </label>

        <label v-if="mode === 'register'">
          <span>닉네임</span>
          <input v-model="nickname" type="text" placeholder="카지노 닉네임" required />
        </label>

        <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

        <button type="submit" class="btn-gold" :disabled="loading">
          {{ loading ? '처리 중...' : mode === 'login' ? '카지노 입장' : '가입 후 입장' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at top, #17332a 0%, #090c10 70%);
}
.auth-card {
  width: 380px;
  padding: 36px 32px;
  border-radius: 16px;
  background: rgba(15, 20, 26, 0.92);
  border: 1px solid rgba(212, 175, 55, 0.35);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
}
.brand {
  text-align: center;
  margin-bottom: 24px;
}
.brand-sub {
  font-size: 11px;
  letter-spacing: 3px;
  color: #d4af37;
}
.brand h1 {
  margin: 6px 0 0;
  font-size: 26px;
  letter-spacing: 2px;
  color: #f8f1d7;
}
.tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 20px;
}
.tabs button {
  padding: 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: transparent;
  color: #9aa5b1;
  cursor: pointer;
}
.tabs button.active {
  background: rgba(212, 175, 55, 0.18);
  border-color: #d4af37;
  color: #f8e49c;
  font-weight: 600;
}
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.auth-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #cbd5e1;
}
.auth-form input {
  padding: 11px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: #0d1218;
  color: #fff;
  font-size: 14px;
}
.auth-form input:focus {
  outline: none;
  border-color: #d4af37;
}
.error-msg {
  margin: 0;
  font-size: 13px;
  color: #f87171;
  text-align: center;
}
.btn-gold {
  margin-top: 6px;
  padding: 12px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #d4af37, #f5d77f);
  color: #111;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
}
.btn-gold:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
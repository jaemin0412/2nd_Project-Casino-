<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();

const mode = ref('login'); // 'login' | 'register'
const email = ref('');
const password = ref('');
const showPassword = ref(false);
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
  <section class="login-screen">
    <form class="login-panel" @submit.prevent="handleSubmit">
      <h1 class="login-title">{{ mode === 'login' ? 'LOGIN' : 'SIGN UP' }}</h1>

      <label class="login-field">
        <span aria-hidden="true">✉</span>
        <input
          v-model="email"
          type="email"
          aria-label="이메일"
          placeholder="Email"
          autocomplete="username"
          required
        />
      </label>

      <div class="login-field">
        <span aria-hidden="true">🔒</span>
        <input
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          aria-label="비밀번호"
          placeholder="Password"
          :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
          required
        />
        <button
          type="button"
          class="password-toggle"
          @click="showPassword = !showPassword"
        >
          {{ showPassword ? '숨기기' : '보기' }}
        </button>
      </div>

      <label v-if="mode === 'register'" class="login-field">
        <input
          v-model="nickname"
          type="text"
          aria-label="닉네임"
          placeholder="닉네임"
          autocomplete="nickname"
          required
        />
      </label>

      <button type="submit" class="sign-in" :disabled="loading">
        {{ loading ? '처리 중…' : mode === 'login' ? 'Sign in' : '가입 후 입장' }}
      </button>
      <p v-if="errorMsg" class="login-error" role="alert">{{ errorMsg }}</p>

      <div v-if="mode === 'login'" class="social-login">
        <button type="button" disabled>Google</button>
        <button type="button" disabled>Kakao</button>
        <button type="button" disabled>Naver</button>
      </div>

      <p class="verification">성인 인증 준비 중</p>
      <button
        type="button"
        class="mode-toggle"
        :disabled="loading"
        @click="mode = mode === 'login' ? 'register' : 'login'; errorMsg = ''; showPassword = false"
      >
        {{ mode === 'login' ? '회원가입' : '로그인으로 돌아가기' }}
      </button>
    </form>
  </section>
</template>

<style scoped>
.login-screen {
  box-sizing: border-box;
  min-height: 100vh;
  display: grid;
  align-items: center;
  justify-items: end;
  padding: 32px clamp(24px, 9vw, 140px);
  color: #f5ead4;
  background: #17110c url('/login-lounge.png') center / cover no-repeat;
}
.login-panel {
  box-sizing: border-box;
  display: grid;
  gap: 14px;
  width: min(100%, 430px);
  padding: clamp(20px, 4vw, 36px);
  background: rgba(20, 15, 11, 0.78);
  border: 1px solid #6e5535;
  border-radius: 16px;
  color: #f5ead4;
}

.login-title {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0 0 8px;
  color: #e8c889;
  font: 600 36px Georgia, serif;
  letter-spacing: 0.08em;
}

.login-title::before,
.login-title::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #987644;
}

.login-field {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px;
  background: #17120e;
  border: 1px solid #806644;
  border-radius: 8px;
}

.login-field:focus-within {
  border-color: #f3cf8b;
}

.login-field input {
  flex: 1;
  min-width: 0;
  padding: 14px 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}

.login-field input:focus {
  outline: none;
}

.password-toggle {
  padding: 4px;
  border: 0;
  background: transparent;
  color: #e8c889;
  cursor: pointer;
}

.sign-in {
  padding: 13px;
  border: 1px solid #bd914f;
  border-radius: 8px;
  background: linear-gradient(145deg, #f3cf8b, #a16b32);
  color: #24170c;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.social-login {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.social-login button {
  padding: 10px 4px;
  border: 1px solid #6e5535;
  border-radius: 6px;
  background: #17120e;
  color: #b8a68b;
}

.verification {
  margin: 8px 0 0;
  padding-top: 14px;
  border-top: 1px solid #6e5535;
  color: #d0c0a6;
  text-align: center;
}

.login-error {
  margin: 0;
  color: #ffb1a4;
}

.mode-toggle {
  justify-self: center;
  padding: 4px;
  border: 0;
  background: transparent;
  color: #e8c889;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.sign-in:disabled,
.mode-toggle:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>

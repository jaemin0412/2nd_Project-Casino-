<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();

const mode = ref('login'); // 'login' | 'register' | 'verify'
const email = ref('');
const password = ref('');
const showPassword = ref(false);
const nickname = ref('');
const birthDate = ref('');
const errorMsg = ref('');
const statusMsg = ref('');
const loading = ref(false);

function switchMode(nextMode) {
  mode.value = nextMode;
  errorMsg.value = '';
  statusMsg.value = '';
  showPassword.value = false;
}

async function handleSubmit() {
  errorMsg.value = '';
  statusMsg.value = '';
  loading.value = true;
  try {
    if (mode.value === 'login') {
      await auth.login(email.value, password.value);
      router.push('/lobby');
    } else if (mode.value === 'register') {
      await auth.register(email.value, password.value, nickname.value, birthDate.value);
      router.push('/lobby');
    } else if (mode.value === 'verify') {
      await auth.verifyAdult(email.value, password.value, birthDate.value);
      statusMsg.value = '성인인증이 완료되었습니다. 로비로 이동합니다.';
      router.push('/lobby');
    }
  } catch (err) {
    errorMsg.value =
      err.response?.data?.message ||
      err.message ||
      '요청 처리 중 오류가 발생했습니다.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <section class="login-screen">
  <div class="login-breathing" aria-hidden="true">
  <div class="login-breathing-crop">
    <img src="/login-character.png" alt="" />
  </div>
</div>
    <form class="login-panel" @submit.prevent="handleSubmit">
      <div class="club-tag">
        CAS<span class="cash-h">H<span class="cash-mark" aria-hidden="true">💵</span></span>-NO
      </div>

      <h1 class="login-title">
        {{ mode === 'login' ? 'LOGIN' : mode === 'register' ? 'SIGN UP' : 'ADULT VERIFY' }}
      </h1>

      <label class="login-field">
        <span class="field-icon" aria-hidden="true">✉</span>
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
        <span class="field-icon" aria-hidden="true">🔒</span>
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
        <span class="field-icon" aria-hidden="true">♣</span>
        <input
          v-model="nickname"
          type="text"
          aria-label="닉네임"
          placeholder="닉네임"
          autocomplete="nickname"
          required
        />
      </label>

      <label v-if="mode === 'register' || mode === 'verify'" class="login-field">
        <span class="field-icon" aria-hidden="true">🎂</span>
        <input
          v-model="birthDate"
          type="date"
          aria-label="생년월일"
          placeholder="YYYY-MM-DD"
          required
        />
      </label>

      <button type="submit" class="sign-in" :disabled="loading">
        {{
          loading
            ? '처리 중…'
            : mode === 'login'
              ? 'ENTER CASINO'
              : mode === 'register'
                ? '가입 후 입장'
                : '성인 인증 완료'
        }}
      </button>

      <p v-if="statusMsg" class="login-status">{{ statusMsg }}</p>
      <p v-if="errorMsg" class="login-error" role="alert">{{ errorMsg }}</p>

      <button
        v-if="mode !== 'verify'"
        type="button"
        class="verification-btn"
        :disabled="loading"
        @click="switchMode('verify')"
      >
        기존 회원 성인 인증하기 (만 19세 이상)
      </button>

      <button
        type="button"
        class="mode-toggle"
        :disabled="loading"
        @click="switchMode(mode === 'login' ? 'register' : 'login')"
      >
        {{ mode === 'login' ? '회원가입' : '로그인으로 돌아가기' }}
      </button>
    </form>
  </section>
</template>

<style scoped>

.brand-logo {
  display: inline-flex;
  align-items: center;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #f3cf8b;
}

.cash-h {
  position: relative;
  display: inline-block;
}

.cash-mark {
  position: absolute;
  top: -0.72em;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.44em;
  line-height: 1;
  -webkit-text-fill-color: initial;
  filter: none;
}

.cash-badge {
  position: absolute;
  top: -0.55em;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.45em;
  line-height: 1;
  pointer-events: none;
}
.login-screen {
  box-sizing: border-box;
  min-height: 100vh;
  display: grid;
  align-items: center;
  justify-items: end;
  padding: 32px clamp(24px, 9vw, 140px);
  color: #f5ead4;
  background:
    radial-gradient(circle at 78% 45%, rgba(212, 175, 55, 0.12), transparent 45%),
    #17110c url('/login-room.png') center / cover no-repeat;
}

.login-panel {
  position: relative;
  box-sizing: border-box;
  display: grid;
  gap: 14px;
  width: min(100%, 430px);
  padding: clamp(22px, 4vw, 36px);
  background: linear-gradient(165deg, rgba(26, 19, 14, 0.88), rgba(14, 11, 9, 0.92));
  border: 1px solid rgba(212, 175, 55, 0.55);
  border-radius: 16px;
  box-shadow:
    inset 0 0 0 1px rgba(243, 207, 139, 0.14),
    0 24px 60px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(8px);
  color: #f5ead4;
}

.club-tag {
  justify-self: center;
  margin-top: 8px;
  margin-bottom: 4px;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 32px;
  font-weight: 800;
  letter-spacing: 0.14em;
  line-height: 1.15;
  background: linear-gradient(180deg, #fff3c4 0%, #f3cf8b 48%, #b88435 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 2px 10px rgba(212, 175, 55, 0.35));
}

.login-title {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 0 0 6px;
  color: #f3cf8b;
  font: 600 34px Georgia, serif;
  letter-spacing: 0.1em;
  text-shadow: 0 2px 12px rgba(212, 175, 55, 0.25);
}

.login-title::before,
.login-title::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, #a88246, transparent);
}

.login-field {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px;
  background: #150f0b;
  border: 1px solid #6e5535;
  border-radius: 10px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.login-field:focus-within {
  border-color: #f3cf8b;
  box-shadow: 0 0 0 2px rgba(243, 207, 139, 0.16);
}

.field-icon {
  color: #d4af37;
  font-size: 15px;
}

.login-field input {
  flex: 1;
  min-width: 0;
  padding: 14px 0;
  border: 0;
  background: transparent;
  color: #f5ead4;
  font: inherit;
}

.login-field input::placeholder {
  color: rgba(245, 234, 212, 0.45);
}

.login-field input:focus {
  outline: none;
}

/* 브라우저 자동완성 흰색 배경 방지 */
.login-field input:-webkit-autofill,
.login-field input:-webkit-autofill:hover,
.login-field input:-webkit-autofill:focus,
.login-field input:-webkit-autofill:active {
  -webkit-box-shadow: 0 0 0 1000px #150f0b inset !important;
  -webkit-text-fill-color: #f5ead4 !important;
  caret-color: #f5ead4;
  transition: background-color 9999s ease-out 0s;
}

.password-toggle {
  padding: 4px 6px;
  border: 0;
  background: transparent;
  color: #e8c889;
  font-size: 13px;
  cursor: pointer;
}

.password-toggle:hover {
  color: #fff0c2;
}

.sign-in {
  margin-top: 4px;
  padding: 14px;
  border: 1px solid #e5bd73;
  border-radius: 10px;
  background: linear-gradient(145deg, #f7dc9c 0%, #c89347 52%, #8f5d24 100%);
  color: #1c1108;
  font: inherit;
  font-weight: 800;
  letter-spacing: 0.08em;
  box-shadow: 0 8px 20px rgba(161, 107, 50, 0.35);
  cursor: pointer;
  transition: transform 0.15s ease, filter 0.15s ease;
}

.sign-in:hover:not(:disabled) {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.sign-in:active:not(:disabled) {
  transform: translateY(0);
}

.verification-btn {
  margin-top: 6px;
  padding-top: 14px;
  border: 0;
  border-top: 1px solid rgba(152, 118, 68, 0.45);
  background: transparent;
  color: #e8c889;
  font: inherit;
  font-size: 14px;
  text-align: center;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.login-status {
  margin: 0;
  color: #a7f3d0;
  font-size: 14px;
}

.login-error {
  margin: 0;
  color: #ffb1a4;
  font-size: 14px;
}

.mode-toggle {
  justify-self: center;
  padding: 4px;
  border: 0;
  background: transparent;
  color: #e8c889;
  font: inherit;
  font-size: 14px;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.verification-btn:hover:not(:disabled),
.mode-toggle:hover:not(:disabled) {
  color: #fff0c2;
}

.sign-in:disabled,
.verification-btn:disabled,
.mode-toggle:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.login-screen {
  position: relative;
}

.login-panel {
  z-index: 1;
}

.login-breathing {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  container-type: size;
}

.login-breathing-crop {
  position: absolute;
  top: 50%;
  left: 50%;
  width: max(100cqw, calc(100cqh * 1.77683));
  aspect-ratio: 1672 / 941;
  transform: translate(-50%, -50%);
  clip-path: polygon(
  0 0, 100% 0, 100% 100%, 21% 100%,
  20% 94%, 18% 89%, 15% 84%, 11% 80%, 0 75%
);
}

.login-breathing-crop img {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: 28% 78%;
  animation: login-breath 5.8s ease-in-out infinite;
}

@keyframes login-breath {
  0%, 85%, 100% {
    transform: translateY(0) scaleY(1);
  }

  36% {
    transform: translateY(-2px) scaleY(1.008);
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-breathing-crop img {
    animation: none;
  }
}
</style>
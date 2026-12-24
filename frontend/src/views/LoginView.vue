<script setup> 
import { requestEntryFullscreen } from '../settings/displayPreview.js';
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../api';
import { useAuthStore } from '../stores/auth';
import AccountRecoveryView from './AccountRecoveryView.vue';
import { useLoginPanelMotion } from './login/useLoginPanelMotion.js';

const { panelElement, panelContent, beforeRowLeave, restoreRow } = useLoginPanelMotion();

const router = useRouter();
const auth = useAuthStore();


const mode = ref('login'); // 'login' | 'register' | 'verify'
const recoveryPurpose = ref('');
const EMAIL_STORAGE_KEY = 'cashno.savedEmail';

function readSavedEmail() {
  try {
    return localStorage.getItem(EMAIL_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveEmail(value) {
  try {
    if (value) localStorage.setItem(EMAIL_STORAGE_KEY, value);
    else localStorage.removeItem(EMAIL_STORAGE_KEY);
  } catch {
    // 브라우저 저장이 제한돼도 로그인은 계속 진행해요.
  }
}

const savedLoginIdentifier = readSavedEmail();
const loginIdentifier = ref(savedLoginIdentifier);
const email = ref(savedLoginIdentifier.includes('@') ? savedLoginIdentifier : '');
const rememberEmail = ref(Boolean(savedLoginIdentifier));

const pendingLabels = {
  login: '입장 확인 중…',
  register: '가입 처리 중…',
  verify: '인증 확인 중…',
};
const password = ref('');
const showPassword = ref(false);
const nickname = ref('');
const loginName = ref('');
const loginNamePattern = /^[A-Za-z0-9_]{4,20}$/;
const loginNameFormatMessage = '아이디는 영문, 숫자, 밑줄로 4~20자 입력해 주세요.';
const birthDate = ref('');
const errorMsg = ref('');
const statusMsg = ref('');
const loading = ref(false);

const titleLabel = computed(() => mode.value === 'login' ? 'LOGIN' : mode.value === 'register' ? 'SIGN UP' : 'ADULT VERIFY');
const submitLabel = computed(() => loading.value
  ? pendingLabels[mode.value]
  : mode.value === 'login'
    ? 'ENTER CASINO'
    : mode.value === 'register'
      ? '가입 후 입장'
      : '성인 인증 완료');

const checkedSignupFields = ref(false);
const passwordMinLength = ref(6);

function getPasswordError() {
  if (!password.value.trim()) return '비밀번호를 입력해 주세요.';
  if (password.value.length < passwordMinLength.value) {
    return `비밀번호는 ${passwordMinLength.value}자 이상 입력해 주세요.`;
  }
  return '';
}

const signupPasswordError = computed(() =>
  mode.value === 'register' && checkedSignupFields.value ? getPasswordError() : '',
);

function createSignupFieldCheck() {
  const notice = ref(null);
  let activeRequest;

  function reset() {
    activeRequest?.abort();
    activeRequest = undefined;
    notice.value = null;
  }

  async function run(check, pendingMessage, errorMessage) {
    const request = new AbortController();
    activeRequest = request;
    notice.value = { state: 'checking', text: pendingMessage };

    try {
      const result = await check({ signal: request.signal, timeout: 5000 });
      if (activeRequest === request) notice.value = result;
    } catch {
      if (activeRequest === request) notice.value = { state: 'error', text: errorMessage };
    } finally {
      if (activeRequest === request) activeRequest = undefined;
    }
  }

  return { notice, reset, run };
}

const loginNameCheck = createSignupFieldCheck();
const loginNameNotice = loginNameCheck.notice;

function validateSignupLoginName() {
  if (loginNamePattern.test(loginName.value.trim())) return true;
  loginNameCheck.reset();
  loginNameNotice.value = {
    state: 'invalid',
    text: loginName.value.trim() ? loginNameFormatMessage : '아이디를 입력해 주세요.',
  };
  return false;
}

function checkSignupLoginName() {
  loginNameCheck.reset();
  if (mode.value !== 'register' || loading.value || !validateSignupLoginName()) return;

  const candidate = loginName.value.trim();
  return loginNameCheck.run(async (options) => {
    const { data } = await api.get('/auth/login-name-availability', {
      ...options,
      params: { loginName: candidate },
    });
    if (data?.success !== true || typeof data.data !== 'boolean') {
      throw new Error('Invalid login name availability response');
    }
    return data.data
      ? { state: 'available', text: '사용 가능한 아이디예요.' }
      : { state: 'taken', text: '이미 사용 중인 아이디예요.' };
  }, '아이디 확인 중…', '아이디를 확인하지 못했어요. 다시 확인하거나 가입할 때 확인해 주세요.');
}

const emailCheck = createSignupFieldCheck();
const passwordCheck = createSignupFieldCheck();
const emailNotice = emailCheck.notice;
const passwordNotice = passwordCheck.notice;

function checkSignupEmail(event) {
  emailCheck.reset();
  if (mode.value !== 'register' || loading.value) return;

  const candidate = email.value.trim();
  if (!candidate) return;
  if (!event.target.validity.valid) {
    emailNotice.value = { state: 'invalid', text: '이메일 형식을 확인해 주세요.' };
    return;
  }

  return emailCheck.run(async (options) => {
    const { data } = await api.post('/auth/email-availability', { email: candidate }, options);
    if (data?.success !== true || typeof data.data !== 'boolean') {
      throw new Error('Invalid email availability response');
    }
    return data.data
      ? { state: 'available', text: '사용 가능한 이메일이에요.' }
      : { state: 'taken', text: '이미 사용 중인 이메일이에요.' };
  }, '이메일 확인 중…', '이메일을 확인하지 못했어요. 다시 확인하거나 가입할 때 확인해 주세요.');
}

function checkSignupPassword() {
  passwordCheck.reset();
  if (mode.value !== 'register' || loading.value || !password.value) return;

  return passwordCheck.run(async (options) => {
    const { data } = await api.get('/auth/signup-password-policy', options);
    if (options.signal.aborted) return null;
    if (data?.success !== true || !Number.isInteger(data.data) || data.data < 1) {
      throw new Error('Invalid signup password policy');
    }
    passwordMinLength.value = data.data;
    const error = getPasswordError();
    return error
      ? { state: 'invalid', text: error }
      : { state: 'available', text: '비밀번호 조건을 충족했어요.' };
  }, '비밀번호 조건 확인 중…', '비밀번호 조건을 불러오지 못했어요. 다시 확인해 주세요.');
}

const signupBirthDateError = computed(() => {
  if (mode.value !== 'register' || !checkedSignupFields.value) return '';
  return birthDate.value ? '' : '생년월일을 입력해 주세요.';
});

const nicknameStatus = ref('');
let nicknameRequest;

function resetNicknameCheck() {
  nicknameRequest?.abort();
  nicknameRequest = null;
  nicknameStatus.value = '';
}

async function checkNickname() {
  resetNicknameCheck();
  const candidate = nickname.value.trim();
  if (mode.value !== 'register' || loading.value || !candidate) return;
  if (candidate.length > 30) {
    nicknameStatus.value = 'invalid';
    return;
  }

  const request = new AbortController();
  nicknameRequest = request;
  nicknameStatus.value = 'checking';
  try {
    const { data } = await api.get('/auth/nickname-availability', {
      params: { nickname: candidate },
      signal: request.signal,
      timeout: 5000,
    });
    if (nicknameRequest !== request) return;
    if (data?.success !== true || typeof data.data !== 'boolean') {
      nicknameStatus.value = 'error';
      return;
    }
    nicknameStatus.value = data.data ? 'available' : 'taken';
  } catch {
    if (nicknameRequest === request) nicknameStatus.value = 'error';
  } finally {
    if (nicknameRequest === request) nicknameRequest = null;
  }
}

const nicknameMessages = {
  checking: '닉네임 확인 중…',
  available: '사용 가능한 닉네임이에요.',
  taken: '이미 사용 중인 닉네임이에요.',
  invalid: '닉네임은 30자 이내로 입력해 주세요.',
  error: '닉네임을 확인하지 못했어요. 다시 입력하거나 가입할 때 확인해 주세요.',
};

function resetSignupChecks() {
  resetNicknameCheck();
  loginNameCheck.reset();
  emailCheck.reset();
  passwordCheck.reset();
}

onBeforeUnmount(resetSignupChecks);

function switchMode(nextMode) {
  resetSignupChecks();
  checkedSignupFields.value = false;
  mode.value = nextMode;
  errorMsg.value = '';
  statusMsg.value = '';
  showPassword.value = false;
}

async function handleSubmit() {
  if (loading.value) return;
  errorMsg.value = '';
  statusMsg.value = '';
  if (mode.value === 'register') {
    checkedSignupFields.value = true;
    if (!validateSignupLoginName() || signupPasswordError.value || signupBirthDateError.value ||
        loginNameNotice.value?.state === 'taken' || emailNotice.value?.state === 'taken' ||
        nicknameStatus.value === 'taken' || nicknameStatus.value === 'invalid') return;
  }
  loading.value = true;
  const fullscreenRequest = requestEntryFullscreen();
  try {
    if (mode.value === 'login') {
      const submittedIdentifier = loginIdentifier.value.trim();
      await auth.login(submittedIdentifier, password.value);
      if (rememberEmail.value) saveEmail(submittedIdentifier);
      router.push('/lobby');
    } else if (mode.value === 'register') {
      await auth.register(email.value, password.value, nickname.value, birthDate.value, loginName.value.trim());
      router.push('/lobby');
    } else if (mode.value === 'verify') {
      await auth.verifyAdult(email.value, password.value, birthDate.value);
      statusMsg.value = '성인인증이 완료되었습니다. 로비로 이동합니다.';
      router.push('/lobby');
    }
  } catch (err) {
    if (await fullscreenRequest) {
      await document.exitFullscreen?.().catch(() => {});
    }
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
    <AccountRecoveryView
      v-if="recoveryPurpose"
      :key="recoveryPurpose"
      :purpose="recoveryPurpose"
      @close="recoveryPurpose = ''"
    />
    <form v-else ref="panelElement" class="login-panel" @submit.prevent="handleSubmit">
      <div ref="panelContent" class="login-panel-content">
        <TransitionGroup tag="div" name="auth-row" class="login-panel-grid"
          @before-leave="beforeRowLeave" @leave-cancelled="restoreRow">
          <div key="brand" class="club-tag">
            CAS<span class="cash-h">H<span class="cash-mark" aria-hidden="true">💵</span></span>-NO
          </div>

          <h1 key="title" class="login-title" :aria-label="titleLabel">
            <span class="login-title-stage">
              <Transition name="auth-copy">
                <span :key="mode" aria-hidden="true">{{ titleLabel }}</span>
              </Transition>
            </span>
          </h1>

          <nav v-if="mode !== 'verify'" key="tabs" class="auth-tabs" :class="{ 'register-active': mode === 'register' }" aria-label="계정 메뉴">
            <button type="button" :class="{ active: mode === 'login' }"
              :aria-pressed="mode === 'login'" :disabled="loading" @click="switchMode('login')">
              로그인
            </button>
            <button type="button" :class="{ active: mode === 'register' }"
              :aria-pressed="mode === 'register'" :disabled="loading" @click="switchMode('register')">
              회원가입
            </button>
          </nav>
          <label v-if="mode === 'register'" key="signup-name" class="login-field auth-identity-row">
            <span class="field-icon" aria-hidden="true">👤</span>
            <input
              v-model="loginName"
              type="text"
              aria-label="아이디"
              placeholder="아이디 (영문·숫자·밑줄 4~20자)"
              autocomplete="username"
              autocapitalize="none"
              :aria-describedby="loginNameNotice ? 'signup-login-name-status' : undefined"
              :aria-invalid="['taken', 'invalid'].includes(loginNameNotice?.state) ? 'true' : undefined"
              @input="loginNameCheck.reset"
              @blur="checkSignupLoginName"
            />
          </label>
          <p v-if="mode === 'register' && loginNameNotice" key="signup-name-notice" id="signup-login-name-status"
            class="nickname-status" role="status" :data-state="loginNameNotice.state">
            {{ loginNameNotice.text }}
          </p>

          <label v-if="mode === 'login'" key="identifier" class="login-field auth-login-option">
            <span class="field-icon" aria-hidden="true">👤</span>
            <input
              v-model="loginIdentifier"
              type="text"
              aria-label="아이디"
              placeholder="아이디"
              autocomplete="username"
              autocapitalize="none"
              spellcheck="false"
              required
            />
          </label>

          <label v-else key="email" class="login-field auth-email-row">
            <span class="field-icon" aria-hidden="true">✉</span>
            <input
              v-model="email"
              @input="emailCheck.reset"
              @blur="checkSignupEmail"
              :aria-describedby="emailNotice ? 'signup-email-status' : undefined"
              :aria-invalid="['taken', 'invalid'].includes(emailNotice?.state) ? 'true' : undefined"
              type="email"
              aria-label="이메일"
              placeholder="Email"
              :autocomplete="mode === 'register' ? 'email' : 'username'"
              required
            />
          </label>

          <p v-if="mode === 'register' && emailNotice" key="email-notice" id="signup-email-status"
            class="nickname-status" role="status" :data-state="emailNotice.state">
            {{ emailNotice.text }}
          </p>

          <div key="password" class="login-field">
            <span class="field-icon" aria-hidden="true">🔒</span>
            <input
              v-model="password"
              @input="passwordCheck.reset"
              @blur="checkSignupPassword"
              :type="showPassword ? 'text' : 'password'"
              aria-label="비밀번호"
              placeholder="Password"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              :required="mode !== 'register'"
              :aria-invalid="signupPasswordError || passwordNotice?.state === 'invalid' ? 'true' : undefined"
              :aria-describedby="signupPasswordError || passwordNotice ? 'signup-password-status' : undefined"
            />
            <button
              type="button"
              class="password-toggle"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? '숨기기' : '보기' }}
            </button>
          </div>

          <p v-if="mode === 'register' && (signupPasswordError || passwordNotice)" key="password-notice"
            id="signup-password-status" class="nickname-status" role="status"
            :data-state="signupPasswordError ? 'invalid' : passwordNotice.state">
            {{ signupPasswordError || passwordNotice.text }}
          </p>

          <label v-if="mode === 'register'" key="nickname" class="login-field auth-nickname-row">
            <span class="field-icon" aria-hidden="true">♣</span>
            <input
            @input="resetNicknameCheck"
              @blur="checkNickname"
              maxlength="30"
              :aria-describedby="nicknameStatus ? 'signup-nickname-status' : undefined"
              :aria-invalid="nicknameStatus === 'taken' || nicknameStatus === 'invalid' ? 'true' : undefined"
              v-model="nickname"
              type="text"
              aria-label="닉네임"
              placeholder="닉네임"
              autocomplete="nickname"
              required
            />
          </label>
          <p v-if="mode === 'register' && nicknameStatus" key="nickname-notice" id="signup-nickname-status"
            class="nickname-status" role="status" :data-state="nicknameStatus">
            {{ nicknameMessages[nicknameStatus] }}
          </p>
          <label v-if="mode === 'register' || mode === 'verify'" key="birthday" class="login-field auth-birth-row">
            <span class="field-icon" aria-hidden="true">🎂</span>
            <input
              v-model="birthDate"
              type="date"
              aria-label="생년월일"
              placeholder="YYYY-MM-DD"
              :required="mode !== 'register'"
              :aria-invalid="signupBirthDateError ? 'true' : undefined"
              :aria-describedby="signupBirthDateError ? 'signup-birth-date-error' : undefined"
            />
          </label>
          <p v-if="signupBirthDateError" key="birthday-error" id="signup-birth-date-error" class="field-error" role="alert">
            {{ signupBirthDateError }}
          </p>
          <label v-if="mode === 'login'" key="remember" class="remember-email auth-login-option">
            <input
              v-model="rememberEmail"
              type="checkbox"
              :disabled="loading"
              @change="$event.target.checked || saveEmail('')"
            />
            아이디 저장
          </label>

          <button key="submit" type="submit" class="sign-in" :disabled="loading" :aria-label="submitLabel">
            <span class="auth-submit-stage">
              <Transition name="auth-copy">
                <span :key="submitLabel" aria-hidden="true">{{ submitLabel }}</span>
              </Transition>
            </span>
          </button>

          <div v-if="mode === 'login'" key="recovery" class="recovery-links auth-recovery-row">
            <button type="button" :disabled="loading" @click="recoveryPurpose = 'FIND_ID'">아이디 찾기</button>
            <button type="button" :disabled="loading" @click="recoveryPurpose = 'RESET_PASSWORD'">비밀번호 재설정</button>
          </div>

          <p v-if="statusMsg" key="status" class="login-status">{{ statusMsg }}</p>
          <p v-if="errorMsg" key="error" class="login-error" role="alert">{{ errorMsg }}</p>

          <button
            v-if="mode !== 'verify'"
            key="verify"
            type="button"
            class="verification-btn"
            :disabled="loading"
            @click="switchMode('verify')"
          >
            기존 회원 성인 인증하기 (만 19세 이상)
          </button>

          <button
            v-if="mode === 'verify'"
            key="back-login"
            type="button"
            class="mode-toggle"
            :disabled="loading"
            @click="switchMode('login')"
          >
            로그인으로 돌아가기
          </button>
        </TransitionGroup>
      </div>
    </form>
  </section>
</template>

<style scoped>
.recovery-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 18px;
}

.recovery-links button {
  color: #f4d99e;
  font: inherit;
  background: transparent;
  border: 0;
  padding: 4px;
  text-decoration: underline;
  cursor: pointer;
}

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
.login-panel {
  padding: clamp(24px, 4vw, 38px);
  border-color: #b79355;
  border-radius: 20px;
  background: linear-gradient(155deg, rgba(42, 31, 24, .95), rgba(16, 12, 10, .97) 65%);
  box-shadow: inset 0 0 0 5px rgba(218, 173, 100, .09), 0 26px 64px #0009;
}

.auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  margin: 0 0 4px;
  border: 1px solid #6d5434;
  border-radius: 11px;
  background: #120e0c;
}
.auth-tabs button {
  min-height: 42px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #d7c7b2;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.auth-tabs button.active {
  border-color: #a78147;
  background: linear-gradient(165deg, #594021, #352819);
  color: #ffe4ab;
}
.auth-tabs button:disabled { opacity: .6; cursor: not-allowed; }

.login-field {
  min-height: 49px;
  border-radius: 9px;
}
.login-field input[type='date'] { color-scheme: dark; }
.sign-in { min-height: 52px; }

.login-error,
.login-status {
  padding: 10px 12px;
  border: 1px solid currentColor;
  border-radius: 8px;
  line-height: 1.5;
}
.login-error { background: #40201e; }
.login-status { background: #193229; }

@media (max-width: 600px) {
  .login-screen { justify-items: center; padding: 24px 16px; }
  .login-title { font-size: clamp(23px, 7vw, 32px); }
}
.remember-email {
  display: flex;
  align-items: center;
  width: fit-content;
  gap: 8px;
  color: #e8c889;
  font-size: 14px;
  cursor: pointer;
}

.remember-email input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: #d9aa62;
}
.field-error {
  margin: -8px 0 0;
  color: #ffb1a6;
  font-size: .82rem;
  line-height: 1.4;
}
.login-field:has(input[aria-invalid='true']) {
  border-color: #f39687;
}
.nickname-status {
  margin: -8px 0 0;
  color: #e8c889;
  font-size: .82rem;
}
.nickname-status[data-state='available'] { color: #a7e4bd; }
.nickname-status[data-state='taken'],
.nickname-status[data-state='invalid'],
.nickname-status[data-state='error'] { color: #ffb1a6; }
</style>
<style scoped src="./login/loginPanelMotion.css"></style>

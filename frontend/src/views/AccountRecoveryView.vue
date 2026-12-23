<script setup>
import { computed, ref } from 'vue';
import api from '../api';

const props = defineProps({ purpose: { type: String, required: true } });
const emit = defineEmits(['close']);
const isFindId = computed(() => props.purpose === 'FIND_ID');
const email = ref('');
const sentEmail = ref('');
const code = ref('');
const password = ref('');
const confirmation = ref('');
const status = ref('');
const error = ref('');
const stage = ref('email');
const busy = ref(false);
const loginName = ref('');
let resetTicket = '';

async function submit() {
  if (busy.value) return;
  error.value = '';
  status.value = '';
  busy.value = true;
  try {
    if (stage.value === 'email') {
      const address = email.value.trim();
      const { data } = await api.post('/auth/recovery/send-code', {
        email: address,
        purpose: props.purpose,
      });
      sentEmail.value = address;
      stage.value = 'code';
      status.value = data.message;
    } else if (stage.value === 'code') {
      const { data } = await api.post('/auth/recovery/verify-code', {
        email: sentEmail.value,
        purpose: props.purpose,
        code: code.value.trim(),
      });
      code.value = '';
      if (isFindId.value) {
        loginName.value = data.data.loginName;
        stage.value = 'done';
      } else {
        resetTicket = data.data.resetTicket;
        stage.value = 'password';
      }
    } else if (stage.value === 'password') {
      if (password.value !== confirmation.value) {
        error.value = '두 비밀번호가 일치하지 않아요.';
        return;
      }
      const { data } = await api.post('/auth/recovery/reset-password', {
        email: sentEmail.value,
        resetTicket,
        password: password.value,
      });
      resetTicket = '';
      password.value = '';
      confirmation.value = '';
      status.value = data.message;
      stage.value = 'done';
    }
  } catch (requestError) {
    error.value = requestError.response?.data?.message || '잠시 후 다시 시도해 주세요.';
  } finally {
    busy.value = false;
  }
}

function startAgain() {
  resetTicket = '';
  code.value = '';
  password.value = '';
  confirmation.value = '';
  error.value = '';
  status.value = '';
  stage.value = 'email';
}
</script>

<template>
  <form class="recovery-panel" @submit.prevent="submit">
    <h1>{{ isFindId ? '아이디 찾기' : '비밀번호 재설정' }}</h1>

    <label v-if="stage === 'email'">
      가입 이메일
      <input v-model="email" type="email" autocomplete="email" maxlength="100" required>
    </label>

    <label v-if="stage === 'code'">
      이메일로 받은 인증번호
      <input v-model="code" type="text" inputmode="numeric" pattern="[0-9]{8}"
        maxlength="8" autocomplete="one-time-code" required>
    </label>

    <template v-if="stage === 'password'">
      <label>
        새 비밀번호
        <input v-model="password" type="password" autocomplete="new-password" minlength="6" required>
      </label>
      <label>
        새 비밀번호 확인
        <input v-model="confirmation" type="password" autocomplete="new-password" minlength="6" required>
      </label>
    </template>

    <p v-if="stage === 'done' && isFindId" role="status">
      <template v-if="loginName">로그인 아이디는 <strong>{{ loginName }}</strong>이에요.</template>
      <template v-else>등록된 아이디가 없어요. 가입 이메일로 로그인해 주세요.</template>
    </p>
    <p v-if="status" role="status">{{ status }}</p>
    <p v-if="error" class="recovery-error" role="alert">{{ error }}</p>

    <button v-if="stage !== 'done'" class="recovery-primary" :disabled="busy" type="submit">
      {{ busy ? '처리 중…' : stage === 'email' ? '인증번호 보내기' : stage === 'code' ? '인증번호 확인' : '비밀번호 변경' }}
    </button>
    <button v-if="stage === 'code' || stage === 'password'" type="button" :disabled="busy" @click="startAgain">
      이메일 다시 입력 또는 재요청
    </button>
    <button type="button" :disabled="busy" @click="emit('close')">로그인으로 돌아가기</button>
  </form>
</template>

<style scoped>
.recovery-panel {
  box-sizing: border-box;
  width: min(430px, calc(100vw - 32px));
  padding: clamp(24px, 4vw, 36px);
  display: grid;
  gap: 14px;
  border: 1px solid #806637;
  border-radius: 16px;
  background: #1d150e;
  color: #f4d99e;
  box-shadow: 0 18px 48px #0007;
  z-index: 1;
}

.recovery-panel h1 { margin: 0 0 8px; font-size: 1.6rem; }
.recovery-panel label { display: grid; gap: 8px; }
.recovery-panel p { margin: 0; font-size: .9rem; line-height: 1.5; }
.recovery-error { color: #ffb2a7; }

.recovery-panel input,
.recovery-panel button {
  border: 1px solid #806637;
  border-radius: 9px;
  min-height: 44px;
  padding: 8px 12px;
  font: inherit;
  color: inherit;
  background: #16100b;
}

.recovery-panel input { width: 100%; box-sizing: border-box; }
.recovery-panel button { cursor: pointer; }
.recovery-panel button:disabled { opacity: .65; cursor: wait; }
.recovery-panel .recovery-primary { background: #eac984; color: #20170e; font-weight: 700; }
</style>

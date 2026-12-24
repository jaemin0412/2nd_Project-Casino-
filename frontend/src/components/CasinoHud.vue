<script setup>
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { roomMusicVolume } from '../composables/useRoomMusic.js';
import { preferences } from '../settings/preferences.js';
import { t } from '../settings/i18n.js';

defineEmits(['open-tablet', 'open-menu']);

const router = useRouter();
const auth = useAuthStore();

const chipDelta = ref(null);
let deltaTimer = null;

watch(
  () => auth.user?.chipBalance,
  (newVal, oldVal) => {
    if (oldVal == null || newVal == null || newVal === oldVal) return;
    const diff = newVal - oldVal;
    chipDelta.value = {
      text: `${diff > 0 ? '+' : ''}${diff.toLocaleString()}`,
      positive: diff > 0,
    };
    clearTimeout(deltaTimer);
    deltaTimer = setTimeout(() => {
      chipDelta.value = null;
    }, 1800);
  }
);

async function handleLogout() {
  await auth.logout();
  router.push('/login');
}
</script>

<template>
  <header class="hud-bar" v-if="auth.user">
    <div class="hud-left">
      <span class="logo">CASH-NO</span>
      <span
        class="vip-badge"
        :style="{ borderColor: auth.user.badgeColor || '#d4af37', color: auth.user.badgeColor || '#d4af37' }"
      >
        {{ auth.user.vipTierCode || 'BRONZE' }}
      </span>
      <span class="nickname">{{ auth.user.nickname }}</span>
    </div>

    <div class="hud-right">
      <div class="chip-box">
        <span class="chip-label">{{ t('chips') }}</span>
        <strong class="chip-value">{{ (auth.user.chipBalance ?? 0).toLocaleString() }}</strong>
        <span
          v-if="chipDelta"
          class="chip-delta"
          :class="chipDelta.positive ? 'plus' : 'minus'"
        >
          {{ chipDelta.text }}
        </span>
      </div>
      <details class="music-control">
  <summary
  class="hud-btn music-trigger"
  :aria-label="t('music')"
  @dblclick="roomMusicVolume = 0"
>
    <span aria-hidden="true">{{ roomMusicVolume === 0 || preferences.musicMuted || preferences.masterMuted || preferences.master === 0 ? '🔇' : '🔊' }}</span>
  </summary>

  <label class="music-panel">
    <span>{{ t('music') }}</span>
    <input v-model.number="roomMusicVolume" type="range" min="0" max="100" step="1" />
    <output>{{ roomMusicVolume }}%</output>
  </label>
</details>
      <button type="button" class="hud-btn menu-shortcut" :aria-label="t('guide')" :title="t('guide')"
        @click="$emit('open-menu', 'guide', $event.currentTarget)">⌨ <span>{{ t('guide') }}</span></button>
      <button type="button" class="hud-btn menu-shortcut" :aria-label="t('settings')" :title="t('settings')"
        @click="$emit('open-menu', 'settings', $event.currentTarget)">⚙ <span>{{ t('settings') }}</span></button>
      <button class="hud-btn gold" @click="$emit('open-tablet', 'SHOP')">
        📱 {{ t('tablet') }} (TAB)
      </button>
      <button class="hud-btn danger" @click="handleLogout">{{ t('logout') }}</button>
    </div>
  </header>
</template>

<style scoped>
@media (max-width: 900px) {
  .menu-shortcut span { display: none; }
}
@media (max-width: 620px) {
  .hud-bar .hud-right { gap: 4px; }
  .hud-bar { padding-inline: 5px !important; }
  .hud-bar .hud-btn { padding-inline: 6px; }
  .hud-bar .nickname, .hud-bar .vip-badge { display: none; }
}
@media (max-width: 400px) {
  .hud-bar .chip-box { display: none; }
}
.hud-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--casino-hud-height, 60px);
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(6, 9, 14, 0.88);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(212, 175, 55, 0.3);
  z-index: 50;
}
.hud-left, .hud-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.logo {
  font-weight: 900;
  letter-spacing: 2.5px;
  color: #f5d77f;
}
.vip-badge {
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  border: 1px solid;
  border-radius: 999px;
}
.nickname {
  font-size: 14px;
  color: #e2e8f0;
}
.chip-box {
  display: flex;
  position: relative;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(212, 175, 55, 0.14);
  border: 1px solid rgba(212, 175, 55, 0.4);
}
.chip-label {
  font-size: 11px;
  color: #d4af37;
}
.chip-value {
  font-size: 15px;
  color: #fff;
}
.chip-delta {
  position: absolute;
  top: 40px;
  right: 10px;
  font-size: 13px;
  font-weight: 800;
  pointer-events: none;
  animation: floatUp 1.8s ease-out forwards;
}
.chip-delta.plus { color: #4ade80; }
.chip-delta.minus { color: #f87171; }
@keyframes floatUp {
  0% { opacity: 1; transform: translateY(0); }
  100% { opacity: 0; transform: translateY(-22px); }
}

.hud-btn {
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.hud-btn.gold {
  background: linear-gradient(135deg, #d4af37, #f5d77f);
  border: none;
  color: #111;
}
.hud-btn.danger {
  border-color: rgba(248, 113, 113, 0.45);
  color: #fca5a5;
}
.music-control {
  position: relative;
}

.music-trigger {
  list-style: none;
}

.music-trigger::-webkit-details-marker {
  display: none;
}

.music-panel {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid #806635;
  border-radius: 10px;
  background: #11141d;
  color: #f5d77f;
  font-size: 13px;
  white-space: nowrap;
}

.music-panel input {
  width: 112px;
  accent-color: #d4af37;
}

.music-panel output {
  min-width: 4ch;
  text-align: right;
}
</style>


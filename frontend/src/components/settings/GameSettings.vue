<script setup>
import { nextTick, onMounted, ref, watch } from 'vue';
import { LANGUAGES, preferences, renderResolution, RESOLUTIONS, setPreferences } from '../../settings/preferences.js';
import { useDisplayPreview } from '../../settings/displayPreview.js';
import { t } from '../../settings/i18n.js';
import { allowMenuDefault } from '../../settings/inputProtection.js';
import LanguageFlag from './LanguageFlag.vue';

const emit = defineEmits(['close']);
const dialog = ref(null);
const keepButton = ref(null);
const modelConfirm = ref(false);
const modelCancel = ref(null);
const tab = ref('graphics');
const tabs = ['graphics', 'audio', 'language'];
const channels = ['master', 'music', 'character'];
const languages = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
  zh: '简体中文',
};
const { mode, pending, seconds, notice, busy, tryDisplay, tryResolution, confirm, cancel, restoreDefaults } = useDisplayPreview();

watch(pending, async trial => {
  if (trial) {
    await nextTick();
    keepButton.value?.focus();
  }
});

function changeDisplay(event) {
  const next = event.target.value;
  event.target.value = mode.value;
  void tryDisplay(next);
}

function changeResolution(event) {
  void tryResolution(Number(event.target.value));
}
async function changeModelDisplay() {
  if (preferences.value.hideDecoration) {
    setPreferences({ hideDecoration: false });
    return;
  }
  modelConfirm.value = true;
  await nextTick();
  modelCancel.value?.focus();
}
function acceptModelDisplay() {
  setPreferences({ hideDecoration: true });
  modelConfirm.value = false;
}
async function restoreAll() {
  modelConfirm.value = false;
  await restoreDefaults();
}
function updateNumber(key, event) {
  setPreferences({ [key]: Number(event.target.value) });
}
function toggleMute(channel) {
  const key = channel + 'Muted';
  setPreferences({ [key]: !preferences.value[key] });
}
async function close() {
  if (busy.value) return;
  await cancel();
  dialog.value?.close();
  emit('close');
}
function handleKey(event, code) {
  if (code === 'Escape') {
    if (event.repeat) return false;
    void close();
    return false;
  }
  return allowMenuDefault(event, code);
}
defineExpose({ handleKey });
onMounted(() => dialog.value?.showModal());
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="casino-menu settings-menu" data-display-settings
      aria-labelledby="game-settings-title" @cancel.prevent="close">
      <header class="menu-heading"><h2 id="game-settings-title">{{ t('settings') }}</h2></header>
      <div class="menu-tabs" role="group" :aria-label="t('settings')">
        <button v-for="section in tabs" :key="section" type="button" :aria-pressed="tab === section"
          @click="tab = section">{{ t(section) }}</button>
      </div>
      <div v-if="pending" class="display-confirm" role="group" :aria-label="t('confirmDisplay')">
        <strong>{{ t('confirmDisplay') }}</strong>
        <span>{{ t('seconds', { n: seconds }) }}</span>
        <div>
          <button ref="keepButton" type="button" class="primary" @click="confirm">{{ t('keep') }}</button>
          <button type="button" @click="cancel()">{{ t('cancel') }}</button>
        </div>
      </div>
      <p v-if="notice" class="display-notice" role="status">{{ t(notice) }}</p>

      <div class="menu-body">
        <section v-if="tab === 'graphics'" class="settings-list" :aria-label="t('graphics')">
          <label class="setting-row">
            <span>{{ t('screen') }}</span>
            <select :value="mode" :disabled="busy || !!pending" @change="changeDisplay">
              <option value="window">{{ t('window') }}</option>
              <option value="fullscreen">{{ t('fullscreen') }}</option>
            </select>
          </label>
          <button v-if="mode === 'window' && preferences.display === 'fullscreen'" type="button"
            :disabled="busy || !!pending" @click="tryDisplay('fullscreen')">{{ t('savedFullscreen') }}</button>
          <label class="setting-row">
            <span>{{ t('resolution') }}</span>
            <select :value="renderResolution" :disabled="busy || !!pending" @change="changeResolution">
              <option v-for="value in RESOLUTIONS" :key="value" :value="value">{{ value }}%</option>
            </select>
          </label>
          <label class="setting-row">
            <span>{{ t('shadow') }}</span>
            <select :value="String(preferences.shadows)" @change="setPreferences({ shadows: $event.target.value === 'true' })">
              <option value="true">{{ t('on') }}</option>
              <option value="false">{{ t('off') }}</option>
            </select>
          </label>
          <label class="setting-row">
            <span>{{ t('fps') }}</span>
            <select :value="preferences.fps" @change="updateNumber('fps', $event)">
              <option :value="30">30 FPS</option>
              <option :value="60">60 FPS</option>
              <option :value="0">{{ t('unlimited') }}</option>
            </select>
          </label>
          <p v-if="preferences.fps === 30" class="setting-note">{{ t('fpsNote') }}</p>
          <div class="setting-row">
            <span>{{ t('modelDisplay') }}</span>
            <button type="button" :aria-pressed="preferences.hideDecoration" :disabled="busy || !!pending"
              @click="changeModelDisplay">{{ t(preferences.hideDecoration ? 'on' : 'off') }}</button>
          </div>
          <section v-if="modelConfirm" class="model-warning" role="group" :aria-label="t('modelWarningTitle')">
            <strong>{{ t('modelWarningTitle') }}</strong>
            <p>{{ t('modelWarning') }}</p>
            <button ref="modelCancel" type="button" @click="modelConfirm = false">{{ t('cancel') }}</button>
            <button type="button" class="primary" @click="acceptModelDisplay">{{ t('apply') }}</button>
          </section>
          <label class="fader-row">
            <span>{{ t('brightness') }}</span>
            <output>{{ preferences.brightness }}%</output>
            <div class="marked-fader">
              <input type="range" min="60" max="140" step="1" :value="preferences.brightness"
                @input="updateNumber('brightness', $event)">
              <span class="fader-mark" aria-hidden="true"></span>
              <span class="fader-caption">{{ t('recommended') }}</span>
            </div>
          </label>
        </section>

        <section v-else-if="tab === 'audio'" class="settings-list" :aria-label="t('audio')">
          <div v-for="channel in channels" :key="channel" class="audio-row">
            <label class="fader-row">
              <span>{{ t(channel) }}</span>
              <output>{{ preferences[channel] }}%<template v-if="preferences[channel + 'Muted']"> · {{ t('muted') }}</template></output>
              <input type="range" min="0" max="100" step="1" :value="preferences[channel]"
                @input="updateNumber(channel, $event)">
            </label>
            <button type="button" class="mute-button" :aria-pressed="preferences[channel + 'Muted']"
              :aria-label="t(channel) + ' · ' + t(preferences[channel + 'Muted'] ? 'unmute' : 'mute')"
              :title="t(preferences[channel + 'Muted'] ? 'unmute' : 'mute')" @click="toggleMute(channel)">
              {{ preferences[channel + 'Muted'] || preferences[channel] === 0 ? '🔇' : '🔊' }}
            </button>
          </div>
        </section>

        <section v-else class="language-grid" :aria-label="t('language')">
          <button v-for="value in LANGUAGES" :key="value" type="button" class="language-card"
            :aria-label="t(value) + ' · ' + (value === 'en' ? 'English (US)' : languages[value])"
            :aria-pressed="preferences.language === value" @click="setPreferences({ language: value })">
            <span v-if="preferences.language === value" class="language-check" aria-hidden="true">✓</span>
            <LanguageFlag :language="value" />
            <strong>{{ t(value) }}</strong>
            <span>{{ languages[value] }}</span>
          </button>
        </section>
      </div>
      <footer class="menu-footer">
        <button type="button" :disabled="busy" @click="restoreAll">{{ t('defaults') }}</button>
        <button type="button" class="primary" :disabled="busy" autofocus @click="close">{{ t('close') }} (Esc)</button>
      </footer>
    </dialog>
  </Teleport>
</template>

<style src="./casinoMenu.css"></style>

import { onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { preferences, resolutionTrial, resetPreferences, setPreferences } from './preferences.js';

const currentMode = () => document.fullscreenElement ? 'fullscreen' : 'window';

export async function requestEntryFullscreen() {
  if (!preferences.value.fullscreenOnEntry || document.fullscreenElement ||
      !document.documentElement.requestFullscreen) return false;
  try {
    await document.documentElement.requestFullscreen();
    return Boolean(document.fullscreenElement);
  } catch {
    return false;
  }
}

export function useDisplayPreview() {
  const mode = shallowRef('window');
  const pending = shallowRef(null);
  const seconds = shallowRef(10);
  const notice = shallowRef('');
  const busy = shallowRef(false);
  let tick;
  let deadline;
  let generation = 0;

  function syncFullscreen() {
    mode.value = currentMode();
    if (busy.value) return;
    if (pending.value?.field === 'display' && pending.value.next !== mode.value) {
      clearTrial();
      notice.value = 'displayExited';
      setPreferences({ display: mode.value });
    } else if (mode.value === 'window' && preferences.value.display === 'fullscreen' && enteredFullscreen) {
      setPreferences({ display: 'window' });
    }
    enteredFullscreen = mode.value === 'fullscreen';
  }

  let enteredFullscreen = false;
  async function switchFullscreen(next) {
    if (currentMode() === next) return;
    if (next === 'fullscreen') {
      if (!document.documentElement.requestFullscreen) throw new Error('Fullscreen is unavailable');
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
    if (currentMode() !== next) throw new Error('Fullscreen state did not change');
  }

  function clearTrial() {
    clearInterval(tick);
    pending.value = null;
    resolutionTrial.value = null;
  }

  function startTrial(field, previous, next) {
    deadline = Date.now() + 10_000;
    pending.value = { field, previous, next };
    seconds.value = 10;
    tick = setInterval(() => {
      seconds.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (!seconds.value) void cancel('displayTimeout');
    }, 100);
  }

  async function tryDisplay(next) {
    if (pending.value || busy.value || next === currentMode()) return;
    const previous = currentMode();
    const version = ++generation;
    busy.value = true;
    notice.value = '';
    try {
      await switchFullscreen(next);
      if (version !== generation) {
        try { await switchFullscreen(previous); } catch {}
        return;
      }
      startTrial('display', previous, next);
    } catch {
      notice.value = 'displayFailed';
    } finally {
      busy.value = false;
      mode.value = currentMode();
      enteredFullscreen = mode.value === 'fullscreen';
    }
  }

  function tryResolution(next) {
    const previous = preferences.value.resolution;
    if (pending.value || busy.value || next === previous) return;
    notice.value = '';
    resolutionTrial.value = next;
    startTrial('resolution', previous, next);
  }

  function confirm() {
    const trial = pending.value;
    if (!trial) return;
    if (Date.now() >= deadline) {
      void cancel('displayTimeout');
      return;
    }
    if (trial.field === 'display') {
      const display = currentMode();
      setPreferences({ display, fullscreenOnEntry: display === 'fullscreen' });
    } else {
      setPreferences({ resolution: trial.next });
    }
    clearTrial();
    notice.value = '';
  }

  async function cancel(reason = '') {
    const trial = pending.value;
    clearTrial();
    notice.value = reason;
    if (trial?.field !== 'display') return;
    busy.value = true;
    try { await switchFullscreen(trial.previous); }
    catch { notice.value = 'displayRestoreFailed'; }
    finally {
      busy.value = false;
      mode.value = currentMode();
      enteredFullscreen = mode.value === 'fullscreen';
      if (mode.value !== trial.previous) setPreferences({ display: mode.value });
    }
  }

  async function restoreDefaults() {
    if (busy.value) return;
    clearTrial();
    resetPreferences();
    notice.value = '';
    busy.value = true;
    try { await switchFullscreen('window'); }
    catch { notice.value = 'displayRestoreFailed'; }
    finally {
      mode.value = currentMode();
      enteredFullscreen = mode.value === 'fullscreen';
      busy.value = false;
      if (mode.value !== 'window') setPreferences({ display: mode.value });
    }
  }

  onMounted(() => {
    mode.value = currentMode();
    enteredFullscreen = mode.value === 'fullscreen';
    document.addEventListener('fullscreenchange', syncFullscreen);
  });
  onBeforeUnmount(() => {
    ++generation;
    document.removeEventListener('fullscreenchange', syncFullscreen);
    void cancel();
  });

  return { mode, pending, seconds, notice, busy, tryDisplay, tryResolution, confirm, cancel, restoreDefaults };
}

// Keep confirmed state in sync even while the settings dialog is closed.
if (typeof document !== 'undefined') {
  let previous = false;
  document.addEventListener('fullscreenchange', () => {
    const fullscreen = Boolean(document.fullscreenElement);
    if (previous && !fullscreen && !displayMenuOpen()) setPreferences({ display: 'window' });
    previous = fullscreen;
  });
}
function displayMenuOpen() {
  return Boolean(document.querySelector('[data-display-settings][open]'));
}

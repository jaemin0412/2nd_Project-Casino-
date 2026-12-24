import { computed, shallowRef } from 'vue';

export const STORAGE_KEY = 'cashno.preferences.v1';
export const DEFAULTS = Object.freeze({
  display: 'window', fullscreenOnEntry: true, resolution: 100, shadows: true, fps: 0, brightness: 100,
  master: 100, music: 25, character: 100, masterMuted: false, musicMuted: false,
  characterMuted: false, language: 'ko', hideDecoration: false,
});
export const RESOLUTIONS = [50, 75, 100, 125];
export const LANGUAGES = ['ko', 'en', 'ja', 'zh'];
const CHOICES = { display: ['window', 'fullscreen'], resolution: RESOLUTIONS, fps: [30, 60, 0], language: LANGUAGES };

export function normalizePreferences(input) {
  return Object.fromEntries(Object.entries(DEFAULTS).map(([key, fallback]) => {
    const value = input?.[key];
    if (CHOICES[key]) return [key, CHOICES[key].includes(value) ? value : fallback];
    if (typeof fallback === 'boolean') return [key, typeof value === 'boolean' ? value : fallback];
    const [min, max] = key === 'brightness' ? [60, 140] : [0, 100];
    return [key, Number.isFinite(value) && value >= min && value <= max ? Math.round(value) : fallback];
  }));
}

function readSettings() {
  try { return normalizePreferences(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
  catch { return { ...DEFAULTS }; }
}

const saved = shallowRef(readSettings());
export const preferences = computed(() => saved.value);
export const resolutionTrial = shallowRef(null);
export const renderResolution = computed(() => resolutionTrial.value ?? saved.value.resolution);

export function setPreferences(patch) {
  saved.value = normalizePreferences({ ...saved.value, ...patch });
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved.value)); } catch {}
}

export function resetPreferences() {
  setPreferences(DEFAULTS);
}

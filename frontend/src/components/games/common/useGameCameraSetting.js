import { ref, watch } from 'vue';

export function useGameCameraSetting(game, setting, defaultValue) {
  const key = 'cash-no.camera.' + game + '.' + setting;
  const value = ref(defaultValue);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (typeof saved === typeof defaultValue && (typeof saved !== 'number' || Number.isFinite(saved))) {
      value.value = saved;
    }
  } catch {}
  watch(value, (next) => {
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  });
  return value;
}

import { watch } from 'vue';
import { preferences, renderResolution } from './preferences.js';

export function createFrameGate() {
  let lastDraw;
  let lastLimit;
  return (now, limit = preferences.value.fps) => {
    if (limit !== lastLimit || lastDraw === undefined || now < lastDraw) {
      lastLimit = limit;
      lastDraw = now;
      return true;
    }
    if (!limit) return true;
    const interval = 1000 / limit;
    if (now - lastDraw + 0.5 < interval) return false;
    lastDraw += interval * Math.max(1, Math.floor((now - lastDraw + 0.5) / interval));
    return true;
  };
}

export function bindRendererSettings(renderer, basePixelRatio, resize, composer, refresh = () => {}) {
  const initialShadowSetting = renderer.shadowMap.enabled;
  const originalFilter = renderer.domElement.style.filter;
  return watch([
    renderResolution,
    () => preferences.value.shadows,
    () => preferences.value.brightness,
  ], ([resolution, shadows, brightness], old = []) => {
    if (resolution !== old[0]) {
      const ratio = basePixelRatio * resolution / 100;
      renderer.setPixelRatio(ratio);
      composer?.setPixelRatio(Math.min(basePixelRatio, 1.25) * resolution / 100);
      resize?.();
    }
    if (shadows !== old[1]) {
      renderer.shadowMap.enabled = initialShadowSetting && shadows;
      if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    }
    renderer.domElement.style.filter = brightness === 100
      ? originalFilter
      : [originalFilter, `brightness(${brightness}%)`].filter(Boolean).join(' ');
    refresh();
  }, { immediate: true, flush: 'sync' });
}

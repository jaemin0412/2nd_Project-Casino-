<template>
  <Teleport to="body" :disabled="!fixed">
  <aside class="game-side-panel" :class="{ 'game-side-panel-fixed': fixed, 'game-side-panel-embedded': embedded }" :aria-label="label">
    <button v-if="help" class="help-button" type="button" @click="dialog?.showModal()">게임 방법 · 모션 안내</button>
    <slot />
    <dialog v-if="help" ref="dialog" class="game-side-guide" :aria-label="label">
      <h2>게임 방법 · 모션 안내</h2>
      <p>{{ help }}</p>
      <button type="button" @click="dialog?.close()">닫기 (Esc)</button>
    </dialog>
  </aside>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue';

defineProps({
  label: { type: String, default: '게임 및 카메라 메뉴' },
  fixed: Boolean,
  embedded: Boolean,
  help: { type: String, default: '' },
});
const dialog = ref(null);
</script>

<style>
aside.game-side-panel.game-side-panel {
  position: absolute;
  inset: 44px 24px auto auto;
  z-index: 38;
  display: grid;
  gap: 6px;
  width: min(218px, calc(100vw - 32px));
  max-height: calc(100dvh - 120px);
  overflow-y: auto;
  overflow-x: hidden;
  box-sizing: border-box;
  padding: 12px;
  border: 1px solid #d0ac664d;
  border-radius: 12px;
  background: #141821ef;
  color: #e6d9bb;
  font: 11px/1.45 Arial, "Malgun Gothic", sans-serif;
}
aside.game-side-panel.game-side-panel-fixed { position: fixed; top: 104px; }
aside.game-side-panel.game-side-panel-embedded {
  position: static;
  width: 100%;
  max-height: calc(100dvh - 80px);
  overflow: auto;
}
aside.game-side-panel.game-side-panel button {
  padding: 8px 10px;
  background: #242c38;
  color: #e6d9bb;
  border: 1px solid #d0ac664d;
  border-radius: 7px;
  font: 600 12px/1.35 Arial, "Malgun Gothic", sans-serif;
  cursor: pointer;
}
aside.game-side-panel.game-side-panel button:hover:not(:disabled) { background: #303a49; border-color: #bfa777; }
.game-side-panel button:focus-visible, .game-side-panel summary:focus-visible { outline: 2px solid #edc879; outline-offset: 2px; }
.game-side-panel label { display: flex; gap: 5px; align-items: center; }
.game-side-panel label input { accent-color: #1481ed; }
.game-side-panel input[type="range"] { width: 82px; }
.game-side-panel small { color: #d9a78f; }
.game-side-panel p { margin: 0; }
.game-side-panel summary { cursor: pointer; }
.game-side-panel .game-side-guide { width: min(30rem, 88vw); padding: 1.25rem; background: #141821; border: 1px solid #c5a66f; border-radius: 12px; color: #e6d9bb; font-size: 14px; }
.game-side-panel .game-side-guide h2 { margin-top: 0; }
.game-side-panel .game-side-guide p { margin-bottom: 1rem; }
.game-side-guide::backdrop { background: #080a0cba; }
@media (max-width: 800px) {
  aside.game-side-panel.game-side-panel:not(.game-side-panel-embedded) { right: 12px; width: 175px; }
}
@media (max-width: 560px) {
  aside.game-side-panel.game-side-panel:not(.game-side-panel-embedded) { right: 8px; width: min(9rem, 42vw); padding: 8px; gap: 5px; }
  aside.game-side-panel.game-side-panel button { padding: 6px 5px; }
}
</style>

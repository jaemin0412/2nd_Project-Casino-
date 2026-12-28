<template>
  <div class="tutorial-input">
    <h3>어떤 방식으로 연습할까요?</h3>
    <div class="tutorial-input-options">
      <button type="button" @click="$emit('select', 'mouse')">
        <svg viewBox="0 0 128 76" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="5" y="27" width="79" height="37" rx="7"/>
          <path d="M16 38h4m9 0h4m9 0h4m9 0h4m9 0h4M16 47h4m9 0h4m9 0h4m9 0h4m9 0h4m-56 8h4m9 0h30m9 0h4"/>
          <rect x="93" y="16" width="30" height="49" rx="15"/>
          <path d="M93 34h30m-15-18v18m0-11v5"/>
        </svg>
        <strong>키보드 · 마우스</strong>
        <span>클릭으로 조작하기</span>
      </button>
      <button type="button" @click="$emit('select', 'camera')">
        <svg viewBox="0 0 128 76" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="26" y="14" width="76" height="43" rx="18"/>
          <circle cx="64" cy="35.5" r="13"/>
          <circle cx="64" cy="35.5" r="6"/>
          <path d="M64 57v9m-17 0h34m9-39h2"/>
        </svg>
        <strong>카메라</strong>
        <span>손동작으로 조작하기</span>
      </button>
    </div>
  </div>
</template>

<script setup>
defineEmits(['select']);
</script>

<style scoped>
.tutorial-input {
  padding-block: clamp(12px, 3vh, 32px);
  text-align: center;
}

.tutorial-input h3 {
  margin: 0 0 18px;
  font-size: clamp(20px, 3vw, 30px);
}

.tutorial-input-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(8px, 2vw, 20px);
  width: min(100%, 680px);
  margin-inline: auto;
}

.tutorial-input-options button {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 8px;
  min-width: 0;
  min-height: clamp(145px, 29vh, 248px);
  padding: 12px 6px;
  border: 1px solid #a78c54;
  border-radius: 16px;
  background: linear-gradient(145deg, #2b5145, #132e28);
  color: #f9df9f;
  cursor: pointer;
  transition: background-color 180ms, border-color 180ms, box-shadow 180ms;
}

.tutorial-input-options button:is(:hover, :focus-visible) {
  outline: 2px solid #f9df9f;
  outline-offset: -4px;
  border-color: #f9df9f;
  box-shadow: inset 0 0 32px #efcf7c25;
}

.tutorial-input-options svg { width: min(76%, 144px); }
.tutorial-input-options strong { font-size: clamp(14px, 2.6vw, 23px); }
.tutorial-input-options span { color: #e2e9df; font-size: clamp(11px, 1.7vw, 15px); }

@media (prefers-reduced-motion: reduce) {
  .tutorial-input-options button { transition: none; }
}
</style>

<style>
.room-guide-body:has(.tutorial-input) {
  display: flex;
  flex-direction: column;
}

.room-guide-body:has(.tutorial-input) > :has(.tutorial-input) {
  margin-block: auto;
  text-align: center;
}
</style>

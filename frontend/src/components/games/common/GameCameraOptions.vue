<template>
  <fieldset class="game-camera-options" aria-label="카메라 옵션">
    <label><input v-model="preview" type="checkbox" /> 카메라 미리보기</label>
    <label><input v-model="leftHand" type="checkbox" /> 왼손 사용</label>
    <label v-if="canLook"><input v-model="headLook" type="checkbox" /> 고개로 둘러보기</label>
    <div v-show="active && preview" class="game-camera-preview"><slot /></div>
  </fieldset>
</template>

<script setup>
defineProps({ active: Boolean, canLook: { type: Boolean, default: true } });
const preview = defineModel('preview', { type: Boolean });
const leftHand = defineModel('leftHand', { type: Boolean });
const headLook = defineModel('headLook', { type: Boolean });
</script>

<style scoped>
.game-camera-options { display: grid; gap: 5px; min-width: 0; margin: 0; padding: 0; border: 0; }
.game-camera-preview {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 6px;
  background: #0c1016;
}
.game-camera-preview :slotted(video),
.game-camera-preview :slotted(svg) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.game-camera-preview :slotted(video) { transform: scaleX(-1); }
.game-camera-preview :slotted(svg) { pointer-events: none; }
</style>

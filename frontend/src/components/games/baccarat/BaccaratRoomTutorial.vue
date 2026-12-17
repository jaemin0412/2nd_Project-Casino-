<template>
  <video ref="video" muted playsinline hidden />
  <BaccaratTutorial ref="tutorial" :camera-state="state" :camera-error="error" :switch-target="switchTarget" @camera="setCamera" />
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { HandCamera } from '../../../three/common/tracking/handCamera.js';
import { useGameCameraSetting } from '../common/useGameCameraSetting.js';
import BaccaratTutorial from './BaccaratTutorial.vue';
import './baccaratGuideFrame.css';

defineProps({ switchTarget: Object });
const video = ref(null);
const tutorial = ref(null);
const state = ref('off');
const error = ref('');
const leftHand = useGameCameraSetting('baccarat', 'swapHand', false);
let camera;

function setCamera(enabled) {
  if (!enabled) {
    camera?.stop();
    return;
  }
  if (['on', 'loading', 'permission'].includes(state.value)) return;
  error.value = '';
  camera ??= new HandCamera(video.value, {
    handsOnly: true,
    onState: next => { state.value = next; },
    onError: message => { error.value = message; },
    onResult: frame => tutorial.value?.handFrame(frame),
  });
  camera.swapHand = leftHand.value;
  void camera.start();
}

onBeforeUnmount(() => camera?.stop());
</script>

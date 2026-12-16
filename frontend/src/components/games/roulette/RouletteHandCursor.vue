<template>
  <canvas ref="canvas" width="104" height="124" class="hand-canvas" :class="{ ready }"></canvas>
  <span v-if="!ready" class="hand-point"></span>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import * as THREE from 'three';
import { RightRig } from '../../../three/common/tracking/rightHandRig.js';

const canvas = ref(null);
const ready = ref(false);
let cancelled = false;

onMounted(async () => {
  const scene = new THREE.Scene();
  const rig = new RightRig();
  let renderer;
  try {
    await rig.load(scene);
    if (cancelled) return;
    rig.root.rotation.set(0, 0, 0);
    rig.pose('press', 1);
    rig.root.updateMatrixWorld(true);
    const tip = rig.contact(false);
    const wrist = rig.bones[0].getWorldPosition(new THREE.Vector3());
    const up = tip.clone().sub(wrist).normalize();
    const across = rig.bones[17].getWorldPosition(new THREE.Vector3())
      .sub(rig.bones[5].getWorldPosition(new THREE.Vector3())).normalize();
    const front = across.cross(up).normalize();
    const height = tip.distanceTo(wrist) * 1.8;
    const width = height * 104 / 124;
    const focus = tip.clone().addScaledVector(up, -height * .37);
    const camera = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, .001, 3);
    camera.up.copy(up);
    camera.position.copy(focus).addScaledVector(front, .8);
    camera.lookAt(focus);
    scene.add(new THREE.HemisphereLight(0xfff1dc, 0x9a785e, 2.2));
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(104, 124, false);
    renderer.render(scene, camera);
    canvas.value.getContext('2d').drawImage(renderer.domElement, 0, 0);
    ready.value = true;
  } catch {
    // Keep a visible pointer if the model or WebGL cannot be loaded.
  } finally {
    renderer?.dispose();
    if (rig.root) {
      const skeletons = new Set();
      rig.root.traverse((node) => { if (node.skeleton) skeletons.add(node.skeleton); });
      skeletons.forEach((skeleton) => skeleton.dispose());
      rig.dispose();
    }
  }
});

onBeforeUnmount(() => { cancelled = true; });
</script>

<style scoped>
.hand-canvas { display: none; width: 100%; height: 100%; }
.hand-canvas.ready { display: block; }
.hand-point {
  position: absolute;
  inset: 6px auto auto calc(50% - 4px);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f3e2b6;
  box-shadow: 0 0 0 2px #1f382e;
}
</style>

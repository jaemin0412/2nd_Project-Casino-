<template>
  <div class="preview">
    <div ref="host" class="preview-canvas"></div>
    <p v-if="error" class="status">{{ error }}</p>
    <p v-else-if="!ready" class="status">3D 스킨 준비 중…</p>
    <div v-if="ready" class="preview-actions">
      <button @click="play('idle')">기본 자세</button>
      <button v-if="['SASUKE','HULK'].includes(skinCode)" @click="play('run')">달리기</button>
      <button v-else @click="play('fly')">비행</button>
      <button @click="play('beam')">{{ skinCode==='HULK' ? '펀치' : skinCode==='SASUKE' ? '치도리' : '빔' }}</button>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { IronManSkin } from '../../three/skins/ironman/IronManSkin.js';

import { SasukeSkin } from '../../three/skins/sasuke/SasukeSkin.js';
import { HulkSkin } from '../../three/skins/hulk/HulkSkin.js';
const props=defineProps({skinCode:{type:String,default:'IRONMAN'}});
const host = ref(null), ready = ref(false), error = ref('');
let renderer, scene, camera, model, environment, pmrem, observer, frame, disposed = false;
let mode = 'idle', yaw = Math.PI + 0.28, time = 0;

function resize() {
  if (!renderer || !host.value) return;
  const { clientWidth, clientHeight } = host.value;
  if (!clientWidth || !clientHeight) return;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
}

function play(next) {
  if (!ready.value) return;
  mode = next;
  model.stopEffects();
  if (next === 'beam') model.triggerAction('punch', 1);
  else model.play(next);
}

onMounted(async () => {
  try {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(1.35, 1.25, 3.25);
    camera.lookAt(0, 0.9, 0);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
    renderer.setClearColor(0x0c1419, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    room.dispose();
    scene.add(new THREE.HemisphereLight(0xf9edda, 0x364152, 2.0));
    const key = new THREE.DirectionalLight(0xffe2af, 2.5);
    key.position.set(3, 4, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x66bdff, 1.8);
    rim.position.set(-3, 2, -3);
    scene.add(rim);
    host.value.appendChild(renderer.domElement);
    observer = new ResizeObserver(resize);
    observer.observe(host.value);
    resize();
    model = props.skinCode==='HULK' ? new HulkSkin(scene,{sound:false}) : props.skinCode==='SASUKE' ? new SasukeSkin(scene) : new IronManSkin(scene);
    await model.load();
    if (disposed) return;
    if(props.skinCode==='HULK'){model.transformed=true;model.growth=1;camera.position.set(2.2,2.1,6.0);camera.lookAt(0,1.55,0);}
    model.setMode('third');
    ready.value = true;
    let previousTime = performance.now();
    const position = new THREE.Vector3();
    const render = () => {
      if (disposed) return;
      frame = requestAnimationFrame(render);
      const now = performance.now();
      const delta = Math.min((now - previousTime) / 1000, 0.04);
      previousTime = now;
      time += delta;
      if (mode !== 'beam') yaw += delta * 0.21;
      model.syncTransform(position.set(0, mode === 'fly' ? 0.22 + Math.sin(time * 2) * 0.035 : 0, 0), yaw);
      model.flying = mode === 'fly';
      model.update(delta, {isRunning:mode==='run'});
      renderer.render(scene, camera);
    };
    render();
  } catch {
    if (!disposed) error.value = '3D 미리보기를 불러오지 못했습니다.';
  }
});

onBeforeUnmount(() => {
  disposed = true;
  cancelAnimationFrame(frame);
  observer?.disconnect();
  model?.dispose();
  environment?.dispose();
  pmrem?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
.preview { height:clamp(235px,40vh,360px); position:relative; display:grid; grid-template-rows:minmax(0,1fr) auto; background:radial-gradient(ellipse at 50% 45%,#4c2e24,#101720 70%);border-radius:12px; border:1px solid #b6965e55; overflow:hidden; }
.preview-canvas { min-width:0;min-height:0;position:relative;overflow:hidden; }
.preview-canvas :deep(canvas) { position:absolute;inset:0;display:block; }
.preview-actions { display:flex;justify-content:center;gap:8px;padding:10px; }
.preview-actions button { border:1px solid #bd9a65;border-radius:7px;background:#242a33;color:#f8e3b7;padding:8px 13px;cursor:pointer; }
.status { position:absolute;inset:45% 0 auto;text-align:center;color:#f6e6bf; }
@media(max-height:700px){.preview{height:240px}.preview-actions{padding:7px}.preview-actions button{padding:6px 10px}}
</style>
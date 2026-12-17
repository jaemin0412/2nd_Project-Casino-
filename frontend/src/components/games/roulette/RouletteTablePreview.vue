<template>
  <div class="table-preview" :class="{ 'is-focus': focusView }">
    <div ref="viewport" class="viewport">
      <p v-if="focusView && landedNumber !== null" class="focus-result" role="status">
        당첨 번호 <strong>{{ landedNumber }}</strong>
        <span v-if="result">{{ result.isWin ? '적중' : '미적중' }}</span>
      </p>
    </div>
    <p v-if="message" class="loading-message" role="status">{{ message }}</p>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { disposeRouletteScene } from '../../../three/games/roulette/createRouletteWheel.js';
import { createRouletteTable, WHEEL_X } from '../../../three/games/roulette/rouletteTable.js';
import { createRouletteDealer, createRouletteDealerPod, RELEASE_ANGLE, RELEASE_DURATION } from '../../../three/games/roulette/rouletteDealer.js';

import { makeLanding, sampleLanding } from '../../../three/games/roulette/rouletteLanding.js';

const props = defineProps({
  playing: Boolean,
  result: Object,
  winningNumber: { type: Number, default: null },
  sectors: { type: Array, required: true },
});

const emit = defineEmits(['landed', 'unavailable']);
const viewport = ref(null);
const message = ref('3D 휠 준비 중…');
const focusView = ref(false);
const landedNumber = ref(null);
const TRACK_RADIUS = 2.33;
const TRACK_HEIGHT = 0.205;
const HOLD_MS = 1500;

let renderer;
let scene;
let reflections;
let observer;
let resizeFrame;
let unmounted = false;

onMounted(() => {
  try {
    scene = new THREE.Scene();
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    viewport.value.appendChild(renderer.domElement);

    const studio = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(renderer);
    reflections = generator.fromScene(studio, 0.16);
    scene.environment = reflections.texture;
    scene.environmentIntensity = 0.85;
    studio.dispose();
    generator.dispose();

    scene.add(new THREE.HemisphereLight(0xffe9be, 0x241413, 0.9));
    const key = new THREE.DirectionalLight(0xffddb2, 2.1);
    key.position.set(-3.6, 7, 3);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
    const initialView = new THREE.Vector3(1.2, 3.65, 7.3);
    const spinView = new THREE.Vector3(2.05, 4.4, 6.1);
    const lookTarget = new THREE.Vector3(1.45, 0.18, -0.52);

    const { table, rotor } = createRouletteTable(props.sectors);
    const pod = createRouletteDealerPod();
    const animatePod = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scene.add(table, pod);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x10291f, roughness: 0.91 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.45;
    scene.add(floor);
    let dealer;
    createRouletteDealer().then((loaded) => {
      if (unmounted) {
        disposeRouletteScene(loaded.model);
        return;
      }
      dealer = loaded;
      scene.add(dealer.model);
      render();
    }).catch(() => {
      if (!unmounted) message.value = '딜러 모델을 불러오지 못했습니다.';
    });
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 32, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xfff6e4, roughness: 0.22, metalness: 0.04, clearcoat: 0.9,
      }),
    );
    ball.visible = false;
    scene.add(ball);

    let cameraMix = 0;
    let viewScale = 1;
    let renderWidth = 0;
    let renderHeight = 0;
    let ballAngle = 0;
    let lastTime = null;
    let motionTime = 0;
    let wasPlaying = false;
    let phase = 'waiting';
    let landing;
    let holdUntil = 0;
    let launchTime = 0;
    let dealerElapsed = 0;
    const launchGrip = new THREE.Vector3();

    function render() {
      camera.position.lerpVectors(initialView, spinView, cameraMix).multiplyScalar(viewScale);
      camera.lookAt(lookTarget);
      renderer.render(scene, camera);
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = viewport.value;
      if (!width || !height || (width === renderWidth && height === renderHeight)) return;
      renderWidth = width;
      renderHeight = height;
      camera.aspect = width / height;
      viewScale = Math.max(1, 1.18 / camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    }

    function placeBall(radius, height) {
      ball.position.set(WHEEL_X + Math.cos(ballAngle) * radius, height, Math.sin(ballAngle) * radius);
    }

    observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(resize);
    });
    observer.observe(viewport.value);
    resize();
    message.value = '';

    renderer.setAnimationLoop((time) => {
      const dt = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      motionTime += dt * 1000;
      if (animatePod) pod.rotation.y += dt * 0.25;

      if (props.playing && !wasPlaying) {
        phase = 'launching';
        launchTime = motionTime;
        focusView.value = true;
        landedNumber.value = null;
        ball.visible = false;
        ballAngle = RELEASE_ANGLE;
      }
      wasPlaying = props.playing;

      if (phase === 'launching') {
        const elapsed = (motionTime - launchTime) / 1000;
        const grip = dealer?.update('LAUNCH', elapsed, dt);
        if (!props.playing && props.winningNumber === null) {
          phase = 'waiting';
          ball.visible = false;
          focusView.value = false;
          render();
        } else if (elapsed >= RELEASE_DURATION) {
          placeBall(TRACK_RADIUS, TRACK_HEIGHT);
          ball.visible = true;
          phase = 'spinning';
        } else if (grip) {
          placeBall(TRACK_RADIUS, TRACK_HEIGHT);
          const towardRail = THREE.MathUtils.smoothstep(elapsed, RELEASE_DURATION * 0.72, RELEASE_DURATION);
          ball.position.lerpVectors(launchGrip.copy(grip), ball.position, towardRail);
          ball.position.y += Math.sin(towardRail * Math.PI) * 0.16;
          ball.visible = true;
        }
      } else {
        dealerElapsed += dt;
        if (dealerElapsed >= 1 / 24) {
          dealer?.update('WAITING', 0, dealerElapsed);
          dealerElapsed = 0;
          if (dealer || animatePod) render();
        }
      }

      if (phase === 'spinning') {
        const index = props.sectors.findIndex(({ num }) => num === props.winningNumber);
        if (index >= 0) {
          landing = makeLanding(
            index, props.sectors.length, props.winningNumber,
            motionTime, ballAngle, rotor.rotation.y,
          );
          phase = 'landing';
        } else if (props.playing) {
          rotor.rotation.y += dt * 1.5;
          ballAngle += dt * 5;
          placeBall(TRACK_RADIUS, TRACK_HEIGHT);
        } else {
          ball.visible = false;
          phase = 'waiting';
          focusView.value = false;
          render();
        }
      }

      if (phase === 'landing') {
        const frame = sampleLanding(landing, motionTime);
        rotor.rotation.y = frame.wheel;
        ballAngle = frame.angle;
        placeBall(frame.radius, frame.height);

        if (frame.done) {
          phase = 'landed';
          landedNumber.value = landing.number;
          emit('landed', landing.number);
          holdUntil = time + HOLD_MS;
          render();
        }
      }

      const zoom = phase === 'launching' || phase === 'spinning' || phase === 'landing' || time < holdUntil ? 1 : 0;
      const previousMix = cameraMix;
      cameraMix = THREE.MathUtils.lerp(cameraMix, zoom, 1 - Math.exp(-dt * 5));
      if (Math.abs(cameraMix - zoom) < 0.001) cameraMix = zoom;
      if (cameraMix !== previousMix || phase === 'launching' || phase === 'spinning' || phase === 'landing') render();
      if (phase === 'landed' && !zoom && cameraMix < 0.25) focusView.value = false;
    });
  } catch (error) {
    emit('unavailable');
    message.value = error.message || '3D 휠을 불러오지 못했습니다.';
  }
});

onBeforeUnmount(() => {
  unmounted = true;
  renderer?.setAnimationLoop(null);
  observer?.disconnect();
  cancelAnimationFrame(resizeFrame);
  if (scene) disposeRouletteScene(scene);
  reflections?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
.table-preview, .viewport {
  position: absolute;
  inset: 0;
}
.viewport :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}
.focus-result {
  position: absolute;
  z-index: 1;
  left: 50%;
  bottom: 8px;
  transform: translateX(-50%);
  margin: 0;
  padding: 8px 18px;
  border: 1px solid #b98b4a;
  border-radius: 8px;
  background: #101512eb;
  color: #fae4ae;
  white-space: nowrap;
}

.focus-result span { margin-left: 10px; }
.focus-result strong { margin-left: 8px; font-size: 1.45rem; }

.table-preview .loading-message {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  color: #f8dfa0;
  pointer-events: none;
}
</style>

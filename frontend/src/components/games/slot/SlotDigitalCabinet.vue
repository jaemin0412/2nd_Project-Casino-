<template>
  <div ref="viewport" class="digital-cabinet-scene" aria-hidden="true"></div>
</template>

<script setup>
import { bindRendererSettings } from '../../../settings/graphics.js';
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCabinetSet, cabinetPart, disposeCabinetMeshes, lightSlotCabinet } from '../../../three/games/slot/cabinetSet.js';

const props = defineProps({ gold: Boolean, active: Boolean });
const viewport = ref(null);
let dispose;

onMounted(() => {
  const host = viewport.value;
  const display = host.nextElementSibling;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.dataset.scene = 'slot-digital-3d';
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const accent = props.gold ? '#f2bd6a' : '#579dff';
  const set = buildCabinetSet(scene, accent, true);
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(environment, 0.12);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.68;
  environment.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  const distance = 6.05;
  camera.position.set(0, 0, distance);
  const frame = new THREE.Group();
  scene.add(frame);
  const body = new THREE.MeshPhysicalMaterial({
    color: props.gold ? 0x211015 : 0x0e1426, metalness: 0.42, roughness: 0.34,
    clearcoat: 0.92, clearcoatRoughness: 0.2,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: props.gold ? 0xaf7937 : 0x72839a, metalness: 0.80, roughness: 0.29,
  });
  const glow = new THREE.MeshStandardMaterial({ color: accent, emissive: accent });
  const chassis = cabinetPart(frame, body, 4.37, 1, 1.45, 0, 0, -0.70, 0.22);
  const bezel = cabinetPart(frame, metal, 4.20, 1, 0.25, 0, 0, -0.02, 0.11);
  const edges = [-2.10, 2.10].flatMap((x) => [
    cabinetPart(frame, metal, 0.108, 1, 0.10, x, 0, 0.12, 0.04),
    cabinetPart(frame, glow, 0.022, 1, 0.026, x, 0, 0.18, 0.012),
  ]);
  const console = new THREE.Group();
  frame.add(console);
  cabinetPart(console, body, 4.04, 0.42, 1.42, 0, 0.10, 0.12, 0.13);
  cabinetPart(console, metal, 4.07, 0.062, 1.37, 0, 0.30, 0.11, 0.022);
  cabinetPart(console, body, 3.83, 0.049, 1.20, 0, 0.332, 0.12, 0.018);
  cabinetPart(console, glow, 3.56, 0.022, 0.03, 0, 0.19, 0.826, 0.012);
  cabinetPart(console, body, 3.23, 0.68, 0.98, 0, -0.45, -0.35, 0.1);
  cabinetPart(console, metal, 3.42, 0.09, 1.22, 0, -0.78, -0.29);
  cabinetPart(console, metal, 0.83, 0.09, 0.075, 0, -0.26, 0.17, 0.026);
  cabinetPart(console, body, 0.72, 0.035, 0.08, 0, -0.259, 0.196, 0.016);
  const shadow = lightSlotCabinet(scene, renderer, frame);
  let released = false;

  function render() {
    if (released) return;
    const view = host.getBoundingClientRect();
    const screen = display.getBoundingClientRect();
    if (!view.width || !view.height || !screen.width || !screen.height) return;
    const screenWidth = 3.78;
    const screenHeight = screenWidth * screen.height / screen.width;
    chassis.scale.y = screenHeight + 0.34;
    bezel.scale.y = screenHeight + 0.29;
    for (const edge of edges) edge.scale.y = screenHeight + 0.10;
    console.position.y = -screenHeight / 2 - 0.44;
    glow.emissiveIntensity = props.active ? 2.8 : 1.15;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(screenWidth * view.height / screen.width / (2 * distance)));
    camera.setViewOffset(view.width, view.height,
      view.width / 2 - (screen.left - view.left + screen.width / 2),
      view.height / 2 - (screen.top - view.top + screen.height / 2), view.width, view.height);
    renderer.setSize(view.width, view.height, false);
    renderer.render(scene, camera);
  }

  const observer = new ResizeObserver(render);
  observer.observe(host);
  observer.observe(display);
  const stopWatching = watch(() => props.active, render, { flush: 'post' });
  const stopGraphics = bindRendererSettings(renderer, renderer.getPixelRatio(), null, null, render);
  void set.ready.then(render, () => {});
  function onContextLost(event) {
    event.preventDefault();
    cleanup();
  }
  function cleanup() {
    released = true;
    observer.disconnect();
    stopWatching();
    stopGraphics();
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    set.detachAttendant();
    disposeCabinetMeshes(scene);
    reflections.dispose();
    shadow.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    dispose = undefined;
  }
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  dispose = cleanup;
});

onBeforeUnmount(() => dispose?.());
</script>

<style scoped>
.digital-cabinet-scene { position: absolute; inset: 0; pointer-events: none; }
.digital-cabinet-scene :deep(canvas) { display: block; width: 100%; height: 100%; }
</style>

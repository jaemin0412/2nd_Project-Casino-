import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

let sharedMicroBumpTex = null;

function getMicroBumpTexture() {
  if (sharedMicroBumpTex) return sharedMicroBumpTex;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const v = 110 + Math.floor(Math.random() * 36);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  sharedMicroBumpTex = tex;
  return tex;
}

export function createPostProcessing(renderer, scene, camera, width, height) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.16,
    0.28,
    0.98
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    resize(w, h) {
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    },
    dispose() {
      composer.dispose();
    },
  };
}

export function enhanceRoomGraphics(roomGroup, renderer) {
  if (!roomGroup || !renderer) return;

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
  const microBump = getMicroBumpTexture();

  roomGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

    mats.forEach((mat) => {
      if (mat.map) {
        mat.map.anisotropy = maxAnisotropy;
        mat.map.needsUpdate = true;
      }

      if (
        mat.isMeshStandardMaterial &&
        !mat.bumpMap &&
        !mat.normalMap &&
        mat.roughness >= 0.45 &&
        !obj.userData?.isCachedModel
      ) {
        mat.bumpMap = microBump;
        mat.bumpScale = 0.015;
        mat.needsUpdate = true;
      }
    });
  });
}
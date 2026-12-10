import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

let sharedMicroBumpTex = null;

/**
 * 바닥·벽·석재용 경량 프로시저럴 미세 노이즈 범프 맵 (1회 생성 후 공유)
 */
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

/**
 * 1. 네온·샹들리에·LED 아치 빛 번짐(UnrealBloomPass) 후처리 파이프라인 생성
 */
export function createPostProcessing(renderer, scene, camera, width, height) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // strength: 빛 번짐 강도, radius: 번짐 반경, threshold: 빛나기 시작하는 밝기 기준
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.16, // 은은하고 고급스러운 글로우 (과하면 0.22로 낮추세요)
    0.28,
    0.98
  );
  composer.addPass(bloomPass);

  // ACESFilmic 톤매핑 & sRGB 색감 보존용 최종 출력 패스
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

/**
 * 2. 방 안의 모든 텍스처 선명도(Anisotropy) 최대화 + 표면 미세 요철(BumpMap) 자동 적용
 */
export function enhanceRoomGraphics(roomGroup, renderer) {
  if (!roomGroup || !renderer) return;

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
  const microBump = getMicroBumpTexture();

  roomGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

    mats.forEach((mat) => {
      // 모든 텍스처(카펫, 간판, 배너, GLB)의 원거리 뭉개짐 방지
      if (mat.map) {
        mat.map.anisotropy = maxAnisotropy;
        mat.map.needsUpdate = true;
      }

      // 기본 재질(MeshStandardMaterial) 중 범프/노멀 맵이 없는 벽·바닥·석재에 미세 요철 추가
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
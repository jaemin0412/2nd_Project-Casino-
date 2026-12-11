import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { attachNpcMotion } from './npcMotion.js';

const gltfLoader = new GLTFLoader();
const fbxLoader = new FBXLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.setMeshoptDecoder(MeshoptDecoder); // gltfLoader에 직접 연결

// 방 전환 시 중복 다운로드를 방지하는 전역 GLB 캐시 & FBX 클립 캐시
const modelCache = new Map();
const fbxClipCache = new Map();
let cacheGeneration = 0;

function disposeModel(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  root.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    for (const material of node.material ? (Array.isArray(node.material) ? node.material : [node.material]) : []) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) textures.add(value);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => {
    t.dispose();
    t.source?.data?.close?.();
  });
}

export function clearRoomModelCache() {
  cacheGeneration++;
  for (const model of modelCache.values()) disposeModel(model);
  modelCache.clear();
}

const loadSingleModel = (file) => {
  if (modelCache.has(file)) {
    return Promise.resolve(modelCache.get(file));
  }

  const generation = cacheGeneration;
  return new Promise((resolve) => {
    const safeUrl = `/models/${file.split('/').map(encodeURIComponent).join('/')}`;
    gltfLoader.load(
      safeUrl,
      (gltf) => {
        if (generation !== cacheGeneration) {
          disposeModel(gltf.scene);
          resolve(null);
          return;
        }
        gltf.scene.animations = gltf.animations || [];
        modelCache.set(file, gltf.scene);
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        console.warn(`[modelLoader] 모델 로드 실패: ${file} (${safeUrl})`, err);
        resolve(null);
      }
    );
  });
};

const loadFbxClip = (file) => {
  if (fbxClipCache.has(file)) {
    return Promise.resolve(fbxClipCache.get(file));
  }

  return new Promise((resolve) => {
    const safeUrl = `/models/${encodeURIComponent(file)}`;
    fbxLoader.load(
      safeUrl,
      (fbx) => {
        const clip = fbx.animations?.find((c) => c.tracks?.length > 0) || null;
        fbxClipCache.set(file, clip);
        resolve(clip);
      },
      undefined,
      (err) => {
        console.warn(`[modelLoader] FBX 댄스 로드 실패: ${file}`, err);
        fbxClipCache.set(file, null);
        resolve(null);
      }
    );
  });
};

/**
 * NPC 댄스 연결 (뼈대 있으면 FBX 재생, 정적 GLB면 리듬 댄스 폴백)
 */
function attachNpcDance(instance, animCfg = {}) {
  let firstMesh = null;
  let skinnedMesh = null;
  instance.traverse((node) => {
    if (!firstMesh && node.isMesh) firstMesh = node;
    if (!skinnedMesh && node.isSkinnedMesh) skinnedMesh = node;
  });
  if (!firstMesh) return;

  const baseY = instance.position.y;
  const baseRotY = instance.rotation.y;
  const phase = Math.random() * Math.PI * 2;
  let mixer = null;
  let useFallback = !skinnedMesh || !animCfg.fbx;
  let lastTime = performance.now();

  if (skinnedMesh && animCfg.fbx) {
    loadFbxClip(animCfg.fbx).then((clip) => {
      if (clip) {
        mixer = new THREE.AnimationMixer(instance);
        mixer.clipAction(clip).play();
        useFallback = false;
      } else {
        useFallback = true;
      }
    });
  }

  const prevBeforeRender = firstMesh.onBeforeRender;
  firstMesh.onBeforeRender = function (...args) {
    if (typeof prevBeforeRender === 'function') {
      prevBeforeRender.apply(this, args);
    }
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    // 그림자 패스 등 같은 프레임 중복 갱신 방지
    if (dt < 0.004) return;
    lastTime = now;

    if (mixer) {
      mixer.update(dt);
    } else if (useFallback) {
      const t = now * 0.0052 + phase;
      instance.position.y = baseY + Math.abs(Math.sin(t)) * 0.08;
      instance.rotation.z = Math.sin(t * 0.5) * 0.065;
      instance.rotation.y = baseRotY + Math.sin(t * 0.5) * 0.22;
    }
  };
}

/**
 * 방 설정의 models 배열을 로드해 targetGroup에 정규화 배치
 */
export const loadRoomModels = async (targetGroup, modelConfigs = [], onProgress) => {
  if (!modelConfigs.length) {
    onProgress?.(100);
    return;
  }

  const uniqueFiles = [...new Set(modelConfigs.map((c) => c.file))];
  let completed = 0;

  await Promise.all(
    uniqueFiles.map(async (file) => {
      await loadSingleModel(file);
      completed++;
      onProgress?.(Math.round((completed / uniqueFiles.length) * 100));
    })
  );

  for (const cfg of modelConfigs) {
    const baseModel = modelCache.get(cfg.file);
    if (!baseModel) continue;

    let skinned = false;
    baseModel.traverse((node) => {
      if (node.isSkinnedMesh) skinned = true;
    });
    const instance = skinned ? cloneSkeleton(baseModel) : baseModel.clone();
    // 방 해제 시 캐시된 공유 지오메트리/재질이 dispose되지 않도록 표시
    instance.userData.isCachedModel = true;

    // NPC 모델 표시 (동적 원형 충돌 판정용)
    if (cfg.anim || /웨이터|여직원|바텐더|레이싱모델|가수|피아노|비키니|라이프가드|수영장가드|수영장직원/.test(cfg.file)) {
      instance.userData.isNpc = true;
    }

    instance.rotation.y = cfg.rotY || 0;

    instance.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(instance);
    const rawSize = rawBox.getSize(new THREE.Vector3());

    if (cfg.targetMaxDim) {
      const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
      if (maxDim > 0) instance.scale.setScalar(cfg.targetMaxDim / maxDim);
    } else if (cfg.targetHeight && rawSize.y > 0) {
      instance.scale.setScalar(cfg.targetHeight / rawSize.y);
    } else if (cfg.scale) {
      instance.scale.setScalar(cfg.scale);
    }

    instance.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(instance);
    const center = box.getCenter(new THREE.Vector3());

    instance.position.x += cfg.pos[0] - center.x;
    instance.position.z += cfg.pos[2] - center.z;

    if (cfg.snapBottomY !== undefined) {
      instance.position.y += cfg.snapBottomY - box.min.y;
    } else if (cfg.snapTopY !== undefined) {
      instance.position.y += cfg.snapTopY - box.max.y;
    } else {
      instance.position.y += cfg.pos[1] - center.y;
    }

    instance.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = !cfg.noCastShadow;
        child.receiveShadow = true;
      }
    });

    // NPC 자동 움직임 연결 (dance는 FBX/폴백 처리, 나머지는 기존 npcMotion 사용)
    if (cfg.anim?.type === 'dance') {
      attachNpcDance(instance, cfg.anim);
    } else if (cfg.anim) {
      attachNpcMotion(instance, cfg.anim);
    }

    targetGroup.add(instance);
  }
};
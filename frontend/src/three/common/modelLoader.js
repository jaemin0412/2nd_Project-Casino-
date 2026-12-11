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
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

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
  const isFbx = file.toLowerCase().endsWith('.fbx');
  const loader = isFbx ? fbxLoader : gltfLoader;

  return new Promise((resolve) => {
    const safeUrl = `/models/${file.split('/').map(encodeURIComponent).join('/')}`;
    loader.load(
      safeUrl,
      (asset) => {
        const root = isFbx ? asset : asset.scene;
        if (generation !== cacheGeneration) {
          disposeModel(root);
          resolve(null);
          return;
        }
        root.animations = asset.animations || root.animations || [];
        modelCache.set(file, root);
        resolve(root);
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
  if (!file) return Promise.resolve(null);
  if (fbxClipCache.has(file)) {
    return Promise.resolve(fbxClipCache.get(file));
  }

  return new Promise((resolve) => {
    const safeUrl = `/models/${file.split('/').map(encodeURIComponent).join('/')}`;
    fbxLoader.load(
      safeUrl,
      (fbx) => {
        const clip = fbx.animations?.find((c) => c.tracks?.length > 0) || null;
        fbxClipCache.set(file, clip);
        resolve(clip);
      },
      undefined,
      (err) => {
        console.warn(`[modelLoader] FBX 댄스 로드 실패: ${file} (${safeUrl})`, err);
        fbxClipCache.set(file, null);
        resolve(null);
      }
    );
  });
};

function normalizeClipTracksForTarget(clip, root) {
  if (!clip) return null;

  const boneNames = new Set();
  root.traverse((obj) => {
    if (obj.isBone || obj.type === 'Bone' || obj.isSkinnedMesh) {
      if (obj.name) boneNames.add(obj.name);
    }
  });
  if (!boneNames.size) return null;

  const clonedClip = clip.clone();
  clonedClip.tracks = clonedClip.tracks
    .map((track) => {
      const dotIdx = track.name.indexOf('.');
      if (dotIdx === -1) return null;

      const rawNode = track.name.slice(0, dotIdx);
      const prop = track.name.slice(dotIdx);

      if (boneNames.has(rawNode)) return track;

      const noColon = rawNode.replace(/^mixamorig:/, 'mixamorig');
      if (boneNames.has(noColon)) {
        track.name = `${noColon}${prop}`;
        return track;
      }

      const withColon = rawNode.replace(/^mixamorig(?!:)/, 'mixamorig:');
      if (boneNames.has(withColon)) {
        track.name = `${withColon}${prop}`;
        return track;
      }

      const shortName = rawNode.replace(/^mixamorig:?/, '');
      const matched = [...boneNames].find((b) => b.endsWith(shortName));
      if (matched) {
        track.name = `${matched}${prop}`;
        return track;
      }

      return null;
    })
    .filter(Boolean);

  return clonedClip.tracks.length > 0 ? clonedClip : null;
}

/**
 * NPC 댄스 연결:
<<<<<<< Updated upstream
 * 1) 내장 GLB 애니메이션이 있으면 우선 재생
 * 2) SkinnedMesh + FBX 본 매칭 성공 시 실제 FBX 모션 재생
 * 3) 정적 GLB이거나 본 매칭이 안 되면 리듬 댄스 폴백 실행
=======
 * 1) SkinnedMesh + FBX 본 매칭 성공 시 실제 FBX 모션 재생
 * 2) 정적 GLB이거나 본 매칭이 안 되면 눈에 띄는 리듬 댄스 폴백 실행
>>>>>>> Stashed changes
 */
function attachNpcDance(instance, animCfg = {}, fallbackAnimFile = null) {
  let firstMesh = null;
  let skinnedMesh = null;
  instance.traverse((node) => {
    if (!firstMesh && node.isMesh) firstMesh = node;
    if (!skinnedMesh && node.isSkinnedMesh) skinnedMesh = node;
  });
  if (!firstMesh) return;

  const targetFbx =
    typeof animCfg === 'string'
      ? animCfg
      : animCfg.fbx || animCfg.file || fallbackAnimFile || null;

  const baseY = instance.position.y;
  const baseRotY = instance.rotation.y;
  const phase = Math.random() * Math.PI * 2;

  let mixer = null;
  let hasValidClip = false;
  let lastTime = performance.now();

  // 내장 GLB 애니메이션이 있는 경우 우선 활용
  if (skinnedMesh && instance.animations?.length > 0) {
    const builtInClip = instance.animations.find((c) => c.tracks?.length > 0);
    if (builtInClip) {
      mixer = new THREE.AnimationMixer(instance);
<<<<<<< Updated upstream
      const action = mixer.clipAction(builtInClip);
      if (animCfg?.loop === false) {
        action.setLoop(THREE.LoopOnce);
        action.clampWhenFinished = true;
      }
      action.play();
=======
      mixer.clipAction(builtInClip).play();
>>>>>>> Stashed changes
      hasValidClip = true;
    }
  }

  // FBX 댄스 클립 시도
  if (!hasValidClip && skinnedMesh && targetFbx) {
    loadFbxClip(targetFbx).then((rawClip) => {
      const validClip = normalizeClipTracksForTarget(rawClip, instance);
      if (validClip) {
        mixer = new THREE.AnimationMixer(instance);
        const action = mixer.clipAction(validClip);
        if (animCfg?.loop === false) {
          action.setLoop(THREE.LoopOnce);
          action.clampWhenFinished = true;
        }
        action.play();
        hasValidClip = true;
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
    if (dt < 0.004) return;
    lastTime = now;

    if (hasValidClip && mixer) {
      mixer.update(dt);
    } else {
      // 정적 GLB 폴백: 리듬 바운스 + 그루브 회전 + 좌우 스웨이
      const t = now * 0.0065 + phase;
      instance.position.y = baseY + Math.abs(Math.sin(t * 1.4)) * 0.14;
      instance.rotation.z = Math.sin(t) * 0.11;
      instance.rotation.x = Math.sin(t * 1.4) * 0.05;
      instance.rotation.y = baseRotY + Math.sin(t * 0.7) * 0.35;
    }
  };
}
// modelLoader.js 내부에 추가할 쇼걸 머티리얼 스타일링 헬퍼
function applyShowgirlPalette(root, cfg = {}) {
  const isShowgirl =
    cfg.showgirlStyle ||
    /백댄서|댄서/.test(cfg.file || '');
  if (!isShowgirl) return;

  const showgirlMat = new THREE.MeshStandardMaterial({
    color: 0xf5c84c,        // 골드 쇼걸 톤
    emissive: 0x3b2806,     // 어두운 무대에서도 묻히지 않도록 은은한 골드 발광
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.55,
  });

  root.traverse((node) => {
    if (!node.isMesh) return;
    const clonedMat = showgirlMat.clone();
    if (node.isSkinnedMesh) {
      clonedMat.skinning = true;
    }
    node.material = clonedMat;
    node.material.needsUpdate = true;
  });
}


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
    instance.animations = baseModel.animations || [];
    instance.userData.isCachedModel = true;

    if (
      cfg.anim ||
      cfg.animFile ||
      /웨이터|여직원|바텐더|레이싱모델|가수|피아노|비키니|라이프가드|수영장가드|수영장직원|댄서/.test(cfg.file)
    ) {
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
        child.frustumCulled = false;
      }
    });
     applyShowgirlPalette(instance, cfg);  

<<<<<<< Updated upstream
=======

>>>>>>> Stashed changes
    if (cfg.anim?.type === 'dance' || cfg.anim?.type === 'fbx' || cfg.animFile) {
      attachNpcDance(instance, cfg.anim || {}, cfg.animFile);
    } else if (cfg.anim) {
      attachNpcMotion(instance, cfg.anim);
    } else if (skinned && instance.animations.length > 0) {
      attachNpcDance(instance, {});
    }

    targetGroup.add(instance);
  }
};
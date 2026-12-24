import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { attachNpcMotion } from './npcMotion.js';
import { splitClassicSlotLevers } from '../rooms/slot/classicLever.js';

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
        if (file === '슬롯 머신.glb') splitClassicSlotLevers(root);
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

  if (skinnedMesh && instance.animations?.length > 0) {
    const builtInClip = instance.animations.find((c) => c.tracks?.length > 0);
    if (builtInClip) {
      mixer = new THREE.AnimationMixer(instance);
      const action = mixer.clipAction(builtInClip);
      if (animCfg?.loop === false) {
        action.setLoop(THREE.LoopOnce);
        action.clampWhenFinished = true;
      }
      action.play();
      hasValidClip = true;
    }
  }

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
  firstMesh.onBeforeRender = function (renderer, scene, camera, ...rest) {
    if (typeof prevBeforeRender === 'function') {
      prevBeforeRender.call(this, renderer, scene, camera, ...rest);
    }
    const now = performance.now();
    const rawDt = (now - lastTime) / 1000;
    if (rawDt < 0.008) return;

    // 카메라에서 20m 이상 떨어진 원거리 NPC는 갱신 간격을 넓혀 스키닝/행렬 부하 완화
    if (camera) {
      const dx = camera.position.x - instance.position.x;
      const dz = camera.position.z - instance.position.z;
      if (dx * dx + dz * dz > 400 && rawDt < 0.045) return;
    }

    const dt = Math.min(0.08, rawDt);
    lastTime = now;

    if (hasValidClip && mixer) {
      mixer.update(dt);
    } else {
      const t = now * 0.0065 + phase;
      instance.position.y = baseY + Math.abs(Math.sin(t * 1.4)) * 0.14;
      instance.rotation.z = Math.sin(t) * 0.11;
      instance.rotation.x = Math.sin(t * 1.4) * 0.05;
      instance.rotation.y = baseRotY + Math.sin(t * 0.7) * 0.35;
    }
  };
}

function applyMeshMaterialTweaks(child, file, noCastShadow) {
  child.castShadow = !noCastShadow;
  child.receiveShadow = true;
  child.frustumCulled = true;
  if (child.isSkinnedMesh && child.geometry && !child.geometry.boundingSphere) {
    child.geometry.computeBoundingSphere();
  }

  if (/공연장마이크|마이크|악보|music|stand/i.test(file)) {
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((m) => {
      if (!m) return;
      if (m.emissive) {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
      if (typeof m.roughness === 'number') {
        m.roughness = Math.max(m.roughness, 0.72);
      }
      if (typeof m.metalness === 'number') {
        m.metalness = Math.min(m.metalness, 0.25);
      }
      m.needsUpdate = true;
    });
  }
}

function flushStaticInstances(targetGroup, staticEntries) {
  if (!staticEntries.length) return;

  const buckets = new Map();

  for (const { instance, file, noCastShadow } of staticEntries) {
    instance.updateMatrixWorld(true);
    instance.traverse((child) => {
      if (!child.isMesh || !child.geometry || !child.material) return;
      applyMeshMaterialTweaks(child, file, noCastShadow);

      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat, idx) => {
        if (!mat) return;
        const key = `${child.geometry.uuid}_${mat.uuid}_${idx}_${noCastShadow ? 1 : 0}`;
        if (!buckets.has(key)) {
          buckets.set(key, {
            geometry: child.geometry,
            material: mat,
            file,
            sourceNodeName: child.name,
            noCastShadow,
            matrices: [],
          });
        }
        buckets.get(key).matrices.push(child.matrixWorld.clone());
      });
    });
  }

  for (const bucket of buckets.values()) {
    const count = bucket.matrices.length;
    const instMesh = new THREE.InstancedMesh(bucket.geometry, bucket.material, count);
    instMesh.name = 'static-instanced-mesh';
    instMesh.userData.sourceModelFile = bucket.file;
    instMesh.userData.sourceNodeName = bucket.sourceNodeName;
    instMesh.castShadow = !bucket.noCastShadow;
    instMesh.receiveShadow = true;
    instMesh.frustumCulled = true;
    instMesh.userData.isCachedModel = true;
    instMesh.userData.isInstancedBatch = true;

    for (let i = 0; i < count; i++) {
      instMesh.setMatrixAt(i, bucket.matrices[i]);
    }
    instMesh.instanceMatrix.needsUpdate = true;
    instMesh.computeBoundingSphere();
    targetGroup.add(instMesh);
  }
}

export const loadRoomModels = async (targetGroup, modelConfigs = [], onProgress) => {
  const validConfigs = modelConfigs.filter(
    (c) => c && typeof c.file === 'string' && c.file.length > 0
  );
  if (!validConfigs.length) {
    onProgress?.(100);
    return;
  }

  const uniqueFiles = [...new Set(validConfigs.map((c) => c.file))];
  let completed = 0;

  await Promise.all(
    uniqueFiles.map(async (file) => {
      await loadSingleModel(file);
      completed++;
      onProgress?.(Math.round((completed / uniqueFiles.length) * 100));
    })
  );

  const staticEntries = [];

  for (const cfg of validConfigs) {
    const baseModel = modelCache.get(cfg.file);
    if (!baseModel) continue;

    let skinned = false;
    baseModel.traverse((node) => {
      if (node.isSkinnedMesh) skinned = true;
    });

    const isNpc = Boolean(
      cfg.anim ||
        cfg.animFile ||
        /웨이터|여직원|바텐더|레이싱모델|가수|피아노|비키니|라이프가드|수영장가드|수영장직원|댄서/.test(cfg.file)
    );

    const instance = skinned ? cloneSkeleton(baseModel) : baseModel.clone();
    instance.animations = baseModel.animations || [];
    instance.userData.isCachedModel = true;
    instance.userData.sourceModelFile = cfg.file;
    if (cfg.optionalDecoration) instance.userData.optionalDecoration = true;
    if (isNpc) instance.userData.isNpc = true;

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

    const canInstance = !skinned && !isNpc && !cfg.optionalDecoration && (!instance.animations || instance.animations.length === 0);
    if (canInstance) {
      staticEntries.push({
        instance,
        file: cfg.file,
        noCastShadow: Boolean(cfg.noCastShadow),
      });
      continue;
    }

    instance.traverse((child) => {
      if (child.isMesh) {
        applyMeshMaterialTweaks(child, cfg.file, Boolean(cfg.noCastShadow));
      }
    });

    if (cfg.anim?.type === 'dance' || cfg.anim?.type === 'fbx' || cfg.animFile) {
      attachNpcDance(instance, cfg.anim || {}, cfg.animFile);
    } else if (cfg.anim) {
      attachNpcMotion(instance, cfg.anim);
    } else if (skinned && instance.animations.length > 0) {
      attachNpcDance(instance, {});
    }

    targetGroup.add(instance);
  }

  flushStaticInstances(targetGroup, staticEntries);
};

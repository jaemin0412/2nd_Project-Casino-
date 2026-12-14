import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

const MODEL_BASE_PATH = '/models';
const CHARACTER_FILE = '캐릭터.fbx';

const MODEL_YAW_OFFSET = Math.PI;

// 대기/걷기 시 팔을 몸 옆으로 내리는 각도 (T-포즈 수평 팔 -> 자연스러운 하강)
const IDLE_ARM_DOWN_DEG = 60;
const IDLE_FOREARM_BEND_DEG = 10;

// 걷기 모션 강도 (0 = 정자세, 1 = Mixamo 원본 회전폭 100%)
const WALK_MOTION_SCALE = {
  hips: 0.2,
  spine: 0.3,
  upLeg: 0.5,
  leg: 0.5,
  foot: 0.55,
  arm: 0.85,
};

const RUN_MOTION_SCALE = {
  hips: 0.5,
  spine: 0.6,
  upLeg: 0.85,
  leg: 0.8,
  foot: 0.8,
  arm: 0.95,
};

const WORLD_X = new THREE.Vector3(1, 0, 0);
const WORLD_Z = new THREE.Vector3(0, 0, 1);

function normalizeBoneKey(name = '') {
  const leaf = name
    .replace(/^\.bones\[(.+)\]$/i, '$1')
    .split(/[\/|]/)
    .pop();
  return leaf
    .replace(/^mixamorig\d*:?/i, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
}

function findSkinnedMesh(root) {
  let found = null;
  root.traverse((obj) => {
    if (!found && obj.isSkinnedMesh && obj.skeleton) {
      found = obj;
    }
  });
  return found;
}

function getScaleForBone(boneKey, motionScale) {
  if (!motionScale) return 1;
  if (boneKey === 'hips') return motionScale.hips ?? 1;
  if (boneKey === 'spine' || boneKey === 'spine1' || boneKey === 'spine2') {
    return motionScale.spine ?? 1;
  }
  if (boneKey === 'leftupleg' || boneKey === 'rightupleg') return motionScale.upLeg ?? 1;
  if (boneKey === 'leftleg' || boneKey === 'rightleg') return motionScale.leg ?? 1;
  if (boneKey === 'leftfoot' || boneKey === 'rightfoot') return motionScale.foot ?? 1;
  if (boneKey === 'leftarm' || boneKey === 'rightarm') return motionScale.arm ?? 1;
  return 1;
}

// T-포즈 기준으로 팔을 자연스럽게 내린 정자세 대기(Idle) 클립 생성
function createStandingIdleClip(targetSkinnedMesh, restPose) {
  if (!targetSkinnedMesh?.skeleton) return null;

  const bones = targetSkinnedMesh.skeleton.bones;
  const hipBone = bones.find((b) => normalizeBoneKey(b.name) === 'hips');
  if (!hipBone) return null;

  const hipPos = new THREE.Vector3();
  hipBone.getWorldPosition(hipPos);

  const degToRad = THREE.MathUtils.DEG2RAD;
  const bonePos = new THREE.Vector3();
  const parentWorldQuat = new THREE.Quaternion();
  const invParentQuat = new THREE.Quaternion();
  const localAxisZ = new THREE.Vector3();
  const localAxisX = new THREE.Vector3();
  const deltaQuat = new THREE.Quaternion();
  const q0 = new THREE.Quaternion();
  const q1 = new THREE.Quaternion();

  const tracks = [];

  for (const bone of bones) {
    const rest = restPose.get(bone);
    if (!rest || !bone.parent) continue;

    const key = normalizeBoneKey(bone.name);
    q0.copy(rest.quaternion);
    q1.copy(rest.quaternion);

    bone.parent.getWorldQuaternion(parentWorldQuat);
    invParentQuat.copy(parentWorldQuat).invert();

    if (key === 'leftarm' || key === 'rightarm') {
      bone.getWorldPosition(bonePos);
      const sideSign = bonePos.x >= hipPos.x ? 1 : -1;
      localAxisZ.copy(WORLD_Z).applyQuaternion(invParentQuat).normalize();

      deltaQuat.setFromAxisAngle(localAxisZ, -sideSign * IDLE_ARM_DOWN_DEG * degToRad);
      q0.premultiply(deltaQuat).normalize();

      deltaQuat.setFromAxisAngle(
        localAxisZ,
        -sideSign * (IDLE_ARM_DOWN_DEG - 1.5) * degToRad
      );
      q1.premultiply(deltaQuat).normalize();
    } else if (key === 'leftforearm' || key === 'rightforearm') {
      localAxisX.copy(WORLD_X).applyQuaternion(invParentQuat).normalize();
      deltaQuat.setFromAxisAngle(localAxisX, -IDLE_FOREARM_BEND_DEG * degToRad);
      q0.premultiply(deltaQuat).normalize();
      q1.copy(q0);
    } else if (key === 'spine1') {
      localAxisX.copy(WORLD_X).applyQuaternion(invParentQuat).normalize();
      deltaQuat.setFromAxisAngle(localAxisX, -1.2 * degToRad);
      q1.premultiply(deltaQuat).normalize();
    }

    tracks.push(
      new THREE.QuaternionKeyframeTrack(
        `.bones[${bone.name}].quaternion`,
        [0, 1.4, 2.8],
        [
          q0.x, q0.y, q0.z, q0.w,
          q1.x, q1.y, q1.z, q1.w,
          q0.x, q0.y, q0.z, q0.w,
        ]
      )
    );
  }

  return new THREE.AnimationClip('idle', 2.8, tracks);
}

// Mixamo T-포즈 대비 회전 변화량(Delta)을 추출해 캐릭터의 T-포즈에 직접 적용
function retargetFromRestDelta(
  sourceClip,
  sourceRoot,
  targetSkinnedMesh,
  restPose,
  motionScale = null
) {
  if (!sourceRoot || !targetSkinnedMesh?.skeleton) return null;

  const sourceSkinnedMesh = findSkinnedMesh(sourceRoot);
  sourceSkinnedMesh?.skeleton?.pose();
  sourceRoot.updateMatrixWorld(true);

  const sourceRestData = new Map();
  sourceRoot.traverse((sBone) => {
    if (!sBone.isBone || !sBone.parent) return;
    const key = normalizeBoneKey(sBone.name);
    if (sourceRestData.has(key)) return;

    const parentRestWorld = new THREE.Quaternion();
    const boneRestWorld = new THREE.Quaternion();
    sBone.parent.getWorldQuaternion(parentRestWorld);
    sBone.getWorldQuaternion(boneRestWorld);

    sourceRestData.set(key, {
      parentRestWorld,
      invBoneRestWorld: boneRestWorld.clone().invert(),
    });
  });

  const targetBoneByKey = new Map();
  for (const tBone of targetSkinnedMesh.skeleton.bones) {
    targetBoneByKey.set(normalizeBoneKey(tBone.name), tBone);
  }

  const tracks = [];
  const srcLocalQuat = new THREE.Quaternion();
  const srcWorldQuat = new THREE.Quaternion();
  const worldDeltaQuat = new THREE.Quaternion();
  const tgtWorldQuat = new THREE.Quaternion();
  const tgtLocalQuat = new THREE.Quaternion();
  const scaledLocalQuat = new THREE.Quaternion();

  for (const track of sourceClip.tracks) {
    if (!track.name.endsWith('.quaternion')) continue;

    const rawBoneName = track.name.slice(0, -'.quaternion'.length);
    const key = normalizeBoneKey(rawBoneName);
    const srcRest = sourceRestData.get(key);
    const tgtBone = targetBoneByKey.get(key);
    const tgtRest = tgtBone ? restPose.get(tgtBone) : null;

    if (!srcRest || !tgtBone || !tgtRest || !tgtBone.parent) continue;

    const tgtParentRestWorld = new THREE.Quaternion();
    const tgtBoneRestWorld = new THREE.Quaternion();
    tgtBone.parent.getWorldQuaternion(tgtParentRestWorld);
    tgtBone.getWorldQuaternion(tgtBoneRestWorld);
    const invTgtParentRestWorld = tgtParentRestWorld.clone().invert();

    const scale = getScaleForBone(key, motionScale);
    const srcValues = track.values;
    const outValues = new Float32Array(srcValues.length);

    let hasNaN = false;
    for (let i = 0; i < srcValues.length; i += 4) {
      if (
        !Number.isFinite(srcValues[i]) ||
        !Number.isFinite(srcValues[i + 1]) ||
        !Number.isFinite(srcValues[i + 2]) ||
        !Number.isFinite(srcValues[i + 3])
      ) {
        hasNaN = true;
        break;
      }

      srcLocalQuat
        .set(srcValues[i], srcValues[i + 1], srcValues[i + 2], srcValues[i + 3])
        .normalize();
      srcWorldQuat.copy(srcRest.parentRestWorld).multiply(srcLocalQuat);
      worldDeltaQuat.copy(srcWorldQuat).multiply(srcRest.invBoneRestWorld).normalize();

      tgtWorldQuat.copy(worldDeltaQuat).multiply(tgtBoneRestWorld);
      tgtLocalQuat.copy(invTgtParentRestWorld).multiply(tgtWorldQuat).normalize();

      if (scale < 1) {
        scaledLocalQuat.copy(tgtRest.quaternion).slerp(tgtLocalQuat, scale).normalize();
      } else {
        scaledLocalQuat.copy(tgtLocalQuat);
      }

      outValues[i] = scaledLocalQuat.x;
      outValues[i + 1] = scaledLocalQuat.y;
      outValues[i + 2] = scaledLocalQuat.z;
      outValues[i + 3] = scaledLocalQuat.w;
    }

    if (!hasNaN) {
      tracks.push(
        new THREE.QuaternionKeyframeTrack(
          `.bones[${tgtBone.name}].quaternion`,
          track.times.slice(),
          outValues
        )
      );
    }
  }

  return new THREE.AnimationClip(sourceClip.name, sourceClip.duration, tracks);
}

function lerpAngle(current, target, alpha) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function createPlayerAvatarController({ scene }) {
  const playerRoot = new THREE.Group();
  playerRoot.name = 'player-avatar-root';
  scene.add(playerRoot);

  const modelPivot = new THREE.Group();
  modelPivot.name = 'player-model-pivot';
  playerRoot.add(modelPivot);

  let avatarRoot = null;
  let targetSkinnedMesh = null;
  let restPose = new Map();
  let mixer = null;

  let currentYaw = 0;
  let targetYaw = 0;
  let hasInitialYaw = false;

  let mode = 'first';
  let activeState = null;
  let activeAction = null;
  let activeOneShot = null;

  const actions = {
  idle: null, walk: null, run: null, jump: null, sit: null, climb: null,
  punch: null, kick: null,
  swim: null, treadWater: null, lay: null,
  dance: null, hiphop: null, talk: null,
  };

  const fbxLoader = new FBXLoader();

  const applyVisibility = () => {
    playerRoot.visible = mode === 'third';
  };
  applyVisibility();

  const captureRestPose = () => {
    restPose = new Map();
    if (!targetSkinnedMesh?.skeleton) return;
    for (const bone of targetSkinnedMesh.skeleton.bones) {
      restPose.set(bone, {
        position: bone.position.clone(),
        quaternion: bone.quaternion.clone(),
        scale: bone.scale.clone(),
      });
    }
  };

  const restoreRestPose = () => {
    if (!avatarRoot) return;
    for (const [bone, pose] of restPose.entries()) {
      bone.position.copy(pose.position);
      bone.quaternion.copy(pose.quaternion);
      bone.scale.copy(pose.scale);
    }
    playerRoot.updateMatrixWorld(true);
  };

  const fadeToAction = (nextName, duration = 0.18, timeScale = 1) => {
    const nextAction = actions[nextName];
    if (!nextAction) return false;

    nextAction.setEffectiveTimeScale(timeScale);

    if (activeAction === nextAction) {
      nextAction.paused = false;
      return true;
    }

    const prevAction = activeAction;
    activeAction = nextAction;
    activeState = nextName;

    Object.values(actions).forEach((act) => {
      if (act && act !== nextAction && act !== prevAction && act.isRunning()) {
        act.stop();
      }
    });

    nextAction.enabled = true;
    nextAction.paused = false;
    nextAction.reset();
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (prevAction && prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, duration, true);
    }
    return true;
  };

  const loadRetargetedClip = (fileName, key, loopMode = THREE.LoopRepeat, optional = false) => {
    fbxLoader.load(
      encodeURI(`${MODEL_BASE_PATH}/${fileName}`),
      (fbx) => {
        if (!avatarRoot || !targetSkinnedMesh || !mixer || !fbx.animations?.length) {
          if (!optional) console.warn(`[avatar] ${fileName} 애니메이션 클립 없음`);
          return;
        }

        fbx.updateMatrixWorld(true);
        const sourceClip = fbx.animations[0];
        const sourceSkinnedMesh = findSkinnedMesh(fbx);
        if (!sourceSkinnedMesh) {
          if (!optional) console.warn(`[avatar] ${fileName} SkinnedMesh 없음`);
          return;
        }

        const savedRootPos = playerRoot.position.clone();
        const savedRootQuat = playerRoot.quaternion.clone();
        const savedPivotRot = modelPivot.rotation.clone();
        let finalClip = null;

        try {
          playerRoot.position.set(0, 0, 0);
          playerRoot.quaternion.identity();
          modelPivot.rotation.set(0, 0, 0);
          restoreRestPose();

          const motionScale =
            key === 'walk' ? WALK_MOTION_SCALE : key === 'run' ? RUN_MOTION_SCALE : null;

          finalClip = retargetFromRestDelta(
            sourceClip,
            fbx,
            targetSkinnedMesh,
            restPose,
            motionScale
          );
        } catch (e) {
          console.warn(`[avatar] ${fileName} 리타겟팅 오류:`, e);
        } finally {
          restoreRestPose();
          playerRoot.position.copy(savedRootPos);
          playerRoot.quaternion.copy(savedRootQuat);
          modelPivot.rotation.copy(savedPivotRot);
          playerRoot.updateMatrixWorld(true);
          if (mixer && activeAction) {
            mixer.update(0);
          }
        }

        if (!finalClip || !finalClip.tracks.length) {
          console.warn(
            `[avatar] ${fileName} 매핑된 회전 트랙이 0개입니다.`,
            sourceClip.tracks.slice(0, 5).map((t) => t.name)
          );
          return;
        }

        finalClip.name = key;
        const action = mixer.clipAction(finalClip);
        action.setLoop(loopMode, loopMode === THREE.LoopOnce ? 1 : Infinity);
        if (loopMode === THREE.LoopOnce) {
          action.clampWhenFinished = true;
        }
        actions[key] = action;

        if (key === 'idle') {
          fadeToAction('idle', 0);
          mixer.update(0);
        }
      },
      undefined,
      (err) => {
        if (!optional) console.warn(`[avatar] ${fileName} 로드 실패:`, err);
      }
    );
  };

  fbxLoader.load(
    encodeURI(`${MODEL_BASE_PATH}/${CHARACTER_FILE}`),
    (fbx) => {
      avatarRoot = fbx;
      avatarRoot.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(avatarRoot);
      const height = box.max.y - box.min.y;
      if (height > 0.1) {
        const scaleFactor = 1.75 / height;
        avatarRoot.scale.multiplyScalar(scaleFactor);
        avatarRoot.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(avatarRoot);
        avatarRoot.position.y -= scaledBox.min.y;
        avatarRoot.updateMatrixWorld(true);
      }

      avatarRoot.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;
        }
      });

      modelPivot.add(avatarRoot);
      targetSkinnedMesh = findSkinnedMesh(avatarRoot);
      captureRestPose();

      mixer = new THREE.AnimationMixer(targetSkinnedMesh || avatarRoot);
      mixer.addEventListener('finished', (e) => {
      if (activeOneShot && e.action === actions[activeOneShot]) {
          activeOneShot = null;
        }
      });

      const builtInIdle = createStandingIdleClip(targetSkinnedMesh, restPose);
      if (builtInIdle) {
        const idleAction = mixer.clipAction(builtInIdle);
        idleAction.setLoop(THREE.LoopRepeat, Infinity);
        actions.idle = idleAction;
        fadeToAction('idle', 0);
        mixer.update(0);
      }

      loadRetargetedClip('걷기모션.fbx', 'walk', THREE.LoopRepeat);
      loadRetargetedClip('달리기.fbx', 'run', THREE.LoopRepeat);
      loadRetargetedClip('점프.fbx', 'jump', THREE.LoopOnce);
      loadRetargetedClip('앉기.fbx', 'sit', THREE.LoopRepeat, true);
      loadRetargetedClip('계단오르기.fbx', 'climb', THREE.LoopRepeat, true);
      loadRetargetedClip('펀치.fbx', 'punch', THREE.LoopOnce, true);
      loadRetargetedClip('킥.fbx', 'kick', THREE.LoopOnce, true);
      loadRetargetedClip('수영.fbx', 'swim', THREE.LoopRepeat, true);
      loadRetargetedClip('물위대기.fbx', 'treadWater', THREE.LoopRepeat, true);
      loadRetargetedClip('눕기남성.fbx', 'lay', THREE.LoopRepeat, true);
      loadRetargetedClip('춤추기.fbx', 'dance', THREE.LoopOnce, true);
      loadRetargetedClip('힙합댄스.fbx', 'hiphop', THREE.LoopOnce, true);
      loadRetargetedClip('대화하기.fbx', 'talk', THREE.LoopOnce, true);
    },
    undefined,
    (err) => console.warn(`${CHARACTER_FILE} 로드 실패:`, err)
  );

  function setMode(nextMode) {
    mode = nextMode === 'third' ? 'third' : 'first';
    applyVisibility();
    if (activeAction) {
      activeAction.paused = mode !== 'third';
    }
    return mode;
  }

  function attachAccessory(boneName, accessoryObject) {
    if (!avatarRoot) return false;
    const bone = avatarRoot.getObjectByName(boneName);
    if (!bone) return false;
    bone.add(accessoryObject);
    return true;
  }

  function triggerAction(actionKey, timeScale = 1.1) {
  if (mode !== 'third' || !actions[actionKey] || activeOneShot) return false;
  activeOneShot = actionKey;
  fadeToAction(actionKey, 0.08, timeScale);
  return true;
  }

  function syncTransform(feetPos, yaw) {
    if (feetPos) {
      playerRoot.position.set(feetPos.x, feetPos.y, feetPos.z);
    }
    if (typeof yaw === 'number' && Number.isFinite(yaw)) {
      targetYaw = yaw + MODEL_YAW_OFFSET;
      if (!hasInitialYaw) {
        currentYaw = targetYaw;
        modelPivot.rotation.y = currentYaw;
        hasInitialYaw = true;
      }
    }
  }

  function update(dt, state = {}) {
    if (mode !== 'third' || !avatarRoot) return;

    const turnAlpha = 1 - Math.exp(-12 * dt);
    currentYaw = lerpAngle(currentYaw, targetYaw, turnAlpha);
    modelPivot.rotation.y = currentYaw;

    const {
  isMoving = false,
  isRunning = false,
  isJumping = false,
  isSeated = false,
  seatPose = 'sit',     // 'sit' | 'lay'
  isSwimming = false,
  isClimbingStairs = false,
  walkTimeScale = 1.0,
  runTimeScale = 1.0,
  climbTimeScale = 1.0,
    } = typeof state === 'boolean' ? { isMoving: state } : state;

    // 착석 해제 시 sit / lay 정리
    if (!isSeated) {
      ['sit', 'lay'].forEach((k) => {
        if (actions[k]?.isRunning()) {
          actions[k].stop();
          if (activeAction === actions[k]) {
            activeAction = null;
            activeState = null;
          }
        }
      });
    }

    // 착석(앉기 또는 선베드 눕기)
    if (isSeated) {
      activeOneShot = null;
      const poseKey = seatPose === 'lay' && actions.lay ? 'lay' : 'sit';
      if (actions[poseKey]) {
        fadeToAction(poseKey, 0.2, 1.0);
        if (mixer) mixer.update(dt);
        return;
      }
    }

    // 1회성 액션(펀치·킥·춤·대화) 우선 재생
    if (activeOneShot && actions[activeOneShot]) {
      if (mixer) mixer.update(dt);
      return;
    }

    // 수영장 물속 이동/대기 (점프 중이 아니고 실제 수면 높이 근처일 때만 진입)
    if (isSwimming && !isJumping && playerRoot.position.y >= -1.3 && playerRoot.position.y <= 0.25) {
      if (isMoving && actions.swim) {
        fadeToAction('swim', 0.2, isRunning ? 1.35 : 1.0);
      } else if (actions.treadWater) {
        fadeToAction('treadWater', 0.2, 1.0);
      }
      if (mixer) mixer.update(dt);
      return;
    }

    if (isSeated) {
      activeOneShot = null;
    }

    if (activeOneShot && actions[activeOneShot]) {
      if (mixer) mixer.update(dt);
      return;
    }

    if (isJumping && actions.jump) {
      fadeToAction('jump', 0.1, 1.0);
    } else if (isMoving) {
      if (isClimbingStairs && actions.climb) {
        fadeToAction('climb', 0.14, climbTimeScale);
      } else if (isRunning && actions.run) {
        fadeToAction('run', 0.16, runTimeScale);
      } else if (actions.walk) {
        fadeToAction('walk', 0.16, walkTimeScale);
      }
    } else if (actions.idle) {
      fadeToAction('idle', 0.2, 1.0);
    }

    if (mixer) {
      mixer.update(dt);
    }
  }

  function dispose() {
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    scene.remove(playerRoot);
  }

  return {
    playerRoot,
    setMode,
    getMode: () => mode,
    attachAccessory,
    syncTransform,
    triggerAction,
    update,
    dispose,
  };
}
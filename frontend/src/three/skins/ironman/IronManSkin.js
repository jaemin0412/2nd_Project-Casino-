import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RepulsorBeam } from './RepulsorBeam.js';
import { IronManSound } from './IronManSound.js';

export const IRONMAN_ASSET = '/models/skins/ironman.glb';
const ONESHOTS = new Set(['jump', 'kick', 'beam', 'dance', 'hiphop', 'talk']);

function releaseModel(root) {
  const geometry = new Set(), materials = new Set(), textures = new Set();
  root.traverse(object => {
    if (object.geometry) geometry.add(object.geometry);
    if (object.skeleton) object.skeleton.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const value of textures) { value.source?.data?.close?.(); value.dispose(); }
  for (const value of materials) value.dispose();
  for (const value of geometry) value.dispose();
}

export class IronManSkin {
  constructor(scene, { beam = true } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'ironman-avatar';
    this.group.visible = false;
    scene.add(this.group);
    this.model = null;
    this.mixer = null;
    this.actions = new Map();
    this.sounds = new IronManSound();
    this.beam = beam ? new RepulsorBeam(scene) : null;
    this.direction = new THREE.Vector3();
    this.origin = new THREE.Vector3();
    this.yaw = 0;
    this.flying = false;
    this.mode = 'first';
    this.disposed = false;
  }

  async load() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(IRONMAN_ASSET);
    if (this.disposed) { releaseModel(gltf.scene); return false; }
    this.model = gltf.scene;
    this.model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(this.model, true);
    const height = bounds.max.y - bounds.min.y;
    if (!Number.isFinite(height) || height <= 0.01) {
      releaseModel(this.model);
      this.model = null;
      throw new Error('아이언맨 모델 크기 확인에 실패했습니다.');
    }
    this.model.scale.multiplyScalar(1.8 / height);
    this.model.updateMatrixWorld(true);
    this.model.position.y -= new THREE.Box3().setFromObject(this.model, true).min.y;
    this.group.add(this.model);
    this.model.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        object.frustumCulled = false;
      }
    });
    this.hand = this.model.getObjectByName('mixamorigRightHand');
    if (!this.hand) throw new Error('아이언맨 오른손 골격이 없습니다.');
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip);
      action.setLoop(ONESHOTS.has(clip.name) ? THREE.LoopOnce : THREE.LoopRepeat, ONESHOTS.has(clip.name) ? 1 : Infinity);
      action.clampWhenFinished = ONESHOTS.has(clip.name);
      this.actions.set(clip.name, action);
    }
    for (const key of ['idle', 'walk', 'fly', 'beam']) if (!this.actions.has(key)) throw new Error('필수 모션이 없습니다: ' + key);
    this.mixer.addEventListener('finished', event => {
      if (event.action === this.active) { this.oneShot = null; this.beamPending = false; }
    });
    this.play('idle', 0);
    this.mixer.update(0);
    return true;
  }

  setMode(mode) {
    this.mode = mode;
    this.group.visible = mode === 'third';
  }

  syncTransform(position, yaw) {
    if (position) this.group.position.copy(position);
    if (Number.isFinite(yaw)) this.yaw = yaw;
    this.group.rotation.y = this.yaw + Math.PI;
  }

  play(name, fade = 0.15, speed = 1, restart = false) {
    const next = this.actions.get(name);
    if (!next) return false;
    if (this.active === next && !restart) return true;
    const previous = this.active;
    this.active = next;
    next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).play();
    if (previous && previous !== next) {
      if (fade > 0) previous.crossFadeTo(next, fade, false);
      else previous.stop();
    }
    return true;
  }

  triggerAction(action, speed = 1) {
    const name = action === 'punch' ? 'beam' : action;
    if (this.oneShot || !this.play(name, 0.1, speed, true)) return false;
    this.oneShot = name;
    this.beamPending = name === 'beam';
    return true;
  }

  update(delta, state = {}) {
    if (!this.mixer) return;

    this.sounds.setFlying(this.flying);
    if (state.isSeated) {
      this.oneShot = null;
      this.beamPending = false;
      this.play(state.seatPose === 'lay' ? 'lay' : 'sit');
    } else if (!this.oneShot) {
      const name = this.flying ? 'fly'
        : state.isSwimming ? (state.isMoving ? 'swim' : 'treadWater')
        : state.isJumping ? 'jump'
        : state.isClimbingStairs ? 'climb'
        : state.isRunning ? 'run'
        : state.isMoving ? 'walk' : 'idle';
      this.play(name);
    }
    this.mixer.update(delta);
    if (this.beamPending && this.active?.time >= this.active.getClip().duration * 0.38) {
      this.beamPending = false;
      this.group.updateMatrixWorld(true);
      this.hand.getWorldPosition(this.origin);
      this.direction.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this.origin.addScaledVector(this.direction, 0.07);
      this.beam?.fire(this.origin, this.direction);
      this.sounds.fireBeam();
    }
    this.beam?.update(delta);
  }

  stopEffects() {
    this.oneShot = null;
    this.beamPending = false;
    this.beam?.stop();
    this.sounds.stop();
  }

  dispose() {
    this.disposed = true;
    this.mixer?.stopAllAction();
    this.sounds.stop();
    if (this.model) {
      this.mixer?.uncacheRoot(this.model);
      releaseModel(this.model);
    }
    this.beam?.dispose();
    this.group.removeFromParent();
  }
}
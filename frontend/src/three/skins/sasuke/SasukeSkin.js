import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ChidoriEffect } from './ChidoriEffect.js';
import { buildSasukeSkills } from '../combat/SkillMotion.js';
import { UltimateController, skillAction } from '../combat/UltimateController.js';
import { forward } from '../combat/CombatVisuals.js';

export const SASUKE_ASSET = '/models/skins/sasuke.glb';
const ONESHOTS = new Set(['jump', 'kick', 'chidori', 'dance', 'hiphop', 'talk', 'fireball', 'kirin']);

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

export class SasukeSkin {
  constructor(scene, { sound = true } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'sasuke-avatar';
    this.group.visible = false;
    scene.add(this.group);
    this.model = null;
    this.mixer = null;
    this.actions = new Map();
    this.effect = new ChidoriEffect(scene, { sound });
    this.combat = new UltimateController(scene,['sasuke-fireball','sasuke-kirin']);
    this.origin = new THREE.Vector3();
    this.yaw = 0;
    this.flying = false;
    this.mode = 'first';
    this.disposed = false;
    this.airJumpAvailable = false;
    this.jumpRestricted = false;
  }

  async load() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(SASUKE_ASSET);
    if (this.disposed) { releaseModel(gltf.scene); return false; }
    this.model = gltf.scene;
    this.model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(this.model, true);
    const height = bounds.max.y - bounds.min.y;
    if (!Number.isFinite(height) || height <= 0.01) {
      releaseModel(this.model);
      this.model = null;
      throw new Error('사스케 모델 크기 확인에 실패했습니다.');
    }
    this.model.scale.multiplyScalar(1.75 / height);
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
    this.hand = this.model.getObjectByName('R_Hand');
    if (!this.hand) throw new Error('사스케 오른손 골격이 없습니다.');
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const clip of [...gltf.animations,...buildSasukeSkills(this.model,gltf.animations.find(c=>c.name==='idle'))]) {
      const action = this.mixer.clipAction(clip);
      action.setLoop(ONESHOTS.has(clip.name) ? THREE.LoopOnce : THREE.LoopRepeat, ONESHOTS.has(clip.name) ? 1 : Infinity);
      action.clampWhenFinished = ONESHOTS.has(clip.name);
      this.actions.set(clip.name, action);
    }
    for (const key of ['idle', 'walk', 'run', 'chidori']) if (!this.actions.has(key)) throw new Error('필수 모션이 없습니다: ' + key);
    this.mixer.addEventListener('finished', event => {
      if (event.action === this.active) { this.oneShot = null; this.chidoriPending = false; }
    });
    await Promise.all([this.effect.load(),this.combat.load()]);
    if (this.disposed) return false;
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
    const special=skillAction('SASUKE',action);
    if(this.combat.busy)return false;
    if(special){if(!this.combat.effects.has(special))return false;const name=special==='sasuke-kirin'?'kirin':'fireball';if(this.oneShot||this.effect.group.visible||!this.play(name,.1,1,true))return false;this.oneShot=name;if(!this.combat.start(special,this.getCombatContext())){this.oneShot=null;return false;}return true;}
    const name = action === 'punch' ? 'chidori' : action;
    if (name === 'chidori' && this.effect.group.visible) return false;
    if (this.oneShot || !this.play(name, 0.1, speed, true)) return false;
    this.oneShot = name;
    this.chidoriPending = name === 'chidori';
    return true;
  }

  getCombatContext(){
    const origin=this.group.position.clone();const head=this.model?.getObjectByName('Head');
    const mouth=head?.getWorldPosition(new THREE.Vector3())??origin.clone().add(new THREE.Vector3(0,1.5,0));
    mouth.addScaledVector(forward(this.yaw),.14);
    return {...this.combatContext,origin,yaw:this.yaw,mouth};
  }

  beginJump() {
    this.airJumpAvailable = !this.jumpRestricted;
  }

  tryDoubleJump(baseForce, gravity, ceilingClearance) {
    if (!this.airJumpAvailable || this.jumpRestricted || this.combat.busy || this.oneShot) return 0;
    if (ceilingClearance < 0.15) return 0;
    const impulse = Math.min(baseForce * 1.18, Math.sqrt(2 * gravity * ceilingClearance));
    if (!Number.isFinite(impulse) || impulse <= 0) return 0;
    this.airJumpAvailable = false;
    this.play('jump', 0.08, 1.15, true);
    return impulse;
  }

  update(delta, state = {}) {
    this.jumpRestricted = Boolean(state.isSeated || state.isSwimming);
    if (!state.isJumping || this.jumpRestricted) this.airJumpAvailable = false;
    if (!this.mixer) return;

    if (state.isSeated) {
      this.oneShot = null;
      this.chidoriPending = false;
      this.effect.stop();
      this.combat.stop();
      this.play(state.seatPose === 'lay' ? 'lay' : 'sit');
    } else if (!this.oneShot) {
      const name = state.isSwimming ? (state.isMoving ? 'swim' : 'treadWater')
        : state.isJumping ? 'jump'
        : state.isClimbingStairs ? 'climb'
        : state.isRunning ? 'run'
        : state.isMoving ? 'walk' : 'idle';
      this.play(name);
    }
    this.mixer.update(delta);
    if (this.chidoriPending && this.active?.time >= 0.18) {
      this.chidoriPending = false;
      this.effect.fire();
    }
    this.group.updateMatrixWorld(true);
    this.hand.getWorldPosition(this.origin);
    this.effect.update(delta, this.origin);
    if(this.combat.busy)this.combat.update(delta,this.getCombatContext());
  }

  stopEffects() {
    this.airJumpAvailable = false;
    this.oneShot = null;
    this.chidoriPending = false;
    this.effect.stop();
    this.combat.stop();
  }

  dispose() {
    this.disposed = true;
    this.mixer?.stopAllAction();
    if (this.model) {
      this.mixer?.uncacheRoot(this.model);
      releaseModel(this.model);
    }
    this.effect.dispose();
    this.combat.dispose();
    this.group.removeFromParent();
  }
}
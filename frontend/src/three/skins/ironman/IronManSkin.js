import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RepulsorBeam } from './RepulsorBeam.js';
import { IronManSound } from './IronManSound.js';
import { IronManActivation } from './IronManActivation.js';
import { IronManSnapRig } from './IronManSnapRig.js';
import { buildIronManSkills } from './IronManCombatMotion.js';
import { makeStoneAnchors } from './InfinitySnapEffect.js';
import { UltimateController, skillAction } from '../combat/UltimateController.js';

export const IRONMAN_ASSET = '/models/skins/ironman.glb';
const ONESHOTS = new Set(['jump', 'kick', 'beam', 'dance', 'hiphop', 'talk', 'nano-transform', 'missile', 'infinity']);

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
  constructor(scene, { beam = true, sound = true } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'ironman-avatar';
    this.group.visible = false;
    scene.add(this.group);
    this.model = null;
    this.mixer = null;
    this.actions = new Map();
    this.sounds = sound?new IronManSound():null;
    this.beam = beam ? new RepulsorBeam(scene) : null;
    this.direction = new THREE.Vector3();
    this.origin = new THREE.Vector3();
    this.yaw = 0;
    this.flying = false;
    this.mode = 'first';
    this.disposed = false;
    this.armored=true;this.activationProgress=1;this.transforming=false;this.cooldown=0;
    this.combat=new UltimateController(scene,['ironman-missile','ironman-snap']);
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
    this.activation=new IronManActivation(this.group,this.model);
    this.hand = this.model.getObjectByName('mixamorigRightHand');
    this.chest=this.model.getObjectByName('mixamorigSpine2');
    this.chestRest=this.chest.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.snapRig=new IronManSnapRig(this.model);
    this.snapRig.enable();this.stoneAnchors=makeStoneAnchors(this.model);this.snapRig.disable();
    if (!this.hand) throw new Error('아이언맨 오른손 골격이 없습니다.');
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const clip of [...gltf.animations,...buildIronManSkills(this.model,gltf.animations.find(c=>c.name==='idle'),this.snapRig)]) {
      const action = this.mixer.clipAction(clip);
      action.setLoop(ONESHOTS.has(clip.name) ? THREE.LoopOnce : THREE.LoopRepeat, ONESHOTS.has(clip.name) ? 1 : Infinity);
      action.clampWhenFinished = ONESHOTS.has(clip.name);
      this.actions.set(clip.name, action);
    }
    for (const key of ['idle', 'walk', 'fly', 'beam']) if (!this.actions.has(key)) throw new Error('필수 모션이 없습니다: ' + key);
    this.mixer.addEventListener('finished', event => {
      if (event.action === this.active) { this.oneShot = null; this.beamPending = false; }
    });
    await this.combat.load();if(this.disposed)return false;
    this.play('idle', 0);
    this.mixer.update(0);
    return true;
  }

  get activeForm() { return this.armored || this.activationProgress>.001; }
  get isTransforming(){return this.transforming;}
  prepareEquipped(){this.armored=false;this.activationProgress=0;this.activation?.update(0,false);this.setMode(this.mode);}
  toggleArmor(context){if(this.transforming||this.combat.busy||this.oneShot)return false;this.armored=!this.armored;this.stopEffects();this.transforming=true;this.transformElapsed=0;this.transformSounds=new Set();this.combatContext=context??this.combatContext;this.play('nano-transform',.12,1,true);this.oneShot='nano-transform';this.combatContext?.sound?.('nano-reactor',this.group.position);return true;}
  getCombatContext(){this.group.updateMatrixWorld(true);const origin=this.group.position.clone();const chestQuaternion=this.chest.getWorldQuaternion(new THREE.Quaternion()).multiply(this.chestRest);const chestPosition=this.chest.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.047,.122).applyQuaternion(chestQuaternion));return {...this.combatContext,origin,yaw:this.yaw,chestPosition,chestQuaternion,rightHand:this.hand.getWorldPosition(new THREE.Vector3()),stoneAnchors:this.stoneAnchors,setChestOpen:v=>this.activation.setChestOpen(v)};}
  setMode(mode) {
    this.mode = mode;
    this.group.visible = this.activeForm && mode === 'third';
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
    if(!this.armored||this.transforming||this.activationProgress<.99||this.combat.busy)return false;
    const special=skillAction('IRONMAN',action,true);
    if(special){if(this.oneShot||!this.combat.effects.has(special))return false;if(special==='ironman-snap'&&(this.cooldown>0||!this.snapRig.ready))return false;const name=special==='ironman-snap'?'infinity':'missile';if(special==='ironman-snap')this.snapRig.enable();if(!this.play(name,.1,1,true)){this.snapRig.disable();return false;}this.oneShot=name;if(!this.combat.start(special,this.getCombatContext())){this.snapRig.disable();this.oneShot=null;return false;}return true;}
    const name = action === 'punch' ? 'beam' : action;
    if (this.oneShot || !this.play(name, 0.1, speed, true)) return false;
    this.oneShot = name;
    this.beamPending = name === 'beam';
    return true;
  }

  update(delta, state = {}) {
    if (!this.mixer) return;

    this.cooldown=Math.max(0,this.cooldown-delta);
    if(this.transforming){this.transformElapsed+=delta;this.activationProgress=THREE.MathUtils.clamp(this.activationProgress+(this.armored?1:-1)*delta/2.5,0,1);for(const [time,sound] of [[.3,'nano-particles'],[.8,'nano-metal'],[1.8,'nano-helmet'],[2.2,'nano-online']])if(this.transformElapsed>=time&&!this.transformSounds.has(sound)){this.transformSounds.add(sound);this.combatContext?.sound?.(sound,this.group.position);}if(this.transformElapsed>=2.5){this.transforming=false;this.activationProgress=this.armored?1:0;}}
    this.setMode(this.mode);this.activation?.update(this.activationProgress,this.activeForm);
    this.sounds?.setFlying(this.flying&&this.armored);
    if (state.isSeated) {
      this.combat.stop();this.snapRig.disable();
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
      this.sounds?.fireBeam();
    }
    this.beam?.update(delta);
    if(this.combat.busy){const snap=this.combat.active==='ironman-snap';this.combat.update(delta,this.getCombatContext());if(snap&&!this.combat.busy){this.snapRig.disable();this.cooldown=5;}}
  }

  stopEffects() {
    if(this.transforming){this.transforming=false;this.activationProgress=this.armored?1:0;this.activation?.update(this.activationProgress,this.activeForm);}
    this.oneShot = null;
    this.combat.stop();this.snapRig?.disable();this.activation?.setChestOpen(0);
    this.beamPending = false;
    this.beam?.stop();
    this.sounds?.stop();
  }

  dispose() {
    if(this.disposed)return;this.disposed=true;
    this.disposed = true;
    this.combat.dispose();this.snapRig?.dispose();
    this.mixer?.stopAllAction();
    this.sounds?.stop();
    this.activation?.dispose();
    if (this.model) {
      this.mixer?.uncacheRoot(this.model);
      releaseModel(this.model);
    }
    this.beam?.dispose();
    this.group.removeFromParent();
  }
}
import { setMediaVolume } from "../../../settings/audioMixer.js";
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { HulkEffects, disposeTree } from './HulkEffects.js';
import { HulkSound } from './HulkSound.js';
import { buildHulkSkills } from '../combat/SkillMotion.js';
import { UltimateController, skillAction } from '../combat/UltimateController.js';

export const HULK_ASSET='/models/skins/hulk.glb';
const ONESHOTS=new Set(['transform','scream','hook','jump','gamma']);
export class HulkSkin {
  constructor(scene,{sound=true}={}){this.group=new THREE.Group();this.group.name='hulk-avatar';this.group.visible=false;scene.add(this.group);this.effects=new HulkEffects(scene);this.combat=new UltimateController(scene,['hulk-gamma']);this.sound=sound&&typeof AudioContext!=='undefined'?new HulkSound():null;this.actions=new Map();this.mode='first';this.transformed=false;this.growth=0;this.disposed=false;this.yaw=0;this.wasAirborne=false;this.breath=sound&&typeof Audio!=='undefined'?new Audio('/audio/sfx/hulk-breath.wav'):null;if(this.breath){this.breath.loop=true;setMediaVolume(this.breath, .26, 'character');}}
  async load(){
    const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(HULK_ASSET);
    if(this.disposed){disposeTree(gltf.scene);return false;}
    this.model=gltf.scene;const bounds=new THREE.Box3().setFromObject(this.model,true);const height=bounds.max.y-bounds.min.y;
    if(!Number.isFinite(height)||height<.01)throw Error('헐크 모델 크기 확인 실패');
    this.model.scale.multiplyScalar(3.2/height);this.model.updateMatrixWorld(true);this.model.position.y-=new THREE.Box3().setFromObject(this.model,true).min.y;
    this.group.add(this.model);this.model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
    this.mixer=new THREE.AnimationMixer(this.model);
    for(const clip of [...gltf.animations,...buildHulkSkills(this.model,gltf.animations.find(c=>c.name==='idle'),gltf.animations.find(c=>c.name==='hook'))]){const a=this.mixer.clipAction(clip);a.setLoop(ONESHOTS.has(clip.name)?THREE.LoopOnce:THREE.LoopRepeat,ONESHOTS.has(clip.name)?1:Infinity);a.clampWhenFinished=ONESHOTS.has(clip.name);this.actions.set(clip.name,a);}
    for(const name of ['idle','walk','run','jump','transform','scream','hook'])if(!this.actions.has(name))throw Error('헐크 모션 누락: '+name);
    this.hand=this.model.getObjectByName('R_Hand');this.feet=['L_ToeBase','R_ToeBase','L_Foot','R_Foot'].map(name=>this.model.getObjectByName(name)).filter(Boolean);this.group.updateMatrixWorld(true);this.baseModelY=this.model.position.y;this.restFootY=Math.min(...this.feet.map(b=>b.getWorldPosition(new THREE.Vector3()).y));this.mixer.addEventListener('finished',({action})=>{if(action===this.active)this.oneShot=null;});
    await Promise.all([this.effects.load(),this.sound?.load(),this.combat.load()]);if(this.disposed)return false;this.play('idle',0);return true;
  }
  get activeForm(){return this.transformed||this.growth>.01;}
  setMode(mode){this.mode=mode;this.group.visible=this.activeForm&&mode==='third';}
  syncTransform(position,yaw){this.group.position.copy(position);this.yaw=yaw;this.group.rotation.y=yaw+Math.PI;}
  play(name,fade=.15,speed=1,restart=false){const next=this.actions.get(name);if(!next)return false;if(this.active===next&&!restart)return true;const prev=this.active;this.active=next;next.reset().setEffectiveWeight(1).setEffectiveTimeScale(speed).play();if(prev&&prev!==next){if(fade)prev.crossFadeTo(next,fade,false);else prev.stop();}return true;}
  toggleTransform(){if(this.oneShot==='transform'||this.combat.busy)return false;this.transformed=!this.transformed;this.oneShot='transform';this.pending=null;this.play('transform',.12,1,true);this.sound?.play('transform');return true;}
  triggerAction(action,speed=1){if(!this.transformed||this.oneShot||this.combat.busy)return false;const special=skillAction('HULK',action,this.transformed);if(special){if(!this.combat.effects.has(special))return false;if(!this.play('gamma',.1,1,true))return false;this.oneShot='gamma';if(!this.combat.start(special,this.getCombatContext())){this.oneShot=null;return false;}return true;}const name=action==='punch'?'hook':action==='kick'?'scream':action;if(!['hook','scream'].includes(name)||!this.play(name,.12,speed,true))return false;this.oneShot=name;this.pending=name;this.sound?.unlock();return true;}
  getCombatContext(){const origin=this.group.position.clone();const hands=['L_Hand','R_Hand'].map(n=>this.model?.getObjectByName(n)?.getWorldPosition(new THREE.Vector3())??origin.clone().add(new THREE.Vector3(0,2,0)));return {...this.combatContext,origin,yaw:this.yaw,hands,onImpact:pos=>this.effects.crash('jumpcrash',pos,this.yaw)};}
  update(dt,state={}){
    if(!this.mixer)return;
    this.growth=THREE.MathUtils.clamp(this.growth+(this.transformed?1:-1)*dt/1.65,0,1);const t=this.growth*this.growth*(3-2*this.growth);this.group.scale.setScalar(THREE.MathUtils.lerp(1.7/3.2,1,t));this.setMode(this.mode);
    if(this.activeForm){
      if(!this.oneShot){const name=state.isSeated?'sit':state.isSwimming?(state.isMoving?'swim':'treadWater'):state.isJumping?'jump':state.isRunning?'run':state.isMoving?'walk':'idle';this.play(name);}
      this.mixer.update(dt);this.group.updateMatrixWorld(true);
      this.sound?.updateSteps(this.active, this.transformed && !this.oneShot && state.isMoving && !state.isJumping && !state.isSwimming && !state.isSeated);
      if(this.feet.length && !state.isJumping && !state.isSeated && !state.isSwimming){
        const fallback=this.group.position.y+this.restFootY*this.group.scale.y;
        const lowest=Math.min(...this.feet.map(b=>b.getWorldPosition(new THREE.Vector3()).y));
        this.model.position.y+=THREE.MathUtils.clamp((fallback-lowest)/this.group.scale.y,-.8,.8)*Math.min(1,dt*14);
      }else this.model.position.y=THREE.MathUtils.damp(this.model.position.y,this.baseModelY,9,dt);
      this.group.updateMatrixWorld(true);
      if(this.wasAirborne&&!state.isJumping&&!state.isSwimming){const p=this.group.position.clone();p.y+=.055;this.effects.crash('jumpcrash',p,this.yaw);this.sound?.play('land');}
      this.wasAirborne=Boolean(state.isJumping&&!state.isSwimming);
      if(this.pending&&this.active.time>=(this.pending==='scream'?.85:.95)){
        const kind=this.pending;this.pending=null;const p=this.group.position.clone();p.y+=2.1;
        if(kind==='scream'){this.effects.wave(p,this.yaw);this.sound?.play('shout');this.onScream?.();}
        else {const pos=this.hand?.getWorldPosition(new THREE.Vector3())||p;pos.x-=Math.sin(this.yaw)*.55;pos.z-=Math.cos(this.yaw)*.55;this.effects.crash('wallcrash',pos,this.yaw);this.sound?.play('punch');}
      }
    }else{this.wasAirborne=false;this.oneShot=null;this.pending=null;this.sound?.resetSteps();}
    this.setBreathing(this.transformed&&this.growth>.98&&!this.oneShot&&this.active?.getClip().name==='idle');
    this.effects.update(dt);
    if(this.combat.busy)this.combat.update(dt,this.getCombatContext());
  }
  setBreathing(active){if(!this.breath||this.breathing===active)return;this.breathing=active;if(active){this.breath.currentTime=0;this.breath.play().catch(()=>{});}else{this.breath.pause();this.breath.currentTime=0;}}
  stopEffects(){this.combat.stop();this.sound?.stopAll();this.setBreathing(false);this.effects.stop();this.pending=null;this.oneShot=null;this.wasAirborne=false;}
  dispose(){this.disposed=true;this.combat.dispose();this.sound?.dispose();this.setBreathing(false);this.mixer?.stopAllAction();if(this.model){this.mixer?.uncacheRoot(this.model);disposeTree(this.model);}this.effects.dispose();this.group.removeFromParent();}
}

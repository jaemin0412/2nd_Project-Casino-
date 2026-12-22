import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { buildSasukeSkills, buildHulkSkills } from './SkillMotion.js';
import { disposeVisual, V, forward } from './CombatVisuals.js';

export class RemoteSkillActor {
  constructor(scene,player,action){this.scene=scene;this.player=player;this.action=action;this.group=new THREE.Group();this.group.visible=false;scene.add(this.group);this.disposed=false;}
  async load(){const hulk=this.action==='hulk-gamma';const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/skins/'+(hulk?'hulk':'sasuke')+'.glb');if(this.disposed){disposeVisual(gltf.scene);return false;}this.model=gltf.scene;const bounds=new THREE.Box3().setFromObject(this.model,true);const height=hulk?3.2:1.75;this.model.scale.multiplyScalar(height/Math.max(.01,bounds.max.y-bounds.min.y));this.model.updateMatrixWorld(true);this.model.position.y-=new THREE.Box3().setFromObject(this.model,true).min.y;this.group.add(this.model);const idle=gltf.animations.find(c=>c.name==='idle');const clips=hulk?buildHulkSkills(this.model,idle,gltf.animations.find(c=>c.name==='hook')):buildSasukeSkills(this.model,idle);this.mixer=new THREE.AnimationMixer(this.model);const name=hulk?'gamma':this.action==='sasuke-kirin'?'kirin':'fireball';this.clip=this.mixer.clipAction(clips.find(c=>c.name===name));this.clip.setLoop(THREE.LoopOnce,1);this.clip.clampWhenFinished=true;return true;}
  start(){if(this.disposed||!this.clip)return;this.player.avatar?.setMode('first');this.hiddenDefault=true;this.group.visible=true;this.clip.reset().play();this.update(0);}
  update(dt){if(!this.group.visible)return;this.group.position.copy(this.player.currentPos);this.group.rotation.y=this.player.currentRotY+Math.PI;this.mixer.update(dt);this.group.updateMatrixWorld(true);}
  get mouth(){const head=this.model?.getObjectByName('Head');return head?.getWorldPosition(V()).addScaledVector(forward(this.player.currentRotY),.14);}
  get hands(){return ['L_Hand','R_Hand'].map(n=>this.model?.getObjectByName(n)?.getWorldPosition(V()));}
  dispose(){if(this.disposed)return;this.disposed=true;if(this.hiddenDefault)this.player.avatar?.setMode('third');this.mixer?.stopAllAction();if(this.model)this.mixer?.uncacheRoot(this.model);disposeVisual(this.group);}
}

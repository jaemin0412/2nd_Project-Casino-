import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { FireballEffect } from './FireballEffect.js';
import { KirinEffect } from './KirinEffect.js';
import { GammaBurstEffect } from './GammaBurstEffect.js';
import { MicroMissileEffect } from '../ironman/MicroMissileEffect.js';
import { InfinitySnapEffect } from '../ironman/InfinitySnapEffect.js';
import { V, disposeVisual } from './CombatVisuals.js';

let rockTemplate;
async function getRock(){
  if(!rockTemplate)rockTemplate=(async()=>{try{const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/roulette-ocean/rock1.glb');gltf.scene.updateMatrixWorld(true);const points=[];gltf.scene.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;if(!p)return;const stride=Math.max(1,Math.floor(p.count/48));for(let i=0;i<p.count;i+=stride)points.push(V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));});let geometry=null;if(points.length>=4){const b=new THREE.Box3().setFromPoints(points),center=b.getCenter(V()),scale=1/Math.max(...b.getSize(V()).toArray(),.001);points.forEach(p=>p.sub(center).multiplyScalar(scale));geometry=new ConvexGeometry(points);}disposeVisual(gltf.scene);return geometry??new THREE.IcosahedronGeometry(1,1);}catch{return new THREE.IcosahedronGeometry(1,1);}})();return (await rockTemplate).clone();
}

export const SPECIAL_ACTIONS=new Set(['sasuke-fireball','sasuke-kirin','hulk-gamma','ironman-missile','ironman-snap']);
export const isUltimate=name=>name==='sasuke-kirin'||name==='hulk-gamma'||name==='ironman-snap';
export function skillAction(code,action,transformed=true){if(code==='SASUKE'){if(action==='kick')return 'sasuke-fireball';if(action==='ultimate')return 'sasuke-kirin';}if(code==='HULK'&&transformed&&action==='ultimate')return 'hulk-gamma';if(code==='IRONMAN'&&transformed){if(action==='kick')return 'ironman-missile';if(action==='ultimate')return 'ironman-snap';}return null;}

export class UltimateController {
  constructor(scene,types){this.scene=scene;this.types=types;this.group=new THREE.Group();this.group.name='special-attack-effects';scene.add(this.group);this.effects=new Map();this.disposed=false;}
  async load(){const tasks=this.types.map(async type=>{let effect;if(type==='sasuke-fireball'||type==='ironman-missile'||type==='ironman-snap'){effect=type==='ironman-missile'?new MicroMissileEffect(this.group):type==='ironman-snap'?new InfinitySnapEffect(this.group):new FireballEffect(this.group);this.effects.set(type,effect);try{await effect.load();}catch(error){this.effects.delete(type);effect.dispose();console.warn('특수 공격 효과 로드 실패',type,error);}}else{const rock=await getRock();if(this.disposed){rock.dispose();return;}effect=type==='sasuke-kirin'?new KirinEffect(this.group,rock):new GammaBurstEffect(this.group,rock);this.effects.set(type,effect);}if(this.disposed)effect.dispose();});await Promise.allSettled(tasks);return !this.disposed;}
  get busy(){return Boolean(this.active);}
  get ultimateActive(){return Boolean(this.active&&isUltimate(this.active));}
  start(type,context){const effect=this.effects.get(type);if(this.busy||!effect||this.disposed)return false;this.active=type;this.context=context;effect.start(context);return true;}
  update(dt,context={}){if(!this.active)return;const effect=this.effects.get(this.active);const state={...this.context,...context};if(!effect.update(dt,state))this.active=null;}
  stop(){if(this.active)this.effects.get(this.active)?.stop();this.active=null;this.context=null;}
  dispose(){this.disposed=true;this.stop();for(const effect of this.effects.values())effect.dispose();this.effects.clear();this.group.removeFromParent();}
}

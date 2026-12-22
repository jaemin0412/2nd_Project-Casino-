import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { V, ParticleField, forward, smooth, projectileHit, disposeVisual } from './CombatVisuals.js';
import { ImpactEffect } from './ImpactEffect.js';

export class FireballEffect {
  constructor(group){this.group=new THREE.Group();group.add(this.group);this.group.visible=false;this.projectile=new THREE.Group();this.group.add(this.projectile);this.trail=new ParticleField(this.projectile,78,0xff7b19,.16);this.embers=new ParticleField(this.projectile,34,0xffd061,.07);this.light=new THREE.PointLight(0xff7320,0,5,2);this.projectile.add(this.light);this.impact=new ImpactEffect(this.group,0xff8e24);this.direction=V();this.position=V();this.previous=V();}
  async load(){const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/skins/fireball.glb');if(this.disposed){disposeVisual(gltf.scene);return;}this.model=gltf.scene;this.model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(this.model);this.model.scale.setScalar(2.2/Math.max(...box.getSize(V()).toArray(),.01));this.model.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.depthWrite=false;m.toneMapped=false;}}});this.projectile.add(this.model);const clip=gltf.animations.find(a=>a.name==='FlameLoop');if(!clip)throw Error('FlameLoop 누락');this.mixer=new THREE.AnimationMixer(this.model);this.mixer.clipAction(clip).play();}
  start(context){this.context=context;this.elapsed=0;this.group.visible=true;this.projectile.visible=false;this.impact.stop();this.launched=false;this.hit=false;context.sound?.('fire-charge',context.origin);}
  update(dt,context){this.elapsed+=dt;const t=this.elapsed;
    if(!this.launched&&t>=.9){this.launched=true;this.direction.copy(forward(context.yaw));this.position.copy(context.mouth??context.origin.clone().add(V(0,1.48,0))).addScaledVector(this.direction,.45);this.projectile.position.copy(this.position);this.projectile.rotation.y=context.yaw+Math.PI;this.projectile.visible=true;this.launchTime=t;context.sound?.('fire-launch',this.position);}
    if(this.launched&&!this.hit){const age=t-this.launchTime;this.previous.copy(this.position);this.position.addScaledVector(this.direction,dt*12);const hit=projectileHit(this.previous,this.position,context,.53);if(hit||age>=1.12){this.hit=true;this.impactTime=t;this.projectile.visible=false;this.impact.start(hit??this.position,2.8,false);context.sound?.('fire-impact',hit??this.position);context.shake?.(.12);}
      else{this.projectile.position.copy(this.position);this.projectile.scale.setScalar(.45+.55*smooth(age/.22));this.light.intensity=12;this.mixer?.update(dt);this.trail.update(([a,b,c,d])=>{const phase=(a+age*2.1)%1,angle=b*Math.PI*2,r=phase*(.12+c*.5);return [Math.cos(angle)*r,Math.sin(angle)*r, -phase*2.3];});this.embers.update(([a,b,c,d])=>{const phase=(a+age*2.8)%1,angle=b*Math.PI*2;return [Math.cos(angle)*phase*.72,Math.sin(angle)*phase*.72,-phase*2.8];});}}
    if(this.hit){this.impact.update(t-this.impactTime);if(t-this.impactTime>=1.5){this.stop();return false;}}return true;
  }
  stop(){this.group.visible=false;this.projectile.visible=false;this.impact.stop();this.light.intensity=0;}
  dispose(){this.disposed=true;this.mixer?.stopAllAction();if(this.model)this.mixer?.uncacheRoot(this.model);disposeVisual(this.group);}
}

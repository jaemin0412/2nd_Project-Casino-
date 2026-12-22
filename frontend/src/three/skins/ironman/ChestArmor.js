import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { V, clamp, disposeVisual } from '../combat/CombatVisuals.js';

export class ChestArmor {
  constructor(group){this.group=new THREE.Group();group.add(this.group);this.group.visible=false;this.disposed=false;}
  async load(){const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/skins/ironman-chest.glb');if(this.disposed){disposeVisual(gltf.scene);return;}this.group.add(gltf.scene);this.panels=['right','left'].map(n=>gltf.scene.getObjectByName('panel-'+n));this.launchers=['right','left'].map(n=>gltf.scene.getObjectByName('launcher-'+n));this.ports=[];this.glows=[];for(let i=0;i<4;i++)for(const side of ['right','left']){this.ports.push(gltf.scene.getObjectByName('port-'+side+'-'+Math.floor(i/2)+'-'+i%2));this.glows.push(gltf.scene.getObjectByName('launcher-glow-'+side+'-'+Math.floor(i/2)+'-'+i%2));}if(this.ports.some(p=>!p)||this.panels.some(p=>!p))throw Error('미사일 발사구 모델 누락');}
  update(context,open,charge){if(!this.panels)return;this.group.visible=open>.001;this.group.position.copy(context.chestPosition??context.origin.clone().add(V(0,1.37,0)));if(context.chestQuaternion)this.group.quaternion.copy(context.chestQuaternion);else this.group.rotation.y=context.yaw+Math.PI;this.panels.forEach((p,i)=>{p.rotation.y=(i?1:-1)*open*1.41;});this.launchers.forEach(p=>p.visible=open>.15);this.glows.forEach(g=>{g.material.emissiveIntensity=.12+charge*3.8;});context.setChestOpen?.(open);this.group.updateMatrixWorld(true);}
  port(index){return this.ports[index].getWorldPosition(V());}
  stop(context){this.group.visible=false;context?.setChestOpen?.(0);}
  dispose(){this.disposed=true;disposeVisual(this.group);}
}

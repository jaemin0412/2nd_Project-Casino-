import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export function disposeTree(root) {
  const geometries=new Set(), materials=new Set(), textures=new Set();
  root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.skeleton)o.skeleton.dispose();for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});
  for(const value of geometries)value.dispose();for(const value of materials)value.dispose();for(const value of textures)value.dispose();
}

export class HulkEffects {
  constructor(scene) {
    this.scene=scene;this.entries=[];this.disposed=false;
    this.loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.models={};
  }
  async load() {
    await Promise.all(['jumpcrash','wallcrash'].map(async name=>{
      const gltf=await this.loader.loadAsync('/models/skins/hulk-'+name+'.glb');
      if(this.disposed){disposeTree(gltf.scene);return;}
      const model=gltf.scene;const bounds=new THREE.Box3().setFromObject(model);const size=bounds.getSize(new THREE.Vector3());const center=bounds.getCenter(new THREE.Vector3());
      const group=new THREE.Group();model.position.sub(center);group.add(model);group.scale.setScalar(3.2/Math.max(size.x,size.y,size.z,.01));
      group.visible=false;this.scene.add(group);this.models[name]=group;
    }));
  }
  crash(name,position,yaw) {
    const group=this.models[name];if(!group)return;
    group.position.copy(position);group.rotation.set(0,yaw,0);group.visible=true;
    this.entries=this.entries.filter(e=>e.group!==group);this.entries.push({group,age:0,duration:1.8,permanent:true});
  }
  wave(position,yaw) {
    const group=new THREE.Group();group.position.copy(position);group.rotation.y=yaw;
    for(let i=0;i<3;i++){
      const mat=new THREE.MeshBasicMaterial({color:0x5dff52,transparent:true,opacity:.65,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.45,.035,8,40),mat);ring.position.z=-i*.35;group.add(ring);
    }
    this.scene.add(group);this.entries.push({group,age:0,duration:.8});
  }
  update(dt) {
    for(const e of this.entries){e.age+=dt;const t=e.age/e.duration;if(e.permanent){e.group.visible=t<1;continue;}
      e.group.children.forEach((ring,i)=>{ring.position.z=-t*5.5-i*.45;ring.scale.setScalar(1+t*4);ring.material.opacity=Math.max(0,(1-t)*.72);});
    }
    this.entries=this.entries.filter(e=>{if(e.age<e.duration)return true;if(!e.permanent){disposeTree(e.group);e.group.removeFromParent();}return false;});
  }
  stop(){for(const e of this.entries){e.group.visible=false;if(!e.permanent){disposeTree(e.group);e.group.removeFromParent();}}this.entries=[];}
  dispose(){this.disposed=true;this.stop();for(const g of Object.values(this.models)){disposeTree(g);g.removeFromParent();}}
}

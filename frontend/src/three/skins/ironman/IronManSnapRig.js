import * as THREE from 'three';
import { V, clamp } from '../combat/CombatVisuals.js';

const FINGERS=['Thumb','Index','Middle','Ring','Pinky'];
const bone=(model,name)=>model.getObjectByName('mixamorig'+name);
const world=o=>o.getWorldPosition(V());
const segmentDistance=(p,a,b)=>{const d=b.clone().sub(a);const t=clamp(p.clone().sub(a).dot(d)/Math.max(.000001,d.lengthSq()),0,1);return {t,distance:p.distanceTo(a.clone().addScaledVector(d,t))};};

// The original GLB has finger bones but zero finger influences. Keep the
// original buffers and swap only a small, validated right-hand weight set
// while the snap clip is playing. No body geometry or other clips are edited.
export class IronManSnapRig {
  constructor(model){
    this.mesh=null;model.traverse(o=>{if(o.isSkinnedMesh&&!this.mesh)this.mesh=o;});if(!this.mesh)throw Error('아이언맨 손 리깅 없음');
    const m=this.mesh,g=m.geometry,s=m.skeleton;model.updateMatrixWorld(true);s.update();this.originalIndex=g.attributes.skinIndex;this.originalWeight=g.attributes.skinWeight;
    const wrist=s.bones.findIndex(b=>b.name==='mixamorigRightHand'),chains=FINGERS.map(f=>({name:f,ids:[1,2,3,4].map(i=>s.bones.findIndex(b=>b.name==='mixamorigRightHand'+f+i))}));
        // The suit hand mesh is already swept forward while the unused Mixamo
    // finger chains are in a straight T-pose. Align only the finger bind
    // chains to the measured gauntlet before calculating weights.
    const wristBone=s.bones[wrist],wristPos=world(wristBone),align=new THREE.Quaternion().setFromUnitVectors(V(-1,0,0),V(0,0,1));
    const correctedIds=chains.flatMap(c=>c.ids).filter(i=>i>=0);const oldWorld=new Map(correctedIds.map(i=>[i,s.bones[i].matrixWorld.clone()]));
    this.bindChanges=[];for(const i of correctedIds){const b=s.bones[i],before=oldWorld.get(i),pos=V(),q=new THREE.Quaternion(),scale=V();before.decompose(pos,q,scale);pos.sub(wristPos).multiplyScalar(1.2).applyQuaternion(align).add(wristPos).add(V(0,.025,.075));q.premultiply(align);const desired=new THREE.Matrix4().compose(pos,q,scale);const local=b.parent.matrixWorld.clone().invert().multiply(desired);const record={bone:b,index:i,originalPosition:b.position.clone(),originalQuaternion:b.quaternion.clone(),originalInverse:s.boneInverses[i].clone()};local.decompose(b.position,b.quaternion,b.scale);b.updateMatrixWorld(true);record.position=b.position.clone();record.quaternion=b.quaternion.clone();record.inverse=desired.clone().invert().multiply(before).multiply(record.originalInverse);s.boneInverses[i].copy(record.inverse);this.bindChanges.push(record);}
    const segments=chains.flatMap(({name,ids})=>ids.slice(0,-1).map((a,i)=>({name,a,b:ids[i+1],start:world(s.bones[a]),end:world(s.bones[ids[i+1]]),ordinal:i}))).filter(x=>x.a>=0&&x.b>=0);
    const pos=g.attributes.position,indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);this.changed=0;this.influences={};
    for(let i=0;i<pos.count;i++){
      const values=new Map();for(let k=0;k<4;k++){const j=this.originalIndex.getComponent(i,k),w=this.originalWeight.getComponent(i,k);if(w>0)values.set(j,(values.get(j)||0)+w);}const old=values.get(wrist)||0;
      if(old>.05){const p=m.applyBoneTransform(i,V().fromBufferAttribute(pos,i)).applyMatrix4(m.matrixWorld);let nearest=null;for(const segment of segments){const hit=segmentDistance(p,segment.start,segment.end);if(!nearest||hit.distance<nearest.distance)nearest={...segment,...hit};}
        if(nearest&&nearest.distance<.044){const edge=clamp((.044-nearest.distance)/.021,0,1);const base=nearest.ordinal===0?clamp(nearest.t*2.6+.14,0,1):1;const amount=old*edge*base;const blend=nearest.t*.48;values.set(wrist,old-amount);values.set(nearest.a,(values.get(nearest.a)||0)+amount*(1-blend));values.set(nearest.b,(values.get(nearest.b)||0)+amount*blend);if(amount>.03){this.changed++;this.influences[nearest.name]=(this.influences[nearest.name]||0)+1;}}
      }
      const selected=[...values].filter(([,w])=>w>.00001).sort((a,b)=>b[1]-a[1]).slice(0,4);const sum=selected.reduce((a,[,w])=>a+w,0)||1;selected.forEach(([j,w],k)=>{indices[i*4+k]=j;weights[i*4+k]=w/sum;});
    }
    this.snapIndex=new THREE.Uint16BufferAttribute(indices,4);this.snapWeight=new THREE.Float32BufferAttribute(weights,4);
    this.ready=this.changed>100&&FINGERS.every(n=>this.influences[n]>3);
    for(const c of this.bindChanges){c.bone.position.copy(c.originalPosition);c.bone.quaternion.copy(c.originalQuaternion);s.boneInverses[c.index].copy(c.originalInverse);}model.updateMatrixWorld(true);s.update();
  }
  enable(){if(!this.ready)return false;for(const c of this.bindChanges){c.bone.position.copy(c.position);c.bone.quaternion.copy(c.quaternion);this.mesh.skeleton.boneInverses[c.index].copy(c.inverse);}this.mesh.updateWorldMatrix(true,true);this.mesh.skeleton.update();this.mesh.geometry.setAttribute('skinIndex',this.snapIndex);this.mesh.geometry.setAttribute('skinWeight',this.snapWeight);this.enabled=true;return true;}
  disable(){if(!this.enabled)return;for(const c of this.bindChanges){c.bone.position.copy(c.originalPosition);c.bone.quaternion.copy(c.originalQuaternion);this.mesh.skeleton.boneInverses[c.index].copy(c.originalInverse);}this.mesh.updateWorldMatrix(true,true);this.mesh.skeleton.update();this.mesh.geometry.setAttribute('skinIndex',this.originalIndex);this.mesh.geometry.setAttribute('skinWeight',this.originalWeight);this.enabled=false;}
  dispose(){this.disable();}
}

import * as THREE from 'three';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const BONE_NAMES=['Hip','Waist','Spine01','Spine02','NeckTwist01','Head','L_Clavicle','R_Clavicle','L_Upperarm','L_Forearm','L_Hand','R_Upperarm','R_Forearm','R_Hand','L_Thigh','L_Calf','L_Foot','R_Thigh','R_Calf','R_Foot'];
const get=(model,name)=>model.getObjectByName(name);
const world=o=>o.getWorldPosition(V());

function aim(bone,child,target){
  if(!bone||!child)return;
  const start=world(bone),from=world(child).sub(start).normalize(),to=target.clone().sub(start).normalize();
  if(from.lengthSq()<.5||to.lengthSq()<.5)return;
  const desired=bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromUnitVectors(from,to));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired)).normalize();
  bone.updateMatrixWorld(true);
}

// Two-bone reach: keep original bone lengths, bend the elbow toward a stable pole.
function reach(model,side,target,pole){
  const arm=get(model,side+'_Upperarm'),fore=get(model,side+'_Forearm'),hand=get(model,side+'_Hand');
  if(!arm||!fore||!hand)return;
  const shoulder=world(arm),upper=world(fore).distanceTo(shoulder),lower=world(hand).distanceTo(world(fore));
  const axis=target.clone().sub(shoulder);const dist=THREE.MathUtils.clamp(axis.length(),Math.abs(upper-lower)+.0001,upper+lower-.0001);
  axis.normalize();const elbowOffset=(upper*upper-lower*lower+dist*dist)/(2*dist);
  const bend=pole.clone().sub(shoulder);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  const elbow=shoulder.clone().addScaledVector(axis,elbowOffset).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-elbowOffset*elbowOffset)));
  const handTarget=shoulder.clone().addScaledVector(axis,dist);
  aim(arm,fore,elbow);aim(fore,hand,handTarget);
}

function makeClip(model,idle,name,frames,height,fistClip){
  const fingers=name==='gamma'?['L','R'].flatMap(side=>['Pinky','Ring','Mid','Index','Thumb'].flatMap(f=>[side+'_'+f+'1',side+'_'+f+'2'])):[];
  const bones=[...BONE_NAMES,...fingers].map(n=>get(model,n)).filter(Boolean);const original=bones.map(b=>b.quaternion.clone());
  const mixer=new THREE.AnimationMixer(model);const idleAction=mixer.clipAction(idle).play();mixer.update(0);model.updateMatrixWorld(true);
  const rest=bones.map(b=>b.quaternion.clone());idleAction.stop();mixer.uncacheRoot(model);
  let fists=null;if(fistClip){const fm=new THREE.AnimationMixer(model);fm.clipAction(fistClip).play();fm.setTime(.95);fists=bones.map(b=>b.quaternion.clone());fm.stopAllAction();fm.uncacheRoot(model);}
  const root=model.getWorldPosition(V());const h=height;
  const origin=get(model,'Hip');const base=world(origin),hipRest=origin.position.clone();const values=bones.map(()=>[]);const times=[],hips=[];const footTargets=['L','R'].map(side=>world(get(model,side+'_Foot')));
  const target=(x,y,z)=>V(root.x+x*h,base.y+y*h,root.z+z*h);
  for(const frame of frames){
    bones.forEach((b,i)=>b.quaternion.copy(rest[i]));origin.position.copy(hipRest);model.updateMatrixWorld(true);
    if(frame.drop){origin.position.copy(origin.parent.worldToLocal(base.clone().add(V(0,-frame.drop,0))));origin.updateMatrixWorld(true);for(let i=0;i<2;i++){const side=i?'R':'L',thigh=get(model,side+'_Thigh'),calf=get(model,side+'_Calf'),foot=get(model,side+'_Foot');const target=footTargets[i].clone(),root=world(thigh),a=world(calf).distanceTo(root),b=world(foot).distanceTo(world(calf)),axis=target.clone().sub(root),dist=THREE.MathUtils.clamp(axis.length(),Math.abs(a-b)+.01,a+b-.01);axis.normalize();const middle=(a*a-b*b+dist*dist)/(2*dist);const bend=V(0,0,1).addScaledVector(axis,-axis.z).normalize();aim(thigh,calf,root.clone().addScaledVector(axis,middle).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-middle*middle))));aim(calf,foot,target);}}
    if(fists&&frame.t>0&&frame.t<2.7)bones.forEach((b,i)=>{if(fingers.includes(b.name))b.quaternion.copy(fists[i]);});
    if(frame.lean){const spine=get(model,'Waist'),child=get(model,'Spine01');aim(spine,child,world(spine).add(V(0,1,frame.lean)));}
    if(frame.left)reach(model,'L',target(...frame.left),target(.45,-.06,-.08));
    if(frame.right)reach(model,'R',target(...frame.right),target(-.45,-.06,-.08));
    times.push(frame.t);hips.push(...origin.position.toArray());
    bones.forEach((b,i)=>{const q=b.quaternion.clone();const out=values[i];if(out.length&&q.dot(new THREE.Quaternion().fromArray(out,out.length-4))<0)q.set(-q.x,-q.y,-q.z,-q.w);out.push(...q.toArray());});
  }
  bones.forEach((b,i)=>b.quaternion.copy(original[i]));origin.position.copy(hipRest);model.updateMatrixWorld(true);
  const tracks=bones.map((b,i)=>new THREE.QuaternionKeyframeTrack(b.name+'.quaternion',times,values[i]));if(name==='gamma')tracks.push(new THREE.VectorKeyframeTrack(origin.name+'.position',times,hips));return new THREE.AnimationClip(name,frames.at(-1).t,tracks);
}

export function buildSasukeSkills(model,idle){
  return [makeClip(model,idle,'fireball',[
    {t:0},{t:.28,left:[.045,.14,.23],right:[-.045,.14,.23]},{t:.59,left:[.025,.19,.24],right:[-.025,.19,.24]},
    {t:.89,left:[.06,.24,.23],right:[.015,.28,.24],lean:.13},{t:1.32,left:[.08,.20,.25],right:[.03,.27,.28],lean:.18},{t:1.8}
  ],1.75),makeClip(model,idle,'kirin',[
    {t:0},{t:.38,right:[-.18,.44,.07],left:[.22,.0,.08]},{t:.6,right:[-.24,.56,.20],left:[.19,.02,.13]},
    {t:1.3,right:[-.24,.56,.20],left:[.16,.02,.12]},{t:1.55,right:[-.13,.24,.4],left:[.18,.01,.14],lean:.22},
    {t:1.7,right:[-.09,-.08,.33],left:[.2,-.06,.16],lean:.45},{t:2.25,right:[-.12,-.04,.21],lean:.15},{t:3.2}
  ],1.75)];
}

export function buildHulkSkills(model,idle,hook){
  return [makeClip(model,idle,'gamma',[
    {t:0},{t:.42,left:[.31,.04,.25],right:[-.31,.04,.25],lean:.12},{t:.9,left:[.27,.17,.22],right:[-.27,.17,.22]},
    {t:1.35,left:[.20,.57,.05],right:[-.20,.57,.05]},{t:1.5,left:[.18,.58,.18],right:[-.18,.58,.18]},
    {t:1.7,left:[.16,-.48,.28],right:[-.16,-.48,.28],lean:1.9,drop:.72},{t:2.15,left:[.19,-.40,.32],right:[-.19,-.40,.32],lean:1.4,drop:.52},{t:2.7,lean:.22},{t:3.2}
  ],3.2,hook)];
}

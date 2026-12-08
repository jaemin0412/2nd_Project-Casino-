import * as T from 'three';

// Local bone animation. No remote motion-generation or additional credits are used.
export class DealerMotion {
  constructor(root){
    this.root=root;this.rest=new Map();this.arms={};
    root.traverse(o=>{if(o.isBone)this.rest.set(o,o.quaternion.clone());});
    const bone=suffix=>{let found;root.traverse(o=>{if(o.isBone&&o.name.endsWith(suffix))found=o;});return found;};
    for(const side of ['Left','Right'])this.arms[side]={hand:bone(side+'Hand'),chain:[bone(side+'ForeArm'),bone(side+'Arm'),bone(side+'Shoulder')]};
    this.spine=bone('Spine1');
  }
  solve(side,target,alpha){
    const arm=this.arms[side];if(!arm.hand||arm.chain.some(b=>!b))return;
    const previous=arm.chain.map(b=>b.quaternion.clone());
    arm.chain.forEach(b=>b.quaternion.copy(this.rest.get(b)));this.root.updateMatrixWorld(true);
    for(let pass=0;pass<9;pass++)for(const joint of arm.chain){
      const origin=joint.getWorldPosition(new T.Vector3());
      const a=arm.hand.getWorldPosition(new T.Vector3()).sub(origin).normalize(),b=target.clone().sub(origin).normalize();
      if(a.lengthSq()<0.5||b.lengthSq()<0.5)continue;
      const rotation=new T.Quaternion().setFromUnitVectors(a,b);
      const world=joint.getWorldQuaternion(new T.Quaternion());
      const parent=joint.parent.getWorldQuaternion(new T.Quaternion()).invert();
      joint.quaternion.copy(parent.multiply(rotation.multiply(world)));
      const rest=this.rest.get(joint),relative=rest.clone().invert().multiply(joint.quaternion);
      const angle=relative.angleTo(new T.Quaternion()),limit=joint===arm.chain[2]?0.6:2.0;
      if(angle>limit)joint.quaternion.copy(rest).multiply(new T.Quaternion().slerp(relative,limit/angle));
      joint.updateMatrixWorld(true);
    }
    arm.chain.forEach((b,i)=>b.quaternion.copy(previous[i].slerp(b.quaternion,alpha)));
    this.root.updateMatrixWorld(true);
  }
  update(phase,elapsed,delta){
    if(this.spine)this.spine.quaternion.copy(this.rest.get(this.spine)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0.025+Math.sin(elapsed*1.5)*0.004,0,0)));
    const targets={Right:new T.Vector3(-0.15,1.035,-1.02),Left:new T.Vector3(0.15,1.035,-1.02)};
    if(phase==='SHUFFLING')for(const side of ['Right','Left']){const sign=side==='Right'?-1:1;targets[side].set(sign*(0.07+0.04*Math.sin(elapsed*7)),1.035+0.025*Math.sin(elapsed*7+sign),-1.02);}
    if(['DEALING','FIRST_OPEN','REVEAL'].includes(phase)){
      const period=phase==='DEALING'?0.6:0.9,index=Math.floor(elapsed/period),side=index%2?'Left':'Right';
      const progress=(elapsed%period)/period,wave=Math.sin(progress*Math.PI);
      targets[side].x+=(side==='Right'?-1:1)*0.20*wave;
      targets[side].z+=0.10*wave;targets[side].y+=0.06*wave;
    }
    const alpha=1-Math.exp(-delta*13);
    this.solve('Right',targets.Right,alpha);this.solve('Left',targets.Left,alpha);
  }
}

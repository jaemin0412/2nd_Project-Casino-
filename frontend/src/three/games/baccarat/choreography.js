import * as T from 'three';
const clamp=T.MathUtils.clamp;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const cardTarget=(side,index)=>new T.Vector3((side==='player'?-.49:.24)+index*.23,.936,-.91);
export function revealProgress(phase,time,id){
  if(phase==='RESULT'||phase==='BETTING'&&id<2||phase==='REVEAL'&&id<2)return 1;
  if(phase==='FIRST_OPEN'&&id<2)return smooth((time-id*.35-.15)/.75);
  if(phase==='REVEAL'&&id>=2)return smooth((time-(id-2)*.8-.15)/.9);
  return 0;
}
export function shufflePose(time,sign){
  const split=smooth((time-.2)/.55),riffle=smooth((time-.9)/.85),merge=smooth((time-1.8)/.65),square=smooth((time-2.75)/.6);
  const bend=Math.sin(riffle*Math.PI)*.026+Math.sin(Math.PI*smooth((time-2.15)/.6))*.019;
  return {x:sign*(.09+.065*split)*(1-merge*.66),y:1.085+Math.sin(split*Math.PI)*.035,z:-1.24+square*.025,yaw:sign*.22*split*(1-square),bend,merge,riffle};
}
export function dealPose(time,id){
  const local=time-id*.63,p=clamp(local/.63,0,1),side=id%2?'banker':'player',target=cardTarget(side,Math.floor(id/2));
  // Move to the hand first, then slide flat along the felt; no flying card arc.
  const release=smooth((p-.25)/.58),position=new T.Vector3(-.12,.956,-1.1).lerp(target,release);
  position.y+=Math.sin(p*Math.PI)*.012;
  return {visible:local>=0,position,p,release};
}
export function dealerTargets(phase,time){
  const right=new T.Vector3(-.16,1.035,-1.16),left=new T.Vector3(.16,1.05,-1.23);
  if(phase==='SHUFFLING')for(const [target,sign]of [[right,-1],[left,1]]){const p=shufflePose(time,sign);target.set(p.x+sign*.055,p.y+.015,p.z);}
  if(phase==='DEALING'){
    const id=Math.min(3,Math.floor(time/.63)),p=clamp((time-id*.63)/.63,0,1),card=dealPose(time,id);
    right.lerp(card.position.clone().add(new T.Vector3(.025,.04,-.04)),Math.sin(Math.PI*p)**.6);left.set(.12,1.015,-1.17);
  }
  if(phase==='FIRST_OPEN'||phase==='REVEAL'){
    const start=phase==='FIRST_OPEN'?0:2,count=phase==='FIRST_OPEN'?2:6,period=phase==='FIRST_OPEN'?.7:.8;
    const id=start+Math.floor(time/period),p=time%period/period;
    if(id<count){const target=cardTarget(id%2?'banker':'player',Math.floor(id/2));target.y=1.015+Math.sin(p*Math.PI)*.04;target.z-=.035;(id%2?left:right).lerp(target,Math.sin(Math.PI*p)**.55);}
  }
  return {Right:right,Left:left};
}

import * as T from 'three';
const clamp=T.MathUtils.clamp;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const cardTarget=(side,index)=>new T.Vector3((side==='player'?-0.54:0.25)+index*0.23,0.936,-0.90);
export function revealProgress(phase,time,id){
  if(phase==='RESULT'||phase==='BETTING'&&id<2||phase==='REVEAL'&&id<2)return 1;
  if(phase==='FIRST_OPEN'&&id<2)return smooth((time-id*0.35-0.15)/0.75);
  if(phase==='REVEAL'&&id>=2)return smooth((time-(id-2)*0.8-0.15)/0.9);
  return 0;
}
export function shufflePose(time,sign){
  // Split, riffle in place, a shallow bridge, square. All packets stay over felt.
  const split=smooth((time-0.25)/0.5),merge=smooth((time-1.65)/0.65),square=smooth((time-2.6)/0.7);
  const riffle=Math.sin(Math.PI*smooth((time-0.8)/0.85));
  const bridge=Math.sin(Math.PI*smooth((time-2.1)/0.65));
  return {x:sign*(0.105+0.08*split)*(1-merge),y:1.015+riffle*0.018+bridge*0.018,z:-1.1,
    yaw:sign*0.20*split*(1-square),bend:riffle*0.023+bridge*0.032,merge};
}
export function dealerTargets(phase,time){
  const right=new T.Vector3(-0.20,1.035,-1.05),left=new T.Vector3(0.20,1.035,-1.05);
  if(phase==='SHUFFLING')for(const [target,sign]of [[right,-1],[left,1]]){const p=shufflePose(time,sign);target.set(p.x+sign*0.10,p.y+0.018,p.z+0.035);}
  if(phase==='DEALING'){
    const id=Math.min(3,Math.floor(time/0.63)),p=clamp((time-id*0.63)/0.63,0,1);
    const target=cardTarget(id%2?'banker':'player',Math.floor(id/2));target.y=1.025;
    right.lerp(target,Math.sin(Math.PI*p)**2);
    left.set(0.08,1.04,-1.15);
  }
  if(phase==='FIRST_OPEN'||phase==='REVEAL'){
    const offset=phase==='FIRST_OPEN'?0:2,period=phase==='FIRST_OPEN'?0.7:0.8;
    const id=offset+Math.floor(time/period),p=(time%period)/period;
    if(id<(phase==='FIRST_OPEN'?2:6)){
      const side=id%2?'banker':'player',target=cardTarget(side,Math.floor(id/2));
      target.y=1.035+Math.sin(Math.PI*p)*0.065;target.z+=0.06;
      (side==='player'?right:left).lerp(target,Math.sin(Math.PI*p)**0.5);
    }
  }
  return {Right:right,Left:left};
}

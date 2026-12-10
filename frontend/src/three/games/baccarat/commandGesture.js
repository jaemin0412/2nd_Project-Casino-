export const HAND_LOSS_GRACE_MS=1500;
const length=(a,b,aspect=1)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y,((a.z??0)-(b.z??0))*.35);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function handShape(points,aspect=4/3){
  if(points?.length!==21||points.some(p=>![p.x,p.y,p.z??0].every(Number.isFinite)))return 'none';
  const palm=length(points[0],points[9],aspect);if(palm<.025)return 'none';
  let extended=0,folded=0;
  for(const mcp of [5,9,13,17]){
    const [a,b,c]=[points[mcp],points[mcp+1],points[mcp+3]];
    const u=[(a.x-b.x)*aspect,a.y-b.y],v=[(c.x-b.x)*aspect,c.y-b.y];
    const angle=Math.acos(clamp((u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1),-1,1));
    if(angle>2.35&&length(points[0],c,aspect)>length(points[0],b,aspect)*1.1)extended++;
    if(angle<1.85||length(a,c,aspect)<palm*.48)folded++;
  }
  return extended>=3?'open':folded>=3?'fist':'neutral';
}

// Discrete commands: one stroke, one action. A held fist never repeats.
export class CommandGesture {
  constructor(){this.reset();}
  reset(){this.center=null;this.lastSeen=-Infinity;this.pose='none';this.poseSince=0;this.openSince=null;this.openReady=false;this.fistLatch=false;this.awaitCenter=false;this.cooldown=-Infinity;this.filtered=null;this.lastTime=0;}
  update({points,confidence=1,aspect=4/3,now}){
    const pose=confidence>=.4?handShape(points,aspect):'none';
    if(pose==='none'){const lost=now-this.lastSeen>HAND_LOSS_GRACE_MS;if(lost)this.reset();return {present:false,lost};}
    const center=[0,5,9,13,17].reduce((a,i)=>({x:a.x+(1-points[i].x)/5,y:a.y+points[i].y/5}),{x:0,y:0});
    const dt=Math.min(.12,Math.max(.016,(now-(this.lastTime||now-50))/1000)),a=1-Math.exp(-dt*22);
    this.filtered??={...center};this.filtered.x+=(center.x-this.filtered.x)*a;this.filtered.y+=(center.y-this.filtered.y)*a;
    this.lastTime=now;this.lastSeen=now;
    if(pose!==this.pose){this.pose=pose;this.poseSince=now;}
    if(pose==='open'){
      this.openSince??=now;
      if(now-this.openSince>=100){this.openReady=true;this.fistLatch=false;this.center??={...this.filtered};}
    }else this.openSince=null;
    if(pose==='fist'&&this.openReady&&!this.fistLatch&&now-this.poseSince>=110&&now>=this.cooldown){
      this.fistLatch=true;this.openReady=false;this.cooldown=now+350;return {present:true,pose,command:'grip'};
    }
    if(pose!=='open'||!this.center)return {present:true,pose,ready:this.openReady};
    const dx=this.filtered.x-this.center.x,dy=this.filtered.y-this.center.y;
    if(this.awaitCenter){if(Math.abs(dx)<.035&&Math.abs(dy)<.04)this.awaitCenter=false;return {present:true,pose,returnToCenter:this.awaitCenter};}
    if(now<this.cooldown||!this.openReady)return {present:true,pose};
    let command;
    if(dy>.085&&dy>Math.abs(dx)*1.2)command='cancel';
    else if(Math.abs(dx)>.07&&Math.abs(dx)>Math.abs(dy)*1.15)command=dx>0?'right':'left';
    if(command){this.awaitCenter=true;this.cooldown=now+450;return {present:true,pose,command,returnToCenter:true};}
    return {present:true,pose,ready:true};
  }
}

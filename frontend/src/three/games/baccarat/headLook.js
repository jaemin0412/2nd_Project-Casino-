const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dead=(v,n)=>Math.sign(v)*Math.max(0,Math.abs(v)-n);

export class HeadLook {
  constructor(){this.reset();this.gain=1.25;this.reverse=false;this.enabled=true;}
  reset(){this.neutral=null;this.raw=null;this.target={yaw:0,pitch:0};this.value={yaw:0,pitch:0};this.filtered=null;this.lastSeen=-Infinity;this.matrixMode=null;}
  calibrate(){if(!this.raw)return false;this.neutral={...this.raw};this.target={yaw:0,pitch:0};this.filtered={...this.raw};return true;}
  frame(face,now,pose){
    let raw;
    if(pose&&Number.isFinite(pose.yaw)&&Number.isFinite(pose.pitch)){
      if(this.matrixMode===false)this.neutral=null;this.matrixMode=true;raw={x:pose.yaw,y:pose.pitch};
    }else{
      if(this.matrixMode===true)return false;
      if(!face?.[263]||!face[152])return false;
      const a=face[33],b=face[263],n=face[1],chin=face[152],width=Math.hypot(a.x-b.x,a.y-b.y),midY=(a.y+b.y)/2,height=Math.abs(chin.y-midY);
      if(width<.04||height<.05)return false;
      this.matrixMode=false;raw={x:(n.x-(a.x+b.x)/2)/width,y:-(n.y-midY)/height};
    }
    if(Math.abs(raw.x)>1.3||Math.abs(raw.y)>1.3)return false;
    const gap=now-this.lastSeen,dt=Math.min(.18,Math.max(.025,gap/1000));this.lastSeen=now;this.raw=raw;
    this.neutral??={...raw};
    if(!this.filtered||gap>650)this.filtered={...raw};
    const alpha=1-Math.exp(-dt*18);
    for(const k of ['x','y'])this.filtered[k]+=(raw[k]-this.filtered[k])*alpha;
    const threshold=this.matrixMode ? .035 : .04,scale=this.matrixMode?1:1.5;
    this.target.yaw=clamp(dead(this.filtered.x-this.neutral.x,threshold)*this.gain*scale*(this.reverse?-1:1),-.28,.28);
    this.target.pitch=clamp(dead(this.filtered.y-this.neutral.y,threshold)*this.gain*scale*.75,-.12,.15);
    return true;
  }
  update(dt){const a=1-Math.exp(-Math.min(dt,.25)*14);for(const k of ['yaw','pitch'])this.value[k]+=((this.enabled?this.target[k]:0)-this.value[k])*a;return this.value;}
}

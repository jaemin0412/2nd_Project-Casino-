const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dead=v=>Math.sign(v)*Math.max(0,Math.abs(v)-0.025);

// Same nose/eye/chin ratios as casino_motion_test; no eye-gaze guessing.
export class HeadLook {
  constructor(){this.reset();this.gain=2;this.reverse=false;this.enabled=true;}
  reset(){this.neutral=null;this.raw=null;this.target={yaw:0,pitch:0};this.value={yaw:0,pitch:0};this.lastSeen=-Infinity;}
  calibrate(){if(!this.raw)return false;this.neutral={...this.raw};this.target={yaw:0,pitch:0};return true;}
  frame(face,now){
    if(!face?.[263]||!face[152])return false;
    const a=face[33],b=face[263],n=face[1],chin=face[152];
    const width=Math.hypot(a.x-b.x,a.y-b.y),midY=(a.y+b.y)/2,height=Math.abs(chin.y-midY);
    if(width<0.035||height<0.045)return false;
    this.raw={x:(n.x-(a.x+b.x)/2)/width,y:(n.y-midY)/height};
    this.neutral??={...this.raw};this.lastSeen=now;
    this.target.yaw=clamp(dead(this.raw.x-this.neutral.x)*this.gain*2.1*(this.reverse?-1:1),-0.65,0.65);
    this.target.pitch=clamp(-dead(this.raw.y-this.neutral.y)*this.gain*1.9,-0.24,0.3);
    return true;
  }
  update(dt){const a=1-Math.exp(-dt*9);for(const k of ['yaw','pitch'])this.value[k]+=((this.enabled?this.target[k]:0)-this.value[k])*a;return this.value;}
}

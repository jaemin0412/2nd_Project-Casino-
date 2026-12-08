const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export class ChipGesture {
  constructor(){this.reset();}
  reset(){this.armed=false;this.held=false;this.openSince=null;this.closedSince=null;this.aimSince=null;this.lastSeen=-Infinity;}
  update({points,world,overChip,now,confidence=1}){
    if(!points||points.length!==21||!world||world.length!==21||confidence<0.55){
      if(now-this.lastSeen>250){const cancelled=this.held;this.reset();return {present:false,cancelled};}
      return {present:false};
    }
    const width=distance(world[5],world[17]);
    if(!Number.isFinite(width)||width<0.015||width>0.22)return {present:false};
    this.lastSeen=now;const ratio=distance(world[4],world[8])/width;
    if(ratio>0.7){this.openSince??=now;this.closedSince=null;if(now-this.openSince>65){
      if(this.held){this.held=false;this.armed=false;this.aimSince=null;return {present:true,released:true};}
      this.armed=true;
    }}else this.openSince=null;
    if(!overChip&&!this.held)this.aimSince=null;
    if(overChip&&this.armed)this.aimSince??=now;
    if(ratio<0.36&&overChip&&this.armed&&now-(this.aimSince??now)>100){
      this.closedSince??=now;if(now-this.closedSince>45){this.held=true;this.armed=false;this.openSince=null;return {present:true,grabbed:true};}
    }else if(!this.held){this.closedSince=null;if(ratio<0.36){this.armed=false;this.aimSince=null;}};
    return {present:true,held:this.held,ready:this.armed&&overChip&&now-(this.aimSince??now)>100};
  }
}

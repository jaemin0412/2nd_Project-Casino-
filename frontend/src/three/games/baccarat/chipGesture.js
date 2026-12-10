const dist=(a,b,aspect=1)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y);
export class ChipGesture {
  constructor(){this.reset();}
  reset(){this.armed=false;this.held=false;this.openSince=null;this.closedSince=null;this.closingOver=false;this.lastSeen=-Infinity;}
  update({points,world,overChip,now,confidence=1,aspect=4/3}){
    if(points?.length!==21||confidence<0.4){
      if(now-this.lastSeen>400){const cancelled=this.held;this.reset();return {present:false,cancelled};}
      return {present:false};
    }
    const width=dist(points[5],points[17],aspect);if(width<0.018||!Number.isFinite(width))return {present:false};
    this.lastSeen=now;
    // Screen-space ratio tolerates imperfect metric depth at the edge of a webcam.
    const ratio=dist(points[4],points[8],aspect)/width;
    if(ratio>0.64){
      this.openSince??=now;this.closedSince=null;this.closingOver=false;
      if(now-this.openSince>=60){
        if(this.held){this.held=false;this.armed=false;return {present:true,released:true};}
        this.armed=true;
      }
    }else this.openSince=null;
    if(ratio<0.40&&!this.held){
      if(this.closedSince===null){this.closedSince=now;this.closingOver=!!overChip&&this.armed;if(!this.closingOver)this.armed=false;}
      if(this.armed&&this.closingOver&&overChip&&now-this.closedSince>=35){this.held=true;this.armed=false;return {present:true,grabbed:true};}
    }else if(ratio>=0.46&&!this.held){this.closedSince=null;this.closingOver=false;}
    return {present:true,held:this.held,ready:this.armed&&overChip,ratio};
  }
}

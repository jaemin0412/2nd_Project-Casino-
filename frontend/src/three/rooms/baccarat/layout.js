export const BACCARAT_LAYOUT = {
  center: [0, 0, -1], topY: 0.88,
  camera: [0, 1.48, 1.35], lookAt: [0, 0.98, -0.7],
};

// Sample the ellipse by distance so chairs are evenly spaced, not just by angle.
const samples = Array.from({length:401},(_,i)=>{
  const angle=-0.06+i/400*(Math.PI+0.12);
  return {x:2.92*Math.cos(angle),z:1.88*Math.sin(angle)};
});
let total=0;
samples.forEach((p,i)=>{if(i)total+=Math.hypot(p.x-samples[i-1].x,p.z-samples[i-1].z);p.distance=total;});
export const baccaratSeatLayout=Array.from({length:10},(_,i)=>{
  const p=samples.find(s=>s.distance>=total*i/9)||samples.at(-1);
  const z=p.z-1;
  return {id:'baccarat-player-'+(i+1),pos:[p.x,0,z],lookAt:[0,0.98,-0.85],rotY:Math.atan2(-p.x,-0.85-z)};
});

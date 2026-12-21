import * as THREE from 'three';

export function receiveHulkScream(velocity, player, source) {
  const dx=player.x-source.currentPos.x, dz=player.z-source.currentPos.z;
  const distance=Math.hypot(dx,dz);
  if(distance<=.05 || distance>6 || Math.abs(player.y-1.7-source.currentPos.y)>=2.5)return false;
  const forward=(-Math.sin(source.currentRotY)*dx-Math.cos(source.currentRotY)*dz)/distance;
  if(forward<=.55)return false;
  velocity.set(dx/distance*12,0,dz/distance*12);
  return true;
}

export function constrainHulkBody(position, colliders, growth) {
  if(!colliders || growth<=0)return;
  const radius=THREE.MathUtils.lerp(.42,.77,growth);
  const feet=position.y-1.7, top=feet+THREE.MathUtils.lerp(1.7,3.2,growth);
  for(const b of colliders.staticBoxes){
    if(Number.isFinite(b.minY)&&(top<=b.minY||feet>=b.maxY-.03))continue;
    const x=THREE.MathUtils.clamp(position.x,b.minX,b.maxX),z=THREE.MathUtils.clamp(position.z,b.minZ,b.maxZ);
    const dx=position.x-x,dz=position.z-z,distance=Math.hypot(dx,dz);
    if(distance>=radius)continue;
    if(distance>.0001){position.x+=dx/distance*(radius-distance);position.z+=dz/distance*(radius-distance);continue;}
    const sides=[position.x-b.minX,b.maxX-position.x,position.z-b.minZ,b.maxZ-position.z];
    const side=sides.indexOf(Math.min(...sides));
    if(side===0)position.x=b.minX-radius;else if(side===1)position.x=b.maxX+radius;else if(side===2)position.z=b.minZ-radius;else position.z=b.maxZ+radius;
  }
}

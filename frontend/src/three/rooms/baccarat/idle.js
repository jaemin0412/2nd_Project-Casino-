import * as T from 'three';
import { DealerMotion } from '../../games/baccarat/dealerMotion.js';

// Exploration uses only a light idle pose; game state stays in the game scene.
export function createBaccaratIdle({group,camera}){
  const dealer=group.children.find(o=>{
    if(!o.userData.isCachedModel)return false;
    const center=new T.Box3().setFromObject(o).getCenter(new T.Vector3());let rigged=false;
    o.traverse(n=>{if(n.isBone&&n.name.endsWith('RightHand'))rigged=true;});
    return rigged&&Math.hypot(center.x,center.z+1.5)<.4;
  });
  if(!dealer)return null;
  const motion=new DealerMotion(dealer);let elapsed=0,dead=false;
  return {update(dt){if(dead)return;elapsed+=dt;motion.presence(Math.hypot(camera.position.x,camera.position.z+1.5)<3.4);motion.update('WAITING',elapsed,dt);},dispose(){dead=true;}};
}

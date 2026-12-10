import * as T from 'three';
import api from '../../../api';
import {DealerMotion} from '../../games/baccarat/dealerMotion.js';
import {createBaccaratCard,bendCard} from './cards.js';
import {shufflePose} from '../../games/baccarat/choreography.js';

export function createBaccaratIdle({group,camera}){
  const decor=group.userData.baccaratDecor,abort=new AbortController();let dead=false,clock=0,step=0,lastFeed=null,received=0;
  const dealer=group.children.find(o=>{if(!o.userData.isCachedModel)return false;const center=new T.Box3().setFromObject(o).getCenter(new T.Vector3());let rigged=false;o.traverse(n=>{if(n.isBone&&n.name.endsWith('RightHand'))rigged=true;});return rigged&&Math.hypot(center.x,center.z+1.5)<.4;});
  const motion=dealer?new DealerMotion(dealer):null;
  const packets=motion?[-1,1].map(sign=>{const pack=new T.Group();pack.visible=false;pack.userData.sign=sign;for(let i=0;i<3;i++){const card=createBaccaratCard('?');card.rotation.x=0;card.children[0].rotation.x=Math.PI;card.scale.setScalar(.78);card.position.y=i*.005;pack.add(card);}group.add(pack);return pack;}):[];
  async function poll(){
    try{const response=await api.get('/baccarat/spectate',{signal:abort.signal,timeout:5000});if(dead)return;lastFeed=response.data.data;received=performance.now();decor?.lounge.setState(lastFeed);}
    catch{if(!dead&&(!lastFeed||performance.now()-received>7000)){lastFeed={live:false,phase:'SHOWTIME',connectionError:true,playerCards:[],bankerCards:[],recentRounds:[]};decor?.lounge.setState(lastFeed);}}
  }
  poll();const timer=setInterval(poll,2000);
  return {update(dt){
    if(dead)return;clock+=dt;step+=dt;const now=performance.now();decor?.lounge.update(now);decor?.attractions.update(camera);
    if(!motion||step<1/30)return;const delta=step;step=0;
    const live=lastFeed?.live&&now-received<7000,showTime=clock%24,phase=live?lastFeed.phase:showTime<3.5?'SHUFFLING':'WAITING';
    const elapsed=live?Math.max(0,(lastFeed.serverTime-lastFeed.phaseStartedAt+now-received)/1000):showTime;
    motion.presence(Math.hypot(camera.position.x,camera.position.z+1.5)<3.4);motion.update(phase,elapsed,delta);
    packets.forEach((pack,i)=>{pack.visible=phase==='SHUFFLING';if(!pack.visible)return;const contact=motion.contact(i?'Left':'Right'),pose=shufflePose(elapsed,pack.userData.sign);if(contact){pack.position.copy(group.worldToLocal(contact));pack.position.y-=.016;pack.position.x-=pack.userData.sign*.015;}pack.rotation.y=pose.yaw;pack.children.forEach(card=>bendCard(card,pose.bend));});
  },dispose(){dead=true;clearInterval(timer);abort.abort();}};
}

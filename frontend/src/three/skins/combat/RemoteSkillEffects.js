import { UltimateController, SPECIAL_ACTIONS } from './UltimateController.js';
import { V, forward } from './CombatVisuals.js';
import { RemoteSkillActor } from './RemoteSkillActor.js';
import { IronManSkin } from '../ironman/IronManSkin.js';
export const IRONMAN_TRANSFORM_ACTIONS=new Set(['ironman-transform-on','ironman-transform-off']);

// Uses the existing action relay without changing the multiplayer server protocol.
export class RemoteSkillEffects {
  constructor(scene,getPlayer,getContext){this.scene=scene;this.getPlayer=getPlayer;this.getContext=getContext;this.active=new Map();this.armors=new Map();this.epoch=0;this.disposed=false;}
  async trigger(socketId,action,roomId){
    if(action.startsWith('ironman-'))return this.triggerIronMan(socketId,action,roomId);
    if(this.disposed||!SPECIAL_ACTIONS.has(action)||this.active.has(socketId))return false;
    const player=this.getPlayer(socketId),ctx=this.getContext();if(!player||player.roomId!==roomId||ctx.room?.id!==roomId)return false;
    const epoch=this.epoch,controller=new UltimateController(this.scene,[action]);const actor=new RemoteSkillActor(this.scene,player,action);const item={controller,actor,action,roomId,pending:true};this.active.set(socketId,item);
    try{await Promise.all([controller.load(),actor.load().catch(()=>false)]);if(this.disposed||epoch!==this.epoch||this.active.get(socketId)!==item){controller.dispose();actor.dispose();return false;}
      const current=this.getPlayer(socketId);if(!current||current.roomId!==roomId){this.remove(socketId);return false;}item.pending=false;actor.start();const ok=controller.start(action,this.contextFor(current,socketId,actor));if(!ok)this.remove(socketId);return ok;
    }catch{if(this.active.get(socketId)===item)this.remove(socketId);else{actor.dispose();controller.dispose();}return false;}
  }
  contextFor(player,id,actor){const context=this.getContext();const origin=player.currentPos.clone(),yaw=player.currentRotY;const dir=forward(yaw);const mouth=origin.clone().add(V(0,1.47,0)).addScaledVector(dir,.16);const right=V(Math.cos(yaw),0,-Math.sin(yaw));const hands=[origin.clone().add(V(0,2.0,0)).addScaledVector(right,-.65),origin.clone().add(V(0,2.0,0)).addScaledVector(right,.65)];return {...context,origin,yaw,mouth:actor?.mouth??mouth,hands:actor?.hands?.every(Boolean)?actor.hands:hands,players:[...(context.players||[]).filter(p=>p!==player),...(context.listenerPosition?[{currentPos:context.listenerPosition.clone().add(V(0,-1.7,0))}]:[])],shake:duration=>{if(context.listenerPosition?.distanceTo(origin)<8)context.shake?.(duration);}};}
async triggerIronMan(id,action,roomId){
    const player=this.getPlayer(id),context=this.getContext();if(this.disposed||!player||player.roomId!==roomId||context.room?.id!==roomId)return false;
    let item=this.armors.get(id);if(!item){if(action==='ironman-transform-off')return false;const skin=new IronManSkin(this.scene,{beam:true,sound:false});item={skin,player,roomId,pending:true,queued:[],last:player.currentPos.clone()};this.armors.set(id,item);try{await skin.load();if(this.armors.get(id)!==item||this.disposed){skin.dispose();return false;}item.pending=false;if(action==='ironman-transform-on')skin.prepareEquipped();skin.setMode('third');skin.syncTransform(player.currentPos,player.currentRotY);}catch{this.removeArmor(id);return false;}}
    else if(item.pending){item.queued.push(action);return true;}
    const accepted=this.runIronMan(id,item,action);for(const queued of item.queued.splice(0))this.runIronMan(id,item,queued);return accepted;
  }
  runIronMan(id,item,action){const {skin,player}=item;const ctx=this.contextFor(player,id);skin.combatContext=ctx;
    if(action==='ironman-transform-on'&&!skin.armored)return skin.toggleArmor(ctx);
    if(action==='ironman-transform-off'&&skin.armored)return skin.toggleArmor(ctx);
    if(action==='ironman-missile')return skin.triggerAction('kick',1);
    if(action==='ironman-snap')return skin.triggerAction('ultimate',1);
    if(action==='ironman-beam')return skin.triggerAction('punch',1.15);
    return false;
  }
  triggerIronManPunch(id){const item=this.armors.get(id);if(!item||item.pending||!item.skin.armored)return false;this.runIronMan(id,item,'ironman-beam');return true;}
  updateArmors(dt){for(const [id,item] of this.armors){const p=this.getPlayer(id);if(!p||p.roomId!==item.roomId||this.getContext().room?.id!==item.roomId){this.removeArmor(id);continue;}if(item.pending)continue;const {skin}=item;const speed=p.currentPos.distanceTo(item.last)/Math.max(.001,dt);item.last.copy(p.currentPos);skin.syncTransform(p.currentPos,p.currentRotY);skin.update(dt,{isMoving:speed>.3,isRunning:speed>4.6});if(skin.isTransforming){p.avatar?.setMode('third');skin.activation.bindHuman(p.avatar?.playerRoot);skin.activation.syncHumanPose();}else if(skin.activeForm){p.avatar?.setMode('first');}else{this.removeArmor(id);}}}
  removeArmor(id){const item=this.armors.get(id);if(!item)return;this.armors.delete(id);item.skin.dispose();item.player.avatar?.setMode('third');}
  update(dt){this.updateArmors(dt);for(const [id,item] of this.active){const player=this.getPlayer(id),context=this.getContext();if(!player||context.room?.id!==item.roomId||player.roomId!==item.roomId){this.remove(id);continue;}if(item.pending)continue;item.actor.update(dt);item.controller.update(dt,this.contextFor(player,id,item.actor));if(!item.controller.busy)this.remove(id);}}
  remove(id){this.removeArmor(id);const item=this.active.get(id);if(!item)return;this.active.delete(id);item.actor.dispose();item.controller.dispose();}
  clear(){this.epoch++;for(const id of Array.from(this.active.keys()))this.remove(id);for(const id of Array.from(this.armors.keys()))this.removeArmor(id);}
  dispose(){this.disposed=true;this.clear();}
}

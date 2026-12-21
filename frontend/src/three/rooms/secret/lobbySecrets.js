import * as THREE from 'three';
import { SECRET_ROOMS } from './secretDefinitions.js';
import { createDimensionPortal } from './dimensionPortal.js';

export function createLobbySecrets({group, secretInventory, showNotice}) {
  const portals=[];
  for(const spec of SECRET_ROOMS){
    const portrait=group.getObjectByName(spec.portrait);
    if(!portrait)continue;
    const portal=createDimensionPortal(spec.color);
    portal.position.set(spec.x,.1,12.60);portal.rotation.y=Math.PI;portal.visible=false;
    portal.userData.ignoreCollision=true;group.add(portal);
    const pad=new THREE.Group();pad.position.set(spec.x,.022,10.65);pad.userData.ignoreCollision=true;
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(1.65,1.65),new THREE.MeshStandardMaterial({color:0x302a35,metalness:.6,roughness:.48}));
    floor.rotation.x=-Math.PI/2;pad.add(floor);
    const outline=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.82,.015,-.82),new THREE.Vector3(.82,.015,-.82),new THREE.Vector3(.82,.015,.82),new THREE.Vector3(-.82,.015,.82)]),new THREE.LineBasicMaterial({color:spec.color}));
    pad.add(outline);group.add(pad);
    portals.push({spec,portrait,portal,pad,baseY:portrait.position.y,progress:0,near:false});
  }
  let time=0;
  const owns=code=>secretInventory?.state.value?.ownedKeys?.includes(code)===true;
  return {
    update(dt,{playerPosition}={}){
      time+=dt;
      for(const item of portals){
        const {spec,portrait,portal,pad}=item;
        const x=playerPosition?Math.abs(playerPosition.x-spec.x):Infinity;
        const z=playerPosition?.z ?? -Infinity;
        const onPad=x<=.85 && Math.abs(z-10.65)<=.85 && playerPosition.y<2.3;
        const inApproach=x<=1.05 && z>=9.75 && z<=12.6;
        item.near=inApproach;
        if(!inApproach || z<11.1){item.entryAccess=undefined;item.entryNoticeShown=false;}
        const open=owns(spec.code)&&item.entryAccess!==false&&(onPad||(item.progress>.03&&inApproach));
        if(onPad&&!item.requested){item.requested=true;void secretInventory?.refresh();}
        const keyStatusKnown=Array.isArray(secretInventory?.state.value?.ownedKeys);
        if(onPad && keyStatusKnown && !owns(spec.code) && !item.lockedNoticeShown){
          item.lockedNoticeShown=true;
          showNotice?.(spec.initials+' 비밀의 방 열쇠가 필요합니다. I 키로 인벤토리를 확인하세요.');
        }
        if(!onPad){
          item.requested=false;
          item.lockedNoticeShown=false;
        }
        item.progress=THREE.MathUtils.damp(item.progress,open?1:0,3.4,dt);
        portrait.position.y=item.baseY+3.65*item.progress;
        portal.visible=item.progress>.04;
        portal.userData.portalMaterial.uniforms.time.value=time;
        pad.children[0].material.emissive.setHex(spec.color);
        pad.children[0].material.emissiveIntensity=owns(spec.code)?(.12+(onPad ? .18 : 0)):.02;
      }
    },
    constrainWalk(position){
      // The visual portal can still be visible while access is being revoked.
      const item=portals.find(p=>Math.abs(position.x-p.spec.x)<=1.27 && position.z>11.78);
      if(!item)return;
      const {spec}=item;
      if(owns(spec.code) && item.progress>.93 && item.entryAccess===undefined){
        const request={};
        item.entryAccess=request;
        Promise.resolve(secretInventory.authorize(spec.code)).then(allowed=>{
          if(item.entryAccess!==request)return;
          item.entryAccess=allowed===true;
          if(!allowed)void secretInventory.refresh();
        }).catch(()=>{if(item.entryAccess===request)item.entryAccess=false;});
      }
      if(owns(spec.code) && item.progress>.93 && item.entryAccess===true)return;
      position.z=11.78;
      if((!owns(spec.code)||item.entryAccess===false) && !item.entryNoticeShown){
        item.entryNoticeShown=true;
        showNotice?.(spec.initials+' 열쇠가 필요합니다. 입장할 수 없습니다.');
      }
    },
    resolveInteraction(){
      const item=portals.find(p=>p.near);
      if(!item)return null;
      const {spec}=item;
      if(item.progress>.93&&owns(spec.code)&&item.entryAccess!==false)return {id:spec.id,type:'portal',name:spec.initials+' 비밀의 방 입장',pos:[spec.x,0,11.5],radius:1.2};
      return {id:spec.id,type:'secret-locked',name:owns(spec.code)&&item.entryAccess!==false?'차원의 문이 열리는 중':spec.initials+' 열쇠 필요 · I 인벤토리',pos:[spec.x,0,10.65],radius:1.1};
    },
    interact(zone){if(zone.type==='secret-locked')return zone.name;},
    dispose(){for(const item of portals)item.portrait.position.y=item.baseY;},
  };
}
